import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';

export type SafeUser = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  branchId: string | null;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<SafeUser | null> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.isActive) return null;
    const passwordValid = await argon2.verify(user.passwordHash, password);
    if (!passwordValid) return null;
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      branchId: user.branchId,
    };
  }

  async issueSession(user: SafeUser, rememberMe = false) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, fullName: user.fullName, role: user.role, branchId: user.branchId },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.config.get<string>('JWT_ACCESS_TTL', '15m') as any,
      },
    );

    const jti = randomUUID();
    const refreshTtlDays = this.config.get<number>('JWT_REFRESH_TTL_DAYS', 7);
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti, type: 'refresh', rememberMe },
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: `${refreshTtlDays}d` as any,
      },
    );

    await this.prisma.$transaction([
      this.prisma.refreshToken.create({
        data: {
          id: jti,
          userId: user.id,
          tokenHash: await argon2.hash(refreshToken),
          expiresAt: new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000),
        },
      }),
      this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
    ]);

    return { accessToken, refreshToken, user, rememberMe };
  }

  async refresh(rawToken: string) {
    try {
      const payload = await this.jwt.verifyAsync<{
        sub: string;
        jti: string;
        type: string;
        rememberMe?: boolean;
      }>(rawToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      if (payload.type !== 'refresh') throw new UnauthorizedException();

      const saved = await this.prisma.refreshToken.findUnique({
        where: { id: payload.jti },
        include: { user: true },
      });
      if (!saved || saved.revokedAt || saved.expiresAt <= new Date() || !saved.user.isActive) {
        throw new UnauthorizedException('Refresh session is no longer valid.');
      }
      const valid = await argon2.verify(saved.tokenHash, rawToken);
      if (!valid) throw new UnauthorizedException();

      await this.prisma.refreshToken.update({
        where: { id: saved.id },
        data: { revokedAt: new Date() },
      });

      return this.issueSession(
        {
          id: saved.user.id,
          email: saved.user.email,
          fullName: saved.user.fullName,
          role: saved.user.role,
          branchId: saved.user.branchId,
        },
        payload.rememberMe === true,
      );
    } catch {
      throw new UnauthorizedException('Unable to refresh the session.');
    }
  }

  async logout(rawToken?: string): Promise<void> {
    if (!rawToken) return;
    try {
      const payload = await this.jwt.verifyAsync<{ jti: string }>(rawToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
      await this.prisma.refreshToken.updateMany({
        where: { id: payload.jti, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Cookies are still cleared even when the token is malformed or expired.
    }
  }
}
