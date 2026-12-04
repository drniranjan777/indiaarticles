import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

interface TokenMeta {
  userAgent?: string;
  ipAddress?: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }

  private roleNames(user: { roles: Array<{ role: { name: string } }> }): string[] {
    return user.roles.map((ur) => ur.role.name);
  }

  private userWithRoles(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: true } } },
    });
  }

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { roles: { include: { role: true } } },
    });
    if (!user || !user.isActive || user.deletedAt) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return user;
  }

  async issueTokens(
    user: { id: string; email: string; roles: Array<{ role: { name: string } }> },
    meta: TokenMeta = {},
  ): Promise<TokenPair> {
    const roles = this.roleNames(user);
    const accessTtl = this.config.get<number>('jwt.accessTtl') ?? 900;
    const refreshTtl = this.config.get<number>('jwt.refreshTtl') ?? 1209600;

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, roles },
      { secret: this.config.get<string>('jwt.accessSecret'), expiresIn: accessTtl },
    );

    const tokenId = randomUUID();
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti: tokenId },
      { secret: this.config.get<string>('jwt.refreshSecret'), expiresIn: refreshTtl },
    );

    await this.prisma.refreshToken.create({
      data: {
        id: tokenId,
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshTtl * 1000),
        userAgent: meta.userAgent,
        ipAddress: meta.ipAddress,
      },
    });

    return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn: accessTtl };
  }

  async login(email: string, password: string, meta: TokenMeta = {}): Promise<TokenPair> {
    const user = await this.validateUser(email, password);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    await this.prisma.auditLog.create({
      data: { userId: user.id, action: 'auth.login', ipAddress: meta.ipAddress },
    });
    return this.issueTokens(user, meta);
  }

  async refresh(rawRefreshToken: string, meta: TokenMeta = {}): Promise<TokenPair> {
    let payload: { sub: string; jti: string };
    try {
      payload = await this.jwt.verifyAsync(rawRefreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const row = await this.prisma.refreshToken.findUnique({ where: { id: payload.jti } });
    if (!row || row.revokedAt || row.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired or revoked');
    }
    if (row.tokenHash !== this.hashToken(rawRefreshToken)) {
      // Token reuse / tampering: revoke the whole row defensively.
      await this.prisma.refreshToken.update({
        where: { id: row.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userWithRoles(row.userId);
    if (!user || !user.isActive || user.deletedAt) {
      throw new UnauthorizedException('User is inactive');
    }

    const tokens = await this.issueTokens(user, meta);
    const decoded = this.jwt.decode(tokens.refreshToken) as { jti?: string } | null;
    await this.prisma.refreshToken.update({
      where: { id: row.id },
      data: { revokedAt: new Date(), replacedBy: decoded?.jti ?? null },
    });
    return tokens;
  }

  async logout(rawRefreshToken: string): Promise<{ success: boolean }> {
    try {
      const payload = (await this.jwt.verifyAsync(rawRefreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      })) as { jti: string };
      await this.prisma.refreshToken.updateMany({
        where: { id: payload.jti, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Already invalid/expired — treat logout as idempotent success.
    }
    return { success: true };
  }

  async me(userId: string) {
    const user = await this.userWithRoles(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      roles: this.roleNames(user),
    };
  }
}
