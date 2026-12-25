import { Body, Controller, Param, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { JwtAuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { AskChatDto } from './chat.dto';
import { ChatService } from './chat.service';

@ApiTags('Chat')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post('ask')
  @ApiOperation({ summary: 'Ask a grounded RAG question (non-streaming)' })
  ask(@CurrentUser() user: AuthenticatedUser, @Body() input: AskChatDto) {
    return this.chat.ask(user.id, input);
  }

  @Post('stream')
  @ApiOperation({ summary: 'Ask a grounded RAG question with SSE streaming' })
  stream(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: AskChatDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.chat.stream(user.id, input, req, res);
  }

  @Post('conversations/:id/regenerate')
  @ApiOperation({ summary: 'Regenerate the last assistant response via SSE' })
  regenerate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.chat.regenerate(user.id, id, req, res);
  }
}
