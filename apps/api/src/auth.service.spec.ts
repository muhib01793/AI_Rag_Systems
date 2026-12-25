import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { PrismaService } from './prisma.service';

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };
  const jwt = { signAsync: jest.fn() };
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(prisma as unknown as PrismaService, jwt as never);
  });

  it('normalizes email and never returns the password hash on registration', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({ id: 'user-1', email: 'sam@example.com', name: 'Sam' });
    jwt.signAsync.mockResolvedValue('signed-token');
    jest.spyOn(argon2, 'hash').mockResolvedValue('argon-hash');

    await expect(service.register({
      email: ' Sam@Example.com ',
      password: 'a-secure-password',
      name: ' Sam ',
    })).resolves.toEqual({
      user: { id: 'user-1', email: 'sam@example.com', name: 'Sam' },
      accessToken: 'signed-token',
    });
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { email: 'sam@example.com', name: 'Sam', passwordHash: 'argon-hash' },
      select: { id: true, email: true, name: true },
    });
  });

  it('rejects duplicate registrations', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing' });
    await expect(service.register({
      email: 'sam@example.com',
      password: 'a-secure-password',
      name: 'Sam',
    })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('uses the same generic error for unknown email and wrong password', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login({ email: 'missing@example.com', password: 'wrong' }))
      .rejects.toBeInstanceOf(UnauthorizedException);
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1', email: 'sam@example.com', name: 'Sam', passwordHash: 'hash',
    });
    jest.spyOn(argon2, 'verify').mockResolvedValue(false);
    await expect(service.login({ email: 'sam@example.com', password: 'wrong' }))
      .rejects.toThrow('Invalid email or password');
  });
});
