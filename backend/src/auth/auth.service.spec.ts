import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';

const CONFIG: Record<string, unknown> = {
  'jwt.accessTtl': 900,
  'jwt.refreshTtl': 1209600,
  'jwt.accessSecret': 'access',
  'jwt.refreshSecret': 'refresh',
};

const BASE_USER = {
  id: 'u1',
  email: 'a@b.com',
  isActive: true,
  deletedAt: null as Date | null,
  displayName: 'User',
  roles: [{ role: { name: 'admin' } }],
};

function sha256(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

describe('AuthService', () => {
  let prisma: any;
  let jwt: any;
  let config: any;
  let service: AuthService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
      refreshToken: {
        create: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({}),
      },
    };
    jwt = {
      signAsync: jest.fn().mockResolvedValue('signed.jwt.token'),
      verifyAsync: jest.fn(),
      decode: jest.fn().mockReturnValue({ jti: 'new-id' }),
    };
    config = { get: jest.fn((key: string) => CONFIG[key]) };
    service = new AuthService(prisma, jwt, config);
  });

  it('rejects login for an unknown user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login('x@y.com', 'password123')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('issues a token pair for valid credentials', async () => {
    const passwordHash = await bcrypt.hash('password123', 4);
    prisma.user.findUnique.mockResolvedValue({ ...BASE_USER, passwordHash });

    const result = await service.login('a@b.com', 'password123');

    expect(result).toMatchObject({
      tokenType: 'Bearer',
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      expiresIn: 900,
    });
    expect(prisma.refreshToken.create).toHaveBeenCalled();
  });

  it('rotates the refresh token and revokes the old one', async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: 'u1', jti: 'old-id' });
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'old-id',
      userId: 'u1',
      tokenHash: sha256('signed.jwt.token'),
      revokedAt: null,
      expiresAt: new Date(Date.now() + 10_000),
    });
    prisma.user.findUnique.mockResolvedValue(BASE_USER);

    const result = await service.refresh('signed.jwt.token');

    expect(result.accessToken).toBeDefined();
    expect(prisma.refreshToken.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'old-id' },
        data: expect.objectContaining({ revokedAt: expect.any(Date), replacedBy: 'new-id' }),
      }),
    );
  });

  it('rejects a tampered refresh token', async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: 'u1', jti: 'old-id' });
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'old-id',
      userId: 'u1',
      tokenHash: 'does-not-match',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 10_000),
    });

    await expect(service.refresh('signed.jwt.token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
