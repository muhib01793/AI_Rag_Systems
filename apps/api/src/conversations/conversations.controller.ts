import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { CreateConversationDto, RenameConversationDto } from './conversations.dto';
import { ConversationsService } from './conversations.service';

@ApiTags('Conversations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/conversations')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Get()
  @ApiOperation({ summary: 'List user conversations' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.conversations.list(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new conversation' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: CreateConversationDto) {
    return this.conversations.create(user.id, input);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a conversation with all persisted messages' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.conversations.getById(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename a conversation' })
  rename(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: RenameConversationDto,
  ) {
    return this.conversations.rename(user.id, id, input);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a conversation and its messages' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.conversations.remove(user.id, id);
  }
}
