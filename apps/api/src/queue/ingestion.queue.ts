import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Queue, Worker, type Job } from 'bullmq';
import IORedis from 'ioredis';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../prisma.service';
import { StorageService } from '../storage/storage.service';

export interface IngestionJobPayload {
  documentId: string;
  userId: string;
  ingestionJobId: string;
}

const QUEUE_NAME = 'document-ingestion';

@Injectable()
export class IngestionQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IngestionQueueService.name);
  private connection: IORedis | null = null;
  private queue: Queue<IngestionJobPayload> | null = null;
  private worker: Worker<IngestionJobPayload> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  async onModuleInit(): Promise<void> {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      this.logger.warn('REDIS_URL not configured; ingestion jobs will run in-process');
      return;
    }

    try {
      this.connection = new IORedis(redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
        retryStrategy: (times) => (times > 3 ? null : Math.min(times * 500, 2000)),
      });
      await this.connection.connect();

      this.queue = new Queue<IngestionJobPayload>(QUEUE_NAME, {
        connection: this.connection,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 100,
          removeOnFail: 200,
        },
      });

      this.worker = new Worker<IngestionJobPayload>(
        QUEUE_NAME,
        async (job) => this.processJob(job.data, job.attemptsMade + 1, job.opts.attempts ?? 3),
        { connection: this.connection.duplicate({ maxRetriesPerRequest: null }), concurrency: 2 },
      );

      this.worker.on('failed', (job: Job<IngestionJobPayload> | undefined, err: Error) => {
        this.logger.warn(`Ingestion job ${job?.id ?? 'unknown'} failed: ${err.message}`);
      });

      this.logger.log('BullMQ document-ingestion queue and worker initialized');
    } catch (error) {
      this.logger.warn(`Redis unavailable (${String(error)}); falling back to in-process ingestion`);
      await this.cleanup();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.cleanup();
  }

  private async cleanup(): Promise<void> {
    await this.worker?.close().catch(() => undefined);
    await this.queue?.close().catch(() => undefined);
    await this.connection?.quit().catch(() => undefined);
    this.worker = null;
    this.queue = null;
    this.connection = null;
  }

  async enqueue(documentId: string, userId: string): Promise<string> {
    const ingestionJob = await this.prisma.ingestionJob.create({
      data: {
        documentId,
        userId,
        status: 'QUEUED',
        maxAttempts: 3,
      },
    });

    const payload: IngestionJobPayload = {
      documentId,
      userId,
      ingestionJobId: ingestionJob.id,
    };

    if (this.queue) {
      const bullJob = await this.queue.add('ingest', payload, {
        jobId: `ingest-${documentId}-${ingestionJob.id}`,
      });
      await this.prisma.ingestionJob.update({
        where: { id: ingestionJob.id },
        data: { bullJobId: bullJob.id ?? undefined },
      });
    } else {
      setImmediate(() => {
        void this.processJob(payload, 1, 1).catch((err) =>
          this.logger.error(`In-process ingestion failed for ${documentId}: ${String(err)}`),
        );
      });
    }

    return ingestionJob.id;
  }

  async processJob(
    payload: IngestionJobPayload,
    attempt: number,
    maxAttempts: number,
  ): Promise<void> {
    const { documentId, userId, ingestionJobId } = payload;

    const doc = await this.prisma.document.findFirst({
      where: { id: documentId, userId },
    });
    if (!doc) {
      this.logger.warn(`Skipping ingestion for missing document ${documentId}`);
      return;
    }

    await this.prisma.$transaction([
      this.prisma.ingestionJob.update({
        where: { id: ingestionJobId },
        data: { status: 'PROCESSING', attempts: attempt, startedAt: new Date(), error: null },
      }),
      this.prisma.document.update({
        where: { id: documentId },
        data: { status: 'PROCESSING', failure: null },
      }),
    ]);

    try {
      if (!doc.storageKey) {
        throw new Error('Document has no storageKey');
      }
      const buffer = await this.storage.downloadBuffer(doc.storageKey);

      const aiUrl = process.env.AI_SERVICE_URL ?? 'http://localhost:8000';
      const aiKey = process.env.AI_SERVICE_KEY ?? '';
      const form = new FormData();
      const blob = new Blob([new Uint8Array(buffer)], { type: doc.mimeType });
      form.append('file', blob, doc.name);

      const response = await fetch(
        `${aiUrl}/internal/v1/documents/${encodeURIComponent(documentId)}/ingest?user_id=${encodeURIComponent(userId)}`,
        {
          method: 'POST',
          headers: { 'X-AI-Service-Key': aiKey },
          body: form,
          signal: AbortSignal.timeout(120_000),
        },
      );

      if (!response.ok) {
        const detail = await response.text().catch(() => response.statusText);
        throw new Error(`AI service returned ${response.status}: ${detail.slice(0, 300)}`);
      }

      const result = (await response.json()) as { chunks?: number };
      await this.prisma.ingestionJob.update({
        where: { id: ingestionJobId },
        data: { status: 'COMPLETED', completedAt: new Date(), error: null },
      });
      await this.audit.recordUsage(
        userId,
        'document.ingest',
        { documentCount: 1 },
        { documentId, chunks: result.chunks ?? 0 },
      );
      await this.audit.log(userId, 'document.ingested', 'Document', documentId, {
        chunks: result.chunks ?? 0,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const isFinalAttempt = attempt >= maxAttempts;

      await this.prisma.ingestionJob.update({
        where: { id: ingestionJobId },
        data: {
          status: isFinalAttempt ? 'FAILED' : 'QUEUED',
          error: message.slice(0, 1000),
        },
      });

      if (isFinalAttempt) {
        await this.prisma.document.update({
          where: { id: documentId },
          data: { status: 'FAILED', failure: message.slice(0, 1000) },
        });
        await this.audit.log(userId, 'document.ingest_failed', 'Document', documentId, {
          error: message.slice(0, 300),
        });
      }

      throw error;
    }
  }
}
