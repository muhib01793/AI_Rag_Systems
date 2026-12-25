import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { PrismaService } from './prisma.service';

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
    },
    passwordResetToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const jwt = { signAsync: jest.fn() };
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(prisma as unknown as PrismaService, jwt as never);
  });

  it('normalizes email, issues refresh token, and never returns password hash on registration', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({ id: 'user-1', email: 'sam@example.com', name: 'Sam' });
    prisma.refreshToken.create.mockResolvedValue({ id: 'rt-1' });
    jwt.signAsync.mockResolvedValue('signed-token');
    jest.spyOn(argon2, 'hash').mockResolvedValue('argon-hash');

    const result = await service.register({
      email: ' Sam@Example.com ',
      password: 'a-secure-password',
      name: ' Sam ',
    });

    expect(result.user).toEqual({ id: 'user-1', email: 'sam@example.com', name: 'Sam' });
    expect(result.accessToken).toBe('signed-token');
    expect(typeof result.refreshToken).toBe('string');
    expect(result.refreshToken.length).toBeGreaterThan(20);
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { email: 'sam@example.com', name: 'Sam', passwordHash: 'argon-hash' },
      select: { id: true, email: true, name: true },
    });
    expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
  });

  it('rejects duplicate registrations', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing' });
    await expect(
      service.register({
        email: 'sam@example.com',
        password: 'a-secure-password',
        name: 'Sam',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('uses the same generic error for unknown email and wrong password', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login({ email: 'missing@example.com', password: 'wrong' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'sam@example.com',
      name: 'Sam',
      passwordHash: 'hash',
    });
    jest.spyOn(argon2, 'verify').mockResolvedValue(false);
    await expect(service.login({ email: 'sam@example.com', password: 'wrong' })).rejects.toThrow(
      'Invalid email or password',
    );
  });

  it('rotates refresh tokens and revokes all sessions on reuse detection', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt-1',
      userId: 'user-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 'user-1', email: 'sam@example.com', name: 'Sam' },
    });
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 2 });

    await expect(service.refresh('reused-refresh-token-value')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
