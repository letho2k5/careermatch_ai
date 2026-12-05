import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { hashPassword, verifyPassword } from './password.js';
import { AccountTokenService } from './account-token.service.js';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const tokenDigest = (token: string) =>
  createHash('sha256').update(token).digest('hex');
const newRefreshToken = () => randomBytes(32).toString('base64url');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly accountTokens: AccountTokenService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });
    const passwordValid = await verifyPassword(
      dto.password,
      user?.passwordHash,
    );
    if (
      !user ||
      !passwordValid ||
      user.status !== 'ACTIVE' ||
      !user.emailVerifiedAt
    )
      throw new UnauthorizedException(
        'Invalid credentials or account unavailable.',
      );
    const refreshToken = newRefreshToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const session = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${user.id}::uuid FOR UPDATE`;
      const current = await tx.user.findUnique({ where: { id: user.id } });
      if (
        !current ||
        current.passwordHash !== user.passwordHash ||
        current.status !== 'ACTIVE' ||
        !current.emailVerifiedAt
      )
        throw new UnauthorizedException(
          'Invalid credentials or account unavailable.',
        );
      const created = await tx.authSession.create({
        data: { userId: user.id, expiresAt },
      });
      await tx.refreshToken.create({
        data: {
          userId: user.id,
          sessionId: created.id,
          tokenHash: tokenDigest(refreshToken),
          expiresAt,
        },
      });
      return created;
    });
    return this.issueTokens(user.id, session.id, refreshToken);
  }

  private async issueTokens(
    userId: string,
    sessionId: string,
    refreshToken: string,
  ) {
    return {
      accessToken: await this.jwt.signAsync({ sub: userId, sid: sessionId }),
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 900,
    };
  }

  async refresh(token: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token))
      throw new UnauthorizedException('Invalid or expired refresh token.');
    const hash = tokenDigest(token);
    const replacement = newRefreshToken();
    const result = await this.prisma.$transaction(async (tx) => {
      const lookup = await tx.refreshToken.findUnique({
        where: { tokenHash: hash },
        select: { sessionId: true },
      });
      if (!lookup) return null;
      // Lock the session first for both refresh and logout to serialize rotation and revocation.
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "auth_sessions" WHERE "id" = ${lookup.sessionId}::uuid FOR UPDATE`;
      if (!locked.length) return null;
      const stored = await tx.refreshToken.findUnique({
        where: { tokenHash: hash },
        include: { session: { include: { user: true } } },
      });
      if (!stored) return null;
      const now = new Date();
      if (stored.revokedAt) {
        await tx.authSession.updateMany({
          where: { id: stored.sessionId, revokedAt: null },
          data: { revokedAt: now },
        });
        await tx.refreshToken.updateMany({
          where: { sessionId: stored.sessionId, revokedAt: null },
          data: { revokedAt: now },
        });
        return null;
      }
      if (
        stored.userId !== stored.session.userId ||
        stored.expiresAt <= now ||
        stored.session.revokedAt ||
        stored.session.expiresAt <= now ||
        stored.session.user.status !== 'ACTIVE' ||
        !stored.session.user.emailVerifiedAt
      )
        return null;
      await tx.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: now },
      });
      await tx.refreshToken.create({
        data: {
          userId: stored.userId,
          sessionId: stored.sessionId,
          tokenHash: tokenDigest(replacement),
          expiresAt: stored.session.expiresAt,
        },
      });
      return { userId: stored.userId, sessionId: stored.sessionId };
    });
    if (!result)
      throw new UnauthorizedException('Invalid or expired refresh token.');
    return this.issueTokens(result.userId, result.sessionId, replacement);
  }

  async logout(userId: string, sessionId: string) {
    const revoked = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "auth_sessions" WHERE "id" = ${sessionId}::uuid AND "userId" = ${userId}::uuid FOR UPDATE`;
      if (!locked.length) return false;
      const now = new Date();
      const updated = await tx.authSession.updateMany({
        where: { id: sessionId, userId, revokedAt: null },
        data: { revokedAt: now },
      });
      if (!updated.count) return false;
      await tx.refreshToken.updateMany({
        where: { sessionId, userId, revokedAt: null },
        data: { revokedAt: now },
      });
      return true;
    });
    if (!revoked) throw new UnauthorizedException('Session unavailable.');
    return { status: 'logged_out' };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const passwordHash = await hashPassword(dto.password);
    try {
      const result = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email, passwordHash, role: dto.role },
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            createdAt: true,
          },
        });
        if (dto.role === 'STUDENT') {
          await tx.studentProfile.create({ data: { userId: user.id } });
        } else {
          await tx.employerProfile.create({ data: { userId: user.id } });
        }
        const token = await this.accountTokens.create(
          tx,
          user.id,
          'EMAIL_VERIFICATION',
        );
        return { user, token };
      });
      await this.accountTokens.sendVerification(
        result.user.email,
        result.token,
      );
      return result.user;
    } catch (error: unknown) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email already registered.');
      }
      throw error;
    }
  }
}
