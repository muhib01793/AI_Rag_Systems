import { Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../prisma.service';
import { CreateConversationDto, RenameConversationDto } from './conversations.dto';

@Injectable()
export class ConversationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(userId: string) {
    return this.prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
      },
    });
  }

  async create(userId: string, input: CreateConversationDto) {
    const conversation = await this.prisma.conversation.create({
      data: {
        userId,
        title: input.title?.trim() || 'New conversation',
      },
    });
    await this.audit.log(userId, 'conversation.created', 'Conversation', conversation.id);
    return conversation;
  }

  async getById(userId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }
    return conversation;
  }

  async rename(userId: string, conversationId: string, input: RenameConversationDto) {
    const existing = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Conversation not found');
    }
    const updated = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { title: input.title.trim() },
    });
    await this.audit.log(userId, 'conversation.renamed', 'Conversation', conversationId);
    return updated;
  }

  async remove(userId: string, conversationId: string) {
    const existing = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Conversation not found');
    }
    await this.prisma.conversation.delete({ where: { id: conversationId } });
    await this.audit.log(userId, 'conversation.deleted', 'Conversation', conversationId);
    return { success: true };
  }
}
