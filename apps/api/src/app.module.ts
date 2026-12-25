import { config } from 'dotenv';
import { resolve } from 'node:path';
config({ path: resolve(process.cwd(), '../../.env') });

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AppController } from './app.controller';
import { PrismaService } from './prisma.service';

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
  ],
  controllers: [AppController, AuthController],
  providers: [PrismaService, AuthService],
})
export class AppModule {}
