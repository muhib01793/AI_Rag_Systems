import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../prisma.service';
import { IngestionQueueService } from '../queue/ingestion.queue';
import { StorageService } from '../storage/storage.service';
import { ListDocumentsQueryDto } from './documents.dto';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'text/plain']);

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly queue: IngestionQueueService,
    private readonly audit: AuditService,
  ) {}

  private sanitizeFilename(raw: string): string {
    const cleaned = raw.replace(/[^a-zA-Z0-9._ -]/g, '_').trim();
    return cleaned.slice(0, 180) || 'document';
  }

  private validateFileBuffer(file: Express.Multer.File): string {
    if (!file || !file.buffer) {
      throw new BadRequestException('A file is required');
    }
    if (file.size > MAX_FILE_BYTES || file.buffer.length > MAX_FILE_BYTES) {
      throw new PayloadTooLargeException('File exceeds the 20 MiB maximum size limit');
    }
    if (file.buffer.length === 0) {
      throw new BadRequestException('Uploaded file is empty');
    }

    const lowerName = (file.originalname ?? '').toLowerCase();
    const mime =
      file.mimetype === 'application/octet-stream' && lowerName.endsWith('.txt')
        ? 'text/plain'
        : file.mimetype === 'application/octet-stream' && lowerName.endsWith('.pdf')
          ? 'application/pdf'
          : file.mimetype;

    if (!ALLOWED_MIME_TYPES.has(mime)) {
      throw new BadRequestException('Only PDF and plain-text (.txt) files are supported');
    }

    if (mime === 'application/pdf') {
      const header = file.buffer.subarray(0, 5).toString('ascii');
      if (header !== '%PDF-') {
        throw new BadRequestException('Invalid PDF file signature');
      }
    } else if (mime === 'text/plain') {
      // Reject binary null bytes in plain text files
      if (file.buffer.subarray(0, 8192).includes(0)) {
        throw new BadRequestException('Plain-text file contains invalid binary bytes');
      }
    }

    return mime;
  }

  async upload(userId: string, file: Express.Multer.File) {
    const mimeType = this.validateFileBuffer(file);
    if (!this.storage.isConfigured()) {
      throw new ServiceUnavailableException('Object storage (MinIO/S3) is not configured');
    }

    const safeName = this.sanitizeFilename(file.originalname);
    const storageKey = `${userId}/${randomUUID()}-${safeName}`;

    await this.storage.upload(storageKey, file.buffer, mimeType);

    const document = await this.prisma.document.create({
      data: {
        userId,
        name: safeName,
        mimeType,
        sizeBytes: file.buffer.length,
        storageKey,
        status: 'QUEUED',
      },
    });

    const jobId = await this.queue.enqueue(document.id, userId);
    await this.audit.log(userId, 'document.uploaded', 'Document', document.id, {
      name: safeName,
      mimeType,
      sizeBytes: file.buffer.length,
      jobId,
    });

    return { document, ingestionJobId: jobId };
  }

  async list(userId: string, query: ListDocumentsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.DocumentWhereInput = { userId };
    if (query.status) {
      where.status = query.status;
    }
    if (query.search?.trim()) {
      where.name = { contains: query.search.trim(), mode: 'insensitive' };
    }
    if (query.collectionId) {
      where.collections = { some: { collectionId: query.collectionId } };
    }

    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';

    const [items, total] = await this.prisma.$transaction([
      this.prisma.document.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
        include: {
          collections: {
            include: { collection: { select: { id: true, name: true } } },
          },
        },
      }),
      this.prisma.document.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getById(userId: string, documentId: string) {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, userId },
      include: {
        collections: {
          include: { collection: { select: { id: true, name: true } } },
        },
        ingestionJobs: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        chunks: {
          orderBy: [{ pageNumber: 'asc' }, { createdAt: 'asc' }],
          take: 15,
          select: { id: true, pageNumber: true, content: true, createdAt: true },
        },
      },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    return document;
  }

  async download(userId: string, documentId: string) {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, userId },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    if (!document.storageKey || !this.storage.isConfigured()) {
      throw new ServiceUnavailableException('Original file is not available in storage');
    }
    const buffer = await this.storage.downloadBuffer(document.storageKey);
    return { document, buffer };
  }

  async retry(userId: string, documentId: string) {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, userId },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }
    if (document.status === 'PROCESSING') {
      throw new BadRequestException('Document is currently processing');
    }

    const updated = await this.prisma.document.update({
      where: { id: document.id },
      data: { status: 'QUEUED', failure: null },
    });
    const jobId = await this.queue.enqueue(document.id, userId);
    await this.audit.log(userId, 'document.retry', 'Document', document.id, { jobId });
    return { document: updated, ingestionJobId: jobId };
  }

  async remove(userId: string, documentId: string) {
    const document = await this.prisma.document.findFirst({
      where: { id: documentId, userId },
    });
    if (!document) {
      throw new NotFoundException('Document not found');
    }

    await this.prisma.document.delete({ where: { id: document.id } });
    if (document.storageKey) {
      await this.storage.delete(document.storageKey);
    }
    await this.audit.log(userId, 'document.deleted', 'Document', document.id, {
      name: document.name,
    });
    return { success: true };
  }
}
