import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { Prisma, type AccountTokenType } from '../generated/prisma/client.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { hashPassword } from './password.js';

const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const generic = {
  message: 'If eligible, instructions may be sent. Please retry if needed.',
};

@Injectable()
export class AccountTokenService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async create(
    tx: Prisma.TransactionClient,
    userId: string,
    type: AccountTokenType,
  ) {
    const now = new Date();
    await tx.accountToken.updateMany({
      where: { userId, type, usedAt: null },
      data: { usedAt: now },
    });
    const token = randomBytes(32).toString('base64url');
    await tx.accountToken.create({
      data: {
        userId,
        type,
        tokenHash: digest(token),
        expiresAt: new Date(
          now.getTime() +
            (type === 'EMAIL_VERIFICATION' ? 24 * 60 * 60_000 : 15 * 60_000),
        ),
      },
    });
    return token;
  }

  async sendVerification(email: string, token: string) {
    await this.mail.sendVerification(email, token);
  }

  async request(email: string, type: AccountTokenType) {
    const issued = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { email } });
      if (!user) return null;
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${user.id}::uuid FOR UPDATE`;
      const current = await tx.user.findUniqueOrThrow({
        where: { id: user.id },
      });
      if (
        type === 'EMAIL_VERIFICATION'
          ? current.status !== 'PENDING_EMAIL_VERIFICATION'
          : current.status !== 'ACTIVE' || !current.emailVerifiedAt
      )
        return null;
      return {
        email: current.email,
        token: await this.create(tx, current.id, type),
      };
    });
    if (issued) {
      try {
        if (type === 'EMAIL_VERIFICATION')
          await this.mail.sendVerification(issued.email, issued.token);
        else await this.mail.sendPasswordReset(issued.email, issued.token);
      } catch {
        /* A generic response prevents account enumeration; callers may retry. */
      }
    }
    return generic;
  }

  async consume(token: string, type: AccountTokenType, password?: string) {
    const passwordHash =
      password === undefined ? undefined : await hashPassword(password);
    const consumed = await this.prisma.$transaction(async (tx) => {
      const tokenHash = digest(token);
      const lookup = await tx.accountToken.findUnique({ where: { tokenHash } });
      if (!lookup || lookup.type !== type) return false;
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${lookup.userId}::uuid FOR UPDATE`;
      const stored = await tx.accountToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      });
      const now = new Date();
      if (
        !stored ||
        stored.type !== type ||
        stored.usedAt ||
        stored.expiresAt <= now
      )
        return false;
      if (type === 'EMAIL_VERIFICATION') {
        if (stored.user.status !== 'PENDING_EMAIL_VERIFICATION') return false;
        await tx.user.update({
          where: { id: stored.userId },
          data: { status: 'ACTIVE', emailVerifiedAt: now },
        });
      } else {
        if (
          stored.user.status !== 'ACTIVE' ||
          !stored.user.emailVerifiedAt ||
          !passwordHash
        )
          return false;
        await tx.user.update({
          where: { id: stored.userId },
          data: { passwordHash },
        });
        await tx.authSession.updateMany({
          where: { userId: stored.userId, revokedAt: null },
          data: { revokedAt: now },
        });
        await tx.refreshToken.updateMany({
          where: { userId: stored.userId, revokedAt: null },
          data: { revokedAt: now },
        });
      }
      await tx.accountToken.updateMany({
        where: { userId: stored.userId, type, usedAt: null },
        data: { usedAt: now },
      });
      return true;
    });
    if (!consumed) throw new BadRequestException('Invalid or expired token.');
    return {
      status:
        type === 'EMAIL_VERIFICATION' ? 'email_verified' : 'password_reset',
    };
  }
}
