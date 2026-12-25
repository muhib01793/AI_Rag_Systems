import { config } from 'dotenv';
import { resolve } from 'node:path';
config({ path: resolve(process.cwd(), '../../.env') });

import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ChatController } from './chat/chat.controller';
import { ChatService } from './chat/chat.service';
import { CollectionsController } from './collections/collections.controller';
import { CollectionsService } from './collections/collections.service';
import { AuditService } from './common/audit.service';
import { JwtAuthGuard } from './common/auth.guard';
import { ConversationsController } from './conversations/conversations.controller';
import { ConversationsService } from './conversations/conversations.service';
import { DashboardController } from './dashboard/dashboard.controller';
import { DocumentsController } from './documents/documents.controller';
import { DocumentsService } from './documents/documents.service';
import { PrismaService } from './prisma.service';
import { IngestionQueueService } from './queue/ingestion.queue';
import { StorageService } from './storage/storage.service';
import { UsageController } from './usage/usage.controller';

const jwtAccessTtlSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 900);
if (!Number.isSafeInteger(jwtAccessTtlSeconds) || jwtAccessTtlSeconds <= 0) {
  throw new Error('JWT_ACCESS_TTL_SECONDS must be a positive integer');
}

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_ACCESS_SECRET,
      signOptions: { expiresIn: jwtAccessTtlSeconds },
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
  ],
  controllers: [
    AppController,
    AuthController,
    DocumentsController,
    CollectionsController,
    ConversationsController,
    ChatController,
    DashboardController,
    UsageController,
  ],
  providers: [
    PrismaService,
    AuditService,
    JwtAuthGuard,
    AuthService,
    StorageService,
    IngestionQueueService,
    DocumentsService,
    CollectionsService,
    ConversationsService,
    ChatService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
