import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AccessTokenStrategy {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async authenticate(token: string) {
    let payload: { sub?: unknown; exp?: unknown; iat?: unknown };
    try {
      payload = await this.jwt.verifyAsync(token, {
        algorithms: ['HS256'],
        issuer: 'careermatch-ai',
        audience: 'careermatch-mobile',
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
    }
    if (
      typeof payload.sub !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        payload.sub,
      ) ||
      typeof payload.exp !== 'number' ||
      typeof payload.iat !== 'number'
    ) {
      throw new UnauthorizedException('Invalid or expired access token.');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        emailVerifiedAt: true,
      },
    });
    if (!user || user.status !== 'ACTIVE' || !user.emailVerifiedAt)
      throw new UnauthorizedException('Invalid or expired access token.');
    const { emailVerifiedAt: _verified, ...safeUser } = user;
    return safeUser;
  }
}
