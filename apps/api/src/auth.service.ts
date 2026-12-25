import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { AuditService } from './common/audit.service';
import { PrismaService } from './prisma.service';
import {
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from './auth.dto';

export interface SessionMeta {
  userAgent?: string;
  ipAddress?: string;
}

const REFRESH_TTL_DAYS = 30;
const RESET_TTL_MINUTES = 60;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    @Optional() private readonly audit?: AuditService,
  ) {}

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }

  private async issueTokens(
    user: { id: string; email: string; name: string },
    meta?: SessionMeta,
  ) {
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email });
    const refreshToken = randomBytes(48).toString('base64url');
    const tokenHash = this.hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: user.id,
        userAgent: meta?.userAgent?.slice(0, 256),
        ipAddress: meta?.ipAddress?.slice(0, 64),
        expiresAt,
      },
    });

    return { user, accessToken, refreshToken };
  }

  async register(input: RegisterDto, meta?: SessionMeta) {
    const email = input.email.trim().toLowerCase();
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('An account with this email already exists');
    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
    const user = await this.prisma.user.create({
      data: { email, name: input.name.trim(), passwordHash },
      select: { id: true, email: true, name: true },
    });
    await this.audit?.log(user.id, 'auth.register', 'User', user.id);
    return this.issueTokens(user, meta);
  }

  async login(input: LoginDto, meta?: SessionMeta) {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await argon2.verify(user.passwordHash, input.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    await this.audit?.log(user.id, 'auth.login', 'User', user.id);
    return this.issueTokens({ id: user.id, email: user.email, name: user.name }, meta);
  }

  async refresh(rawRefreshToken: string, meta?: SessionMeta) {
    const tokenHash = this.hashToken(rawRefreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    if (!existing) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (existing.revokedAt) {
      // Reuse detection: revoke all active refresh tokens for this user
      await this.prisma.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.audit?.log(existing.userId, 'auth.refresh_reuse_detected', 'RefreshToken', existing.id);
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    if (existing.expiresAt <= new Date()) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(existing.user, meta);
  }

  async logout(rawRefreshToken: string): Promise<{ success: boolean }> {
    const tokenHash = this.hashToken(rawRefreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async logoutAll(userId: string): Promise<{ success: boolean }> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.audit?.log(userId, 'auth.logout_all', 'User', userId);
    return { success: true };
  }

  async forgotPassword(input: ForgotPasswordDto): Promise<{ message: string }> {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user) {
      const rawToken = randomBytes(32).toString('base64url');
      const tokenHash = this.hashToken(rawToken);
      const expiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000);
      await this.prisma.passwordResetToken.create({
        data: { tokenHash, userId: user.id, expiresAt },
      });
      await this.audit?.log(user.id, 'auth.password_reset_requested', 'User', user.id);
      if (process.env.NODE_ENV !== 'production') {
        this.logger.log(`Password reset requested for ${email} (token issued in non-production)`);
      }
    }
    return {
      message: 'If an account with that email exists, password reset instructions have been issued.',
    };
  }

  async resetPassword(input: ResetPasswordDto): Promise<{ message: string }> {
    const tokenHash = this.hashToken(input.token);
    const record = await this.prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!record || record.usedAt || record.expiresAt <= new Date()) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const passwordHash = await argon2.hash(input.newPassword, { type: argon2.argon2id });
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: now },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);

    await this.audit?.log(record.userId, 'auth.password_reset_completed', 'User', record.userId);
    return { message: 'Your password has been reset. Please sign in with your new password.' };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, createdAt: true, updatedAt: true },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, input: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const data: { name?: string; passwordHash?: string } = {};
    if (input.name !== undefined) {
      data.name = input.name.trim();
    }
    if (input.newPassword !== undefined) {
      if (!input.currentPassword || !(await argon2.verify(user.passwordHash, input.currentPassword))) {
        throw new UnauthorizedException('Current password is incorrect');
      }
      data.passwordHash = await argon2.hash(input.newPassword, { type: argon2.argon2id });
    }

    if (Object.keys(data).length === 0) {
      return { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt, updatedAt: user.updatedAt };
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, email: true, name: true, createdAt: true, updatedAt: true },
    });
    await this.audit?.log(userId, 'auth.profile_updated', 'User', userId);
    return updated;
  }

  async listSessions(userId: string) {
    return this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
      },
    });
  }

  async revokeSession(userId: string, sessionId: string): Promise<{ success: boolean }> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (result.count === 0) {
      throw new NotFoundException('Active session not found');
    }
    await this.audit?.log(userId, 'auth.session_revoked', 'RefreshToken', sessionId);
    return { success: true };
  }
}
