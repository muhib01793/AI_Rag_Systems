import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { PrismaService } from '../prisma.service';

@ApiTags('Usage')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/usage')
export class UsageController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Get usage metrics and recent usage records for the current user' })
  async getUsage(@CurrentUser() user: AuthenticatedUser) {
    const userId = user.id;
    const [totals, queryCount, storageAgg, recentRecords] = await Promise.all([
      this.prisma.usageRecord.aggregate({
        where: { userId },
        _sum: {
          tokensInput: true,
          tokensOutput: true,
          documentCount: true,
        },
      }),
      this.prisma.usageRecord.count({
        where: { userId, eventType: { in: ['chat.query', 'chat.stream'] } },
      }),
      this.prisma.document.aggregate({
        where: { userId },
        _sum: { sizeBytes: true },
        _count: { id: true },
      }),
      this.prisma.usageRecord.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ]);

    return {
      summary: {
        tokensInput: totals._sum.tokensInput ?? 0,
        tokensOutput: totals._sum.tokensOutput ?? 0,
        totalTokens: (totals._sum.tokensInput ?? 0) + (totals._sum.tokensOutput ?? 0),
        documentsIngested: totals._sum.documentCount ?? 0,
        queriesExecuted: queryCount,
        totalDocuments: storageAgg._count.id,
        storageUsedBytes: storageAgg._sum.sizeBytes ?? 0,
      },
      recentRecords,
    };
  }
}
