import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AdminDecisionDto } from './admin-users.dto.js';

@Injectable()
export class AdminJobsService {
  constructor(private readonly db: PrismaService) {}
  async list() {
    return this.db.job.findMany({
      where: { status: 'PENDING_REVIEW' },
      select: {
        id: true,
        title: true,
        status: true,
        company: {
          select: { id: true, displayName: true, verificationStatus: true },
        },
        createdAt: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 100,
    });
  }
  async decide(
    actorId: string,
    id: string,
    action: 'approve' | 'reject' | 'unpublish',
    dto: AdminDecisionDto,
  ) {
    const reason = dto.reason.trim();
    if (reason.length < 3) throw new BadRequestException('Reason is required.');
    return this.db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "jobs" WHERE "id" = ${id}::uuid FOR UPDATE`;
      if (!locked.length) throw new NotFoundException('Job unavailable.');
      const links = await tx.job.findUniqueOrThrow({
        where: { id },
        select: { companyId: true, createdBy: { select: { userId: true } } },
      });
      await tx.$queryRaw`SELECT "id" FROM "companies" WHERE "id" = ${links.companyId}::uuid FOR UPDATE`;
      await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${links.createdBy.userId}::uuid FOR UPDATE`;
      const job = await tx.job.findUniqueOrThrow({
        where: { id },
        include: {
          company: { select: { verificationStatus: true } },
          createdBy: {
            select: { userId: true, user: { select: { status: true } } },
          },
        },
      });
      if (
        action === 'unpublish'
          ? !['PUBLISHED', 'PAUSED'].includes(job.status)
          : job.status !== 'PENDING_REVIEW'
      )
        throw new ConflictException('Invalid job transition.');
      if (action === 'approve') {
        if (
          job.company.verificationStatus !== 'VERIFIED' ||
          job.createdBy.user.status !== 'ACTIVE'
        )
          throw new ConflictException('Employer or company is not eligible.');
        if (!job.title.trim() || !job.description.trim())
          throw new BadRequestException('Job is incomplete.');
        if (job.expiresAt && job.expiresAt <= new Date())
          throw new ConflictException('Job deadline has passed.');
      }
      const status =
        action === 'approve'
          ? 'PUBLISHED'
          : action === 'reject'
            ? 'REJECTED'
            : 'CLOSED';
      const updated = await tx.job.update({
        where: { id },
        data: {
          status,
          ...(action === 'approve' ? { publishedAt: new Date() } : {}),
        },
        select: { id: true, status: true, publishedAt: true, updatedAt: true },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actorId,
          action: 'JOB_MODERATED',
          entityType: 'Job',
          entityId: id,
          metadata: { previousStatus: job.status, status, reason },
        },
      });
      await tx.notification.create({
        data: {
          userId: job.createdBy.userId,
          type: 'SYSTEM_ANNOUNCEMENT',
          title: 'Job moderation updated',
          body: `Your job status is ${status}.`,
          data: { jobId: id, status },
        },
      });
      return updated;
    });
  }
}
