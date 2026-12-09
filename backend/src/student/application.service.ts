import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import type { ApplicationStatus } from '../generated/prisma/enums.js';
import { publicJobVisibility } from '../jobs/job-visibility.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  ApplicationQueryDto,
  CreateApplicationDto,
} from './application.dto.js';
import { CvStorageService } from './cv-storage.service.js';

const applicationSelect = {
  id: true,
  jobId: true,
  studentProfileId: true,
  status: true,
  coverLetter: true,
  submittedAt: true,
  updatedAt: true,
  job: {
    select: {
      id: true,
      title: true,
      company: { select: { id: true, displayName: true } },
    },
  },
  cv: {
    select: {
      id: true,
      name: true,
      size: true,
      mimeType: true,
      studentProfileId: true,
    },
  },
} satisfies Prisma.ApplicationSelect;

function safeApplication(
  row: Prisma.ApplicationGetPayload<{ select: typeof applicationSelect }>,
) {
  const { cv, studentProfileId, ...application } = row;
  if (!cv || cv.studentProfileId !== studentProfileId)
    return { ...application, cv: null };
  const { studentProfileId: _owner, ...safeCv } = cv;
  return { ...application, cv: safeCv };
}

@Injectable()
export class ApplicationService {
  constructor(
    private readonly db: PrismaService,
    private readonly storage: CvStorageService,
  ) {}
  private async profile(userId: string) {
    const profile = await this.db.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Student profile unavailable.');
    return profile.id;
  }
  async create(userId: string, dto: CreateApplicationDto) {
    const studentProfileId = await this.profile(userId);
    try {
      return await this.db.$transaction(async (tx) => {
        const jobs = await tx.$queryRaw<
          { id: string }[]
        >`SELECT "id" FROM "jobs" WHERE "id" = ${dto.jobId}::uuid FOR UPDATE`;
        if (
          !jobs.length ||
          !(await tx.job.findFirst({
            where: {
              AND: [{ id: dto.jobId }, publicJobVisibility(new Date())],
            },
            select: { id: true },
          }))
        )
          throw new NotFoundException('Job unavailable.');
        const cv = await tx.cv.findFirst({
          where: {
            studentProfileId,
            ...(dto.cvId ? { id: dto.cvId } : { isDefault: true }),
          },
          select: { id: true, storageKey: true },
        });
        if (!cv) throw new NotFoundException('CV unavailable.');
        const locked = await tx.$queryRaw<
          { id: string }[]
        >`SELECT "id" FROM "cvs" WHERE "id" = ${cv.id}::uuid AND "studentProfileId" = ${studentProfileId}::uuid FOR UPDATE`;
        if (!locked.length) throw new NotFoundException('CV unavailable.');
        try {
          await this.storage.get(cv.storageKey);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT')
            throw new NotFoundException('CV file unavailable.');
          throw error;
        }
        const application = await tx.application.create({
          data: {
            jobId: dto.jobId,
            studentProfileId,
            cvId: cv.id,
            coverLetter: dto.coverLetter,
            statusHistory: {
              create: { status: 'SUBMITTED', actorUserId: userId },
            },
          },
          select: applicationSelect,
        });
        const job = await tx.job.findUniqueOrThrow({
          where: { id: dto.jobId },
          select: { createdBy: { select: { userId: true } } },
        });
        await tx.notification.createMany({
          data: [
            {
              userId,
              type: 'APPLICATION_UPDATE',
              title: 'Application submitted',
              body: 'Your application was submitted.',
              data: { applicationId: application.id },
            },
            {
              userId: job.createdBy.userId,
              type: 'APPLICATION_UPDATE',
              title: 'New application',
              body: 'A candidate applied to your job.',
              data: { applicationId: application.id },
            },
          ],
        });
        return safeApplication(application);
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new ConflictException('Already applied to this job.');
      throw error;
    }
  }
  async list(userId: string, query: ApplicationQueryDto) {
    const studentProfileId = await this.profile(userId);
    const where: Prisma.ApplicationWhereInput = {
      studentProfileId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.keyword
        ? {
            job: {
              OR: [
                { title: { contains: query.keyword, mode: 'insensitive' } },
                {
                  company: {
                    displayName: {
                      contains: query.keyword,
                      mode: 'insensitive',
                    },
                  },
                },
              ],
            },
          }
        : {}),
    };
    return this.db.$transaction(
      async (tx) => {
        const data = await tx.application.findMany({
          where,
          select: applicationSelect,
          orderBy: [{ submittedAt: query.order }, { id: 'asc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        });
        const total = await tx.application.count({ where });
        return {
          data: data.map(safeApplication),
          total,
          page: query.page,
          limit: query.limit,
          totalPages: Math.ceil(total / query.limit),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async detail(userId: string, id: string) {
    const application = await this.db.application.findFirst({
      where: { id, studentProfileId: await this.profile(userId) },
      select: applicationSelect,
    });
    if (!application) throw new NotFoundException('Application unavailable.');
    return safeApplication(application);
  }
  async history(userId: string, id: string) {
    await this.detail(userId, id);
    return this.db.applicationStatusHistory.findMany({
      where: { applicationId: id },
      select: { id: true, status: true, createdAt: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }
  async withdraw(userId: string, id: string) {
    const studentProfileId = await this.profile(userId);
    return this.db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        { status: ApplicationStatus }[]
      >`SELECT "status" FROM "applications" WHERE "id" = ${id}::uuid AND "studentProfileId" = ${studentProfileId}::uuid FOR UPDATE`;
      if (!rows.length) throw new NotFoundException('Application unavailable.');
      if (
        !['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEWING'].includes(
          rows[0].status,
        )
      )
        throw new ConflictException(
          'Application cannot be withdrawn in its current state.',
        );
      const updated = await tx.application.update({
        where: { id },
        data: {
          status: 'WITHDRAWN',
          statusHistory: {
            create: {
              status: 'WITHDRAWN',
              previousStatus: rows[0].status,
              actorUserId: userId,
            },
          },
        },
        select: applicationSelect,
      });
      const job = await tx.job.findUniqueOrThrow({
        where: { id: updated.jobId },
        select: { createdBy: { select: { userId: true } } },
      });
      await tx.notification.create({
        data: {
          userId: job.createdBy.userId,
          type: 'APPLICATION_UPDATE',
          title: 'Application withdrawn',
          body: 'A candidate withdrew an application.',
          data: { applicationId: id },
        },
      });
      return safeApplication(updated);
    });
  }
}
