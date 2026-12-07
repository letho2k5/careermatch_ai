import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { publicJobVisibility } from '../jobs/job-visibility.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SavedJobQueryDto } from './saved-job.dto.js';

@Injectable()
export class SavedJobService {
  constructor(private readonly db: PrismaService) {}
  private async profile(userId: string) {
    const p = await this.db.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!p) throw new NotFoundException('Student profile unavailable.');
    return p.id;
  }
  async save(userId: string, jobId: string) {
    const studentProfileId = await this.profile(userId);
    await this.db.$transaction(async (tx) => {
      const lock = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "jobs" WHERE "id" = ${jobId}::uuid FOR UPDATE`;
      if (
        !lock.length ||
        !(await tx.job.findFirst({
          where: { AND: [{ id: jobId }, publicJobVisibility(new Date())] },
          select: { id: true },
        }))
      )
        throw new NotFoundException('Job unavailable.');
      await tx.savedJob.createMany({
        data: [{ studentProfileId, jobId }],
        skipDuplicates: true,
      });
    });
    return { saved: true };
  }
  async remove(userId: string, jobId: string) {
    await this.db.savedJob.deleteMany({
      where: { studentProfileId: await this.profile(userId), jobId },
    });
    return { saved: false };
  }
  async status(userId: string, jobId: string) {
    const item = await this.db.savedJob.findUnique({
      where: {
        studentProfileId_jobId: {
          studentProfileId: await this.profile(userId),
          jobId,
        },
      },
      select: { jobId: true },
    });
    return { saved: Boolean(item) };
  }
  async list(userId: string, q: SavedJobQueryDto) {
    const studentProfileId = await this.profile(userId);
    const now = new Date();
    const visible = publicJobVisibility(now);
    const where: Prisma.SavedJobWhereInput = {
      studentProfileId,
      ...(q.keyword
        ? {
            job: {
              AND: [
                visible,
                {
                  OR: [
                    { title: { contains: q.keyword, mode: 'insensitive' } },
                    {
                      company: {
                        displayName: {
                          contains: q.keyword,
                          mode: 'insensitive',
                        },
                      },
                    },
                  ],
                },
              ],
            },
          }
        : {}),
    };
    const [rows, total] = await this.db.$transaction(
      async (tx) => {
        const rows = await tx.savedJob.findMany({
          where,
          select: { jobId: true, createdAt: true },
          orderBy: [{ createdAt: q.order }, { jobId: 'asc' }],
          skip: (q.page - 1) * q.limit,
          take: q.limit,
        });
        const total = await tx.savedJob.count({ where });
        const publicJobs = await tx.job.findMany({
          where: { AND: [visible, { id: { in: rows.map((x) => x.jobId) } }] },
          select: {
            id: true,
            title: true,
            location: true,
            employmentType: true,
            workMode: true,
            salaryMin: true,
            salaryMax: true,
            salaryCurrency: true,
            expiresAt: true,
            company: { select: { id: true, displayName: true, logoUrl: true } },
          },
        });
        const map = new Map(publicJobs.map((job) => [job.id, job]));
        return [
          rows.map((row) => ({
            jobId: row.jobId,
            savedAt: row.createdAt,
            available: map.has(row.jobId),
            job: map.get(row.jobId) ?? null,
          })),
          total,
        ] as const;
      },
      { isolationLevel: 'RepeatableRead' },
    );
    return {
      data: rows,
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.ceil(total / q.limit),
    };
  }
}
