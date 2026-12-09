import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { publicJobVisibility } from '../jobs/job-visibility.js';
import type { Prisma } from '../generated/prisma/client.js';
import type {
  CreateReportDto,
  UpdateReportDto,
  ReportQueryDto,
} from './reports.dto.js';

@Injectable()
export class ReportsService {
  constructor(private readonly db: PrismaService) {}
  async create(userId: string, dto: CreateReportDto) {
    const reason = dto.reason.trim();
    if (reason.length < 10)
      throw new BadRequestException('Report reason is too short.');
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`report:${userId}`}, 0))::text AS locked`;
      const count = await tx.report.count({
        where: {
          reporterUserId: userId,
          createdAt: { gte: new Date(Date.now() - 3600000) },
        },
      });
      if (count >= 5)
        throw new HttpException('Report rate limit exceeded.', 429);
      if (
        await tx.report.findFirst({
          where: {
            reporterUserId: userId,
            targetType: dto.targetType,
            targetId: dto.targetId,
            status: { in: ['OPEN', 'UNDER_REVIEW'] },
          },
          select: { id: true },
        })
      )
        throw new ConflictException('An open report already exists.');
      let exists = false;
      if (dto.targetType === 'USER')
        exists = !!(await tx.user.findFirst({
          where: { id: dto.targetId, status: 'ACTIVE' },
          select: { id: true },
        }));
      if (dto.targetType === 'COMPANY')
        exists = !!(await tx.company.findFirst({
          where: { id: dto.targetId, verificationStatus: 'VERIFIED' },
          select: { id: true },
        }));
      if (dto.targetType === 'JOB')
        exists = !!(await tx.job.findFirst({
          where: {
            AND: [{ id: dto.targetId }, publicJobVisibility(new Date())],
          },
          select: { id: true },
        }));
      if (dto.targetType === 'APPLICATION')
        exists = !!(await tx.application.findFirst({
          where: {
            id: dto.targetId,
            OR: [
              { studentProfile: { userId } },
              { job: { createdBy: { userId } } },
            ],
          },
          select: { id: true },
        }));
      if (!exists) throw new NotFoundException('Report target unavailable.');
      const report = await tx.report.create({
        data: {
          reporterUserId: userId,
          targetType: dto.targetType,
          targetId: dto.targetId,
          category: dto.category,
          reason,
        },
        select: {
          id: true,
          targetType: true,
          category: true,
          targetId: true,
          reason: true,
          status: true,
          createdAt: true,
        },
      });
      const admins = await tx.user.findMany({
        where: { role: 'ADMIN', status: 'ACTIVE' },
        select: { id: true },
      });
      if (admins.length)
        await tx.notification.createMany({
          data: admins.map(({ id }) => ({
            userId: id,
            type: 'SYSTEM_ANNOUNCEMENT' as const,
            title: 'New report',
            body: 'A report requires review.',
            data: { reportId: report.id },
          })),
        });
      return report;
    });
  }
  async list(query: ReportQueryDto, userId?: string) {
    const search = query.search?.trim();
    const where: Prisma.ReportWhereInput = {
      ...(userId ? { reporterUserId: userId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.targetType ? { targetType: query.targetType } : {}),
      ...(search ? { reason: { contains: search, mode: 'insensitive' } } : {}),
    };
    return this.db.$transaction(
      async (tx) => {
        const data = await tx.report.findMany({
          where,
          select: {
            id: true,
            targetType: true,
            category: true,
            targetId: true,
            reason: true,
            status: true,
            createdAt: true,
            resolvedAt: true,
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        });
        const total = await tx.report.count({ where });
        return { data, total, page: query.page, limit: query.limit };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async detail(id: string) {
    const item = await this.db.report.findUnique({
      where: { id },
      select: {
        id: true,
        targetType: true,
        category: true,
        targetId: true,
        reason: true,
        status: true,
        resolutionNote: true,
        resolverUserId: true,
        createdAt: true,
        resolvedAt: true,
      },
    });
    if (!item) throw new NotFoundException('Report unavailable.');
    return item;
  }
  async update(actorId: string, id: string, dto: UpdateReportDto) {
    const note = dto.note.trim();
    if (note.length < 3) throw new BadRequestException('Note is required.');
    return this.db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "reports" WHERE "id" = ${id}::uuid FOR UPDATE`;
      if (!rows.length) throw new NotFoundException('Report unavailable.');
      const before = await tx.report.findUniqueOrThrow({ where: { id } });
      if (
        !['OPEN', 'UNDER_REVIEW'].includes(before.status) ||
        (before.status === 'UNDER_REVIEW' && dto.status === 'UNDER_REVIEW')
      )
        throw new ConflictException('Invalid report transition.');
      const terminal = dto.status === 'RESOLVED' || dto.status === 'DISMISSED';
      const item = await tx.report.update({
        where: { id },
        data: {
          status: dto.status,
          resolutionNote: note,
          resolverUserId: actorId,
          resolvedAt: terminal ? new Date() : null,
        },
        select: { id: true, status: true, resolvedAt: true },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actorId,
          action: 'REPORT_STATUS_CHANGED',
          entityType: 'Report',
          entityId: id,
          metadata: { previousStatus: before.status, status: dto.status, note },
        },
      });
      if (terminal)
        await tx.notification.create({
          data: {
            userId: before.reporterUserId,
            type: 'SYSTEM_ANNOUNCEMENT',
            title: 'Report updated',
            body: 'Your report has been reviewed.',
            data: { reportId: id, status: dto.status },
          },
        });
      return item;
    });
  }
}
