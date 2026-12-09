import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateJobDto, EmployerJobQueryDto, UpdateJobDto } from './job.dto.js';

@Injectable()
export class EmployerJobService {
  constructor(private readonly db: PrismaService) {}
  private async employer(userId: string) {
    const e = await this.db.employerProfile.findUnique({
      where: { userId },
      select: {
        id: true,
        companyId: true,
        company: { select: { verificationStatus: true } },
      },
    });
    if (!e?.companyId)
      throw new NotFoundException('Linked company unavailable.');
    return e;
  }
  async list(userId: string, q: EmployerJobQueryDto) {
    const e = await this.employer(userId);
    const where = {
      createdByEmployerId: e.id,
      ...(q.status ? { status: q.status } : {}),
      ...(q.search
        ? { title: { contains: q.search, mode: 'insensitive' as const } }
        : {}),
    };
    const [data, total] = await this.db.$transaction([
      this.db.job.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.db.job.count({ where }),
    ]);
    return { data, total, page: q.page, limit: q.limit };
  }
  async get(userId: string, id: string) {
    const e = await this.employer(userId);
    const job = await this.db.job.findFirst({
      where: { id, createdByEmployerId: e.id },
      include: { requiredSkills: { include: { skill: true } } },
    });
    if (!job) throw new NotFoundException('Job unavailable.');
    return job;
  }
  private check(data: {
    title?: string | null;
    description?: string | null;
    salaryMin?: number | null;
    salaryMax?: number | null;
    expiresAt?: string | null;
  }) {
    if (data.title !== undefined && (!data.title || !data.title.trim()))
      throw new BadRequestException('Invalid title.');
    if (
      data.description !== undefined &&
      (!data.description || !data.description.trim())
    )
      throw new BadRequestException('Invalid description.');
    if (
      data.salaryMin != null &&
      data.salaryMax != null &&
      data.salaryMin > data.salaryMax
    )
      throw new BadRequestException('Invalid salary range.');
    if (data.expiresAt && new Date(data.expiresAt) <= new Date())
      throw new BadRequestException('Deadline must be in the future.');
  }
  async create(userId: string, dto: CreateJobDto) {
    const e = await this.employer(userId);
    this.check(dto);
    return this.db.$transaction(async (tx) => {
      if (
        dto.categoryId &&
        !(await tx.careerCategory.findUnique({ where: { id: dto.categoryId } }))
      )
        throw new BadRequestException('Unknown category.');
      if (
        dto.skillIds &&
        (await tx.skill.count({ where: { id: { in: dto.skillIds } } })) !==
          dto.skillIds.length
      )
        throw new BadRequestException('Unknown skill.');
      return tx.job.create({
        data: {
          title: dto.title,
          description: dto.description,
          employmentType: dto.employmentType,
          workMode: dto.workMode,
          companyId: e.companyId!,
          createdByEmployerId: e.id,
          categoryId: dto.categoryId,
          responsibilities: dto.responsibilities,
          qualifications: dto.qualifications,
          location: dto.location,
          salaryMin: dto.salaryMin,
          salaryMax: dto.salaryMax,
          expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
          requiredSkills: {
            create: (dto.skillIds ?? []).map((skillId) => ({ skillId })),
          },
        },
        include: { requiredSkills: true },
      });
    });
  }
  async update(userId: string, id: string, dto: UpdateJobDto) {
    const e = await this.employer(userId);
    return this.db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "jobs" WHERE "id" = ${id}::uuid AND "createdByEmployerId" = ${e.id}::uuid FOR UPDATE`;
      if (!locked.length) throw new NotFoundException('Job unavailable.');
      const job = await tx.job.findUniqueOrThrow({ where: { id } });
      if (!['DRAFT', 'REJECTED'].includes(job.status))
        throw new ConflictException(
          'Only drafts or rejected jobs may be edited.',
        );
      if (dto.employmentType === null || dto.workMode === null)
        throw new BadRequestException('Invalid employment type or work mode.');
      this.check({
        title: dto.title,
        description: dto.description,
        salaryMin:
          dto.salaryMin === undefined
            ? job.salaryMin?.toNumber()
            : dto.salaryMin,
        salaryMax:
          dto.salaryMax === undefined
            ? job.salaryMax?.toNumber()
            : dto.salaryMax,
        expiresAt:
          dto.expiresAt === undefined
            ? job.expiresAt?.toISOString()
            : dto.expiresAt,
      });
      if (
        dto.categoryId &&
        !(await tx.careerCategory.findUnique({ where: { id: dto.categoryId } }))
      )
        throw new BadRequestException('Unknown category.');
      if (
        dto.skillIds &&
        (await tx.skill.count({ where: { id: { in: dto.skillIds } } })) !==
          dto.skillIds.length
      )
        throw new BadRequestException('Unknown skill.');
      if (dto.skillIds) {
        await tx.jobSkill.deleteMany({ where: { jobId: id } });
        await tx.jobSkill.createMany({
          data: dto.skillIds.map((skillId) => ({ jobId: id, skillId })),
        });
      }
      return tx.job.update({
        where: { id },
        data: {
          title: dto.title,
          description: dto.description,
          employmentType: dto.employmentType,
          workMode: dto.workMode,
          categoryId: dto.categoryId,
          responsibilities: dto.responsibilities,
          qualifications: dto.qualifications,
          location: dto.location,
          salaryMin: dto.salaryMin,
          salaryMax: dto.salaryMax,
          expiresAt:
            dto.expiresAt === undefined
              ? undefined
              : dto.expiresAt === null
                ? null
                : new Date(dto.expiresAt),
        },
        include: { requiredSkills: true },
      });
    });
  }
  async transition(
    userId: string,
    id: string,
    action: 'submit' | 'close' | 'reopen',
  ) {
    const e = await this.employer(userId);
    return this.db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "jobs" WHERE "id" = ${id}::uuid AND "createdByEmployerId" = ${e.id}::uuid FOR UPDATE`;
      if (!locked.length) throw new NotFoundException('Job unavailable.');
      const job = await tx.job.findUniqueOrThrow({
        where: { id },
        include: { company: { select: { verificationStatus: true } } },
      });
      const allowed =
        action === 'submit'
          ? ['DRAFT', 'REJECTED']
          : action === 'close'
            ? ['PUBLISHED', 'PAUSED']
            : ['CLOSED'];
      if (!allowed.includes(job.status))
        throw new ConflictException('Invalid job transition.');
      if (action !== 'close') {
        if (job.company.verificationStatus !== 'VERIFIED')
          throw new ConflictException('Company verification required.');
        if (job.expiresAt && job.expiresAt <= new Date())
          throw new ConflictException('Job deadline has passed.');
      }
      const updated = await tx.job.update({
        where: { id },
        data: { status: action === 'close' ? 'CLOSED' : 'PENDING_REVIEW' },
      });
      if (action !== 'close') {
        const admins = await tx.user.findMany({
          where: { role: 'ADMIN', status: 'ACTIVE' },
          select: { id: true },
        });
        if (admins.length)
          await tx.notification.createMany({
            data: admins.map(({ id: adminId }) => ({
              userId: adminId,
              type: 'SYSTEM_ANNOUNCEMENT' as const,
              title: 'Job pending review',
              body: 'A job is awaiting moderation.',
              data: { jobId: id },
            })),
          });
      }
      return updated;
    });
  }
  async delete(userId: string, id: string) {
    const e = await this.employer(userId);
    await this.db.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "jobs" WHERE "id" = ${id}::uuid AND "createdByEmployerId" = ${e.id}::uuid FOR UPDATE`;
      if (!locked.length) throw new NotFoundException('Job unavailable.');
      const job = await tx.job.findUniqueOrThrow({ where: { id } });
      if (
        job.status !== 'DRAFT' ||
        (await tx.application.count({ where: { jobId: id } }))
      )
        throw new ConflictException('Only unused drafts can be deleted.');
      await tx.job.delete({ where: { id } });
    });
  }
}
