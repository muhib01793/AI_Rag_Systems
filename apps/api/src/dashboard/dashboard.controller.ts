import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { PrismaService } from '../prisma.service';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/dashboard')
export class DashboardController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get real database-driven workspace statistics and recent activity' })
  async getStats(@CurrentUser() user: AuthenticatedUser) {
    const userId = user.id;
    const [
      totalDocuments,
      completedDocuments,
      queuedDocuments,
      processingDocuments,
      failedDocuments,
      totalConversations,
      totalCollections,
      totalChunks,
      recentDocuments,
      recentActivity,
    ] = await Promise.all([
      this.prisma.document.count({ where: { userId } }),
      this.prisma.document.count({ where: { userId, status: 'COMPLETED' } }),
      this.prisma.document.count({ where: { userId, status: 'QUEUED' } }),
      this.prisma.document.count({ where: { userId, status: 'PROCESSING' } }),
      this.prisma.document.count({ where: { userId, status: 'FAILED' } }),
      this.prisma.conversation.count({ where: { userId } }),
      this.prisma.collection.count({ where: { userId } }),
      this.prisma.documentChunk.count({ where: { userId } }),
      this.prisma.document.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          mimeType: true,
          sizeBytes: true,
          status: true,
          chunkCount: true,
          createdAt: true,
        },
      }),
      this.prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          action: true,
          resourceType: true,
          resourceId: true,
          metadata: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      documents: {
        total: totalDocuments,
        completed: completedDocuments,
        pending: queuedDocuments + processingDocuments,
        queued: queuedDocuments,
        processing: processingDocuments,
        failed: failedDocuments,
        totalChunks,
      },
      conversations: {
        total: totalConversations,
      },
      collections: {
        total: totalCollections,
      },
      recentDocuments,
      recentActivity,
    };
  }
}
