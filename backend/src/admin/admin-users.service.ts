import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AdminUserQueryDto,
  AdminUserStatusDto,
} from './admin-users.dto.js';

const safeUser = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  status: true,
  emailVerifiedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class AdminUsersService {
  constructor(private readonly db: PrismaService) {}
  async list(query: AdminUserQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.UserWhereInput = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' } },
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    return this.db.$transaction(
      async (tx) => {
        const data = await tx.user.findMany({
          where,
          select: safeUser,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        });
        const total = await tx.user.count({ where });
        return { data, total, page: query.page, limit: query.limit };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async detail(id: string) {
    const user = await this.db.user.findUnique({
      where: { id },
      select: safeUser,
    });
    if (!user) throw new NotFoundException('User unavailable.');
    return user;
  }
  async history(id: string) {
    await this.detail(id);
    return this.db.auditLog.findMany({
      where: { entityType: 'User', entityId: id },
      select: {
        id: true,
        action: true,
        actorUserId: true,
        metadata: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
  }
  async changeStatus(actorId: string, id: string, dto: AdminUserStatusDto) {
    const reason = dto.reason.trim();
    if (reason.length < 3) throw new BadRequestException('Reason is required.');
    if (actorId === id && dto.status === 'SUSPENDED')
      throw new ConflictException('Cannot suspend your own account.');
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(721648201)::text AS locked`;
      const rows = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "users" WHERE "id" = ${id}::uuid FOR UPDATE`;
      if (!rows.length) throw new NotFoundException('User unavailable.');
      const user = await tx.user.findUniqueOrThrow({
        where: { id },
        select: safeUser,
      });
      if (!['ACTIVE', 'SUSPENDED'].includes(user.status))
        throw new ConflictException(
          'Account is not eligible for this transition.',
        );
      if (user.status === dto.status) return user;
      if (
        user.role === 'ADMIN' &&
        dto.status === 'SUSPENDED' &&
        (await tx.user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } })) <=
          1
      )
        throw new ConflictException('Cannot suspend the last active admin.');
      const updated = await tx.user.update({
        where: { id },
        data: { status: dto.status },
        select: safeUser,
      });
      if (dto.status === 'SUSPENDED') {
        const revokedAt = new Date();
        await tx.authSession.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt },
        });
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt },
        });
      }
      await tx.auditLog.create({
        data: {
          actorUserId: actorId,
          action: 'USER_STATUS_CHANGED',
          entityType: 'User',
          entityId: id,
          metadata: { previousStatus: user.status, status: dto.status, reason },
        },
      });
      await tx.notification.create({
        data: {
          userId: id,
          type: 'ACCOUNT_SECURITY',
          title: 'Account status updated',
          body: 'Your account status has been updated.',
        },
      });
      return updated;
    });
  }
}
