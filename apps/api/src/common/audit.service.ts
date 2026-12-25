import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(
    userId: string,
    action: string,
    resourceType: string,
    resourceId?: string,
    metadata?: Prisma.InputJsonValue,
  ): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: { userId, action, resourceType, resourceId, metadata },
      });
    } catch (error) {
      this.logger.warn(`Failed to write audit log (${action}): ${String(error)}`);
    }
  }

  async recordUsage(
    userId: string,
    eventType: string,
    counts: { tokensInput?: number; tokensOutput?: number; documentCount?: number } = {},
    metadata?: Prisma.InputJsonValue,
  ): Promise<void> {
    try {
      await this.prisma.usageRecord.create({
        data: {
          userId,
          eventType,
          tokensInput: counts.tokensInput ?? 0,
          tokensOutput: counts.tokensOutput ?? 0,
          documentCount: counts.documentCount ?? 0,
          metadata,
        },
      });
    } catch (error) {
      this.logger.warn(`Failed to write usage record (${eventType}): ${String(error)}`);
    }
  }
}
