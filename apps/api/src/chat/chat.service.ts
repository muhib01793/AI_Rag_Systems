import { BadRequestException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { AuditService } from '../common/audit.service';
import { PrismaService } from '../prisma.service';
import { AskChatDto } from './chat.dto';

export interface CitationItem {
  sourceIndex?: number;
  documentId: string;
  documentName: string;
  pageNumber: number | null;
  snippet: string;
  score?: number;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private getAiConfig() {
    return {
      url: process.env.AI_SERVICE_URL ?? 'http://localhost:8000',
      key: process.env.AI_SERVICE_KEY ?? '',
    };
  }

  private writeSseEvent(res: Response, event: string, data: unknown): void {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  private async resolveConversation(userId: string, question: string, conversationId?: string) {
    if (conversationId) {
      const existing = await this.prisma.conversation.findFirst({
        where: { id: conversationId, userId },
      });
      if (!existing) {
        throw new NotFoundException('Conversation not found');
      }
      return existing;
    }

    const title = question.trim().replace(/\s+/g, ' ').slice(0, 60) || 'New conversation';
    return this.prisma.conversation.create({
      data: { userId, title },
    });
  }

  async ask(userId: string, input: AskChatDto) {
    const conversation = await this.resolveConversation(userId, input.question, input.conversationId);

    const userMessage = await this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: 'USER',
        content: input.question.trim(),
      },
    });

    const { url, key } = this.getAiConfig();
    const response = await fetch(`${url}/internal/v1/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-AI-Service-Key': key,
      },
      body: JSON.stringify({
        user_id: userId,
        question: input.question.trim(),
        collection_id: input.collectionId ?? null,
        top_k: input.topK ?? 5,
      }),
      signal: AbortSignal.timeout(90_000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => response.statusText);
      throw new ServiceUnavailableException(`AI service error (${response.status}): ${detail.slice(0, 200)}`);
    }

    const payload = (await response.json()) as {
      answer: string;
      citations: CitationItem[];
      tokens_input?: number;
      tokens_output?: number;
    };

    const assistantMessage = await this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: 'ASSISTANT',
        content: payload.answer,
        citations: payload.citations as unknown as Prisma.InputJsonValue,
      },
    });

    await this.prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    await this.audit.recordUsage(
      userId,
      'chat.query',
      {
        tokensInput: payload.tokens_input ?? 0,
        tokensOutput: payload.tokens_output ?? 0,
      },
      { conversationId: conversation.id },
    );

    return {
      conversationId: conversation.id,
      userMessage,
      assistantMessage,
    };
  }

  async stream(userId: string, input: AskChatDto, req: Request, res: Response): Promise<void> {
    const conversation = await this.resolveConversation(userId, input.question, input.conversationId);
    const userMessage = await this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: 'USER',
        content: input.question.trim(),
      },
    });

    await this.executeStream(userId, conversation.id, userMessage.id, input.question.trim(), input.collectionId, input.topK ?? 5, req, res);
  }

  async regenerate(userId: string, conversationId: string, req: Request, res: Response): Promise<void> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const messages = conversation.messages;
    if (messages.length === 0) {
      throw new BadRequestException('Conversation has no messages to regenerate');
    }

    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role === 'ASSISTANT') {
      await this.prisma.message.delete({ where: { id: lastMessage.id } });
    }

    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'USER');
    if (!lastUserMessage) {
      throw new BadRequestException('No user prompt found in conversation');
    }

    await this.executeStream(userId, conversation.id, lastUserMessage.id, lastUserMessage.content, undefined, 5, req, res);
  }

  private async executeStream(
    userId: string,
    conversationId: string,
    userMessageId: string,
    question: string,
    collectionId: string | undefined,
    topK: number,
    req: Request,
    res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const abortController = new AbortController();
    req.on('close', () => abortController.abort());

    this.writeSseEvent(res, 'message_start', { conversationId, userMessageId });

    const { url, key } = this.getAiConfig();
    let fullAnswer = '';
    const citations: CitationItem[] = [];
    let tokensInput = 0;
    let tokensOutput = 0;

    try {
      const upstream = await fetch(`${url}/internal/v1/ask/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-AI-Service-Key': key,
        },
        body: JSON.stringify({
          user_id: userId,
          question,
          collection_id: collectionId ?? null,
          top_k: topK,
        }),
        signal: abortController.signal,
      });

      if (!upstream.ok || !upstream.body) {
        const detail = await upstream.text().catch(() => upstream.statusText);
        throw new Error(`AI service returned ${upstream.status}: ${detail.slice(0, 200)}`);
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          if (!frame.trim()) continue;
          let eventName = 'message';
          let dataLine = '';
          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLine += line.slice(5).trim();
            }
          }
          if (!dataLine) continue;
          const parsed = JSON.parse(dataLine) as Record<string, unknown>;

          if (eventName === 'token' && typeof parsed.text === 'string') {
            fullAnswer += parsed.text;
            this.writeSseEvent(res, 'token', { text: parsed.text });
          } else if (eventName === 'citation') {
            citations.push(parsed as unknown as CitationItem);
            this.writeSseEvent(res, 'citation', parsed);
          } else if (eventName === 'usage') {
            tokensInput = Number(parsed.tokens_input ?? 0);
            tokensOutput = Number(parsed.tokens_output ?? 0);
          } else if (eventName === 'error') {
            throw new Error(String(parsed.message ?? 'AI streaming error'));
          }
        }
      }

      const finalContent = fullAnswer.trim() || 'No response generated.';
      const assistantMessage = await this.prisma.message.create({
        data: {
          conversationId,
          role: 'ASSISTANT',
          content: finalContent,
          citations: citations as unknown as Prisma.InputJsonValue,
        },
      });

      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      await this.audit.recordUsage(
        userId,
        'chat.stream',
        { tokensInput, tokensOutput },
        { conversationId },
      );

      this.writeSseEvent(res, 'message_complete', {
        conversationId,
        message: assistantMessage,
      });
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') {
        this.logger.debug(`Stream aborted by client for conversation ${conversationId}`);
        if (fullAnswer.trim()) {
          await this.prisma.message.create({
            data: {
              conversationId,
              role: 'ASSISTANT',
              content: fullAnswer.trim(),
              citations: citations as unknown as Prisma.InputJsonValue,
            },
          });
        }
      } else {
        const message = error instanceof Error ? error.message : 'Streaming failed';
        this.writeSseEvent(res, 'error', { message });
      }
    } finally {
      res.end();
    }
  }
}
