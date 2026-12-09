import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import type { ApplicationStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ApplicationQueryDto } from '../student/application.dto.js';
import { CvStorageService } from '../student/cv-storage.service.js';
import { UpdateCandidateStatusDto } from './candidate.dto.js';

const candidateSelect = {
  id: true,
  jobId: true,
  status: true,
  submittedAt: true,
  coverLetter: true,
  job: { select: { id: true, title: true } },
  cv: {
    select: {
      id: true,
      name: true,
      mimeType: true,
      size: true,
      studentProfileId: true,
    },
  },
  studentProfile: {
    select: {
      id: true,
      university: true,
      major: true,
      graduationYear: true,
      experience: true,
      bio: true,
      location: true,
      portfolioUrl: true,
      user: { select: { firstName: true, lastName: true } },
      skills: {
        select: {
          proficiency: true,
          yearsExperience: true,
          skill: { select: { id: true, name: true } },
        },
      },
    },
  },
} satisfies Prisma.ApplicationSelect;

function safeCandidate(
  row: Prisma.ApplicationGetPayload<{ select: typeof candidateSelect }>,
) {
  const { cv, ...application } = row;
  if (!cv || cv.studentProfileId !== row.studentProfile.id)
    return { ...application, cv: null };
  const { studentProfileId: _owner, ...safeCv } = cv;
  return { ...application, cv: safeCv };
}

const transitions: Partial<Record<ApplicationStatus, ApplicationStatus[]>> = {
  SUBMITTED: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['SHORTLISTED', 'REJECTED'],
  SHORTLISTED: ['INTERVIEWING', 'REJECTED'],
  INTERVIEWING: ['OFFERED', 'REJECTED'],
  OFFERED: ['HIRED', 'REJECTED'],
};
@Injectable()
export class CandidateService {
  constructor(
    private readonly db: PrismaService,
    private readonly storage: CvStorageService,
  ) {}
  private async employerId(userId: string) {
    const employer = await this.db.employerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!employer) throw new NotFoundException('Employer profile unavailable.');
    return employer.id;
  }
  async list(userId: string, q: ApplicationQueryDto, jobId?: string) {
    const employerId = await this.employerId(userId);
    if (
      jobId &&
      !(await this.db.job.findFirst({
        where: { id: jobId, createdByEmployerId: employerId },
        select: { id: true },
      }))
    )
      throw new NotFoundException('Job unavailable.');
    const where: Prisma.ApplicationWhereInput = {
      job: { createdByEmployerId: employerId },
      ...(jobId ? { jobId } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.keyword
        ? {
            studentProfile: {
              user: {
                OR: [
                  { firstName: { contains: q.keyword, mode: 'insensitive' } },
                  { lastName: { contains: q.keyword, mode: 'insensitive' } },
                ],
              },
            },
          }
        : {}),
    };
    return this.db.$transaction(
      async (tx) => {
        const data = await tx.application.findMany({
          where,
          select: candidateSelect,
          orderBy: [{ submittedAt: q.order }, { id: 'asc' }],
          skip: (q.page - 1) * q.limit,
          take: q.limit,
        });
        const total = await tx.application.count({ where });
        return {
          data: data.map(safeCandidate),
          total,
          page: q.page,
          limit: q.limit,
          totalPages: Math.ceil(total / q.limit),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async detail(userId: string, id: string) {
    const row = await this.db.application.findFirst({
      where: {
        id,
        job: { createdByEmployerId: await this.employerId(userId) },
      },
      select: candidateSelect,
    });
    if (!row) throw new NotFoundException('Application unavailable.');
    return safeCandidate(row);
  }
  async history(userId: string, id: string) {
    await this.detail(userId, id);
    return this.db.applicationStatusHistory.findMany({
      where: { applicationId: id },
      select: {
        id: true,
        previousStatus: true,
        status: true,
        actorUserId: true,
        note: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }
  async download(userId: string, id: string) {
    const row = await this.db.application.findFirst({
      where: {
        id,
        job: { createdByEmployerId: await this.employerId(userId) },
      },
      select: {
        studentProfileId: true,
        cv: {
          select: {
            studentProfileId: true,
            storageKey: true,
            name: true,
            mimeType: true,
          },
        },
      },
    });
    if (!row?.cv || row.cv.studentProfileId !== row.studentProfileId)
      throw new NotFoundException('CV unavailable.');
    try {
      return {
        data: await this.storage.get(row.cv.storageKey),
        name: row.cv.name,
        mimeType: row.cv.mimeType,
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT')
        throw new NotFoundException('CV unavailable.');
      throw error;
    }
  }
  async status(userId: string, id: string, dto: UpdateCandidateStatusDto) {
    const employerId = await this.employerId(userId);
    return this.db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        { status: ApplicationStatus }[]
      >`SELECT a."status" FROM "applications" a JOIN "jobs" j ON j."id" = a."jobId" WHERE a."id" = ${id}::uuid AND j."createdByEmployerId" = ${employerId}::uuid FOR UPDATE OF a`;
      if (!rows.length) throw new NotFoundException('Application unavailable.');
      const previous = rows[0].status;
      if (dto.status === 'WITHDRAWN')
        throw new ConflictException(
          'Only the student can withdraw an application.',
        );
      if (previous === dto.status)
        return safeCandidate(
          await tx.application.findUniqueOrThrow({
            where: { id },
            select: candidateSelect,
          }),
        );
      if (!transitions[previous]?.includes(dto.status))
        throw new ConflictException('Invalid application transition.');
      if (dto.status === 'REJECTED' && !dto.note?.trim())
        throw new BadRequestException('A reason is required for rejection.');
      const updated = await tx.application.update({
        where: { id },
        data: {
          status: dto.status,
          statusHistory: {
            create: {
              status: dto.status,
              previousStatus: previous,
              actorUserId: userId,
              note: dto.note?.trim() || null,
            },
          },
        },
        select: candidateSelect,
      });
      const owner = await tx.studentProfile.findUniqueOrThrow({
        where: { id: updated.studentProfile.id },
        select: { userId: true },
      });
      await tx.notification.create({
        data: {
          userId: owner.userId,
          type: 'APPLICATION_UPDATE',
          title: 'Application status updated',
          body: `Your application status is ${dto.status}.`,
          data: { applicationId: id, status: dto.status },
        },
      });
      return safeCandidate(updated);
    });
  }
}
