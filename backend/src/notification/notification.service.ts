import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { NotificationQueryDto } from './notification.dto.js';

@Injectable()
export class NotificationService {
  constructor(private readonly db: PrismaService) {}

  async list(userId: string, query: NotificationQueryDto) {
    const where = {
      userId,
      ...(query.status
        ? { readAt: query.status === 'unread' ? null : { not: null } }
        : {}),
    };
    return this.db.$transaction(
      async (tx) => {
        const data = await tx.notification.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        });
        const total = await tx.notification.count({ where });
        return {
          data,
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async unreadCount(userId: string) {
    return {
      count: await this.db.notification.count({
        where: { userId, readAt: null },
      }),
    };
  }
  async detail(userId: string, id: string) {
    const item = await this.db.notification.findFirst({
      where: { id, userId },
    });
    if (!item) throw new NotFoundException('Notification unavailable.');
    return item;
  }
  async read(userId: string, id: string) {
    const result = await this.db.notification.updateMany({
      where: { id, userId, readAt: null },
      data: { readAt: new Date() },
    });
    if (!result.count) return this.detail(userId, id);
    return this.detail(userId, id);
  }
  async readAll(userId: string) {
    const result = await this.db.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { updated: result.count };
  }
  async remove(userId: string, id: string) {
    const result = await this.db.notification.deleteMany({
      where: { id, userId },
    });
    if (!result.count) throw new NotFoundException('Notification unavailable.');
    return { deleted: true };
  }
}
