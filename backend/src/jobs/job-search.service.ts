import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JobSearchDto } from './job-search.dto.js';

@Injectable()
export class JobSearchService {
  constructor(private readonly db: PrismaService) {}
  async search(q: JobSearchDto) {
    if (
      q.salaryMin !== undefined &&
      q.salaryMax !== undefined &&
      q.salaryMin > q.salaryMax
    )
      throw new BadRequestException('Invalid salary range.');
    const now = new Date();
    const filters: Prisma.JobWhereInput[] = [
      {
        status: 'PUBLISHED',
        publishedAt: { lte: now },
        company: { verificationStatus: 'VERIFIED' },
        createdBy: {
          user: { status: 'ACTIVE', emailVerifiedAt: { not: null } },
        },
      },
      { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
    ];
    if (q.keyword)
      filters.push({
        OR: [
          { title: { contains: q.keyword, mode: 'insensitive' } },
          { description: { contains: q.keyword, mode: 'insensitive' } },
          {
            company: {
              displayName: { contains: q.keyword, mode: 'insensitive' },
            },
          },
          {
            requiredSkills: {
              some: {
                skill: { name: { contains: q.keyword, mode: 'insensitive' } },
              },
            },
          },
        ],
      });
    if (q.categoryId) filters.push({ categoryId: q.categoryId });
    if (q.companyId) filters.push({ companyId: q.companyId });
    if (q.location)
      filters.push({ location: { contains: q.location, mode: 'insensitive' } });
    if (q.employmentType) filters.push({ employmentType: q.employmentType });
    if (q.workMode) filters.push({ workMode: q.workMode });
    if (q.salaryMin !== undefined)
      filters.push({ salaryMax: { gte: q.salaryMin } });
    if (q.salaryMax !== undefined)
      filters.push({ salaryMin: { lte: q.salaryMax } });
    for (const skillId of q.skillIds ?? [])
      filters.push({ requiredSkills: { some: { skillId } } });
    const where: Prisma.JobWhereInput = { AND: filters };
    const ordering: Prisma.JobOrderByWithRelationInput =
      q.sortBy === 'publishedAt'
        ? { publishedAt: q.sortOrder }
        : q.sortBy === 'salaryMin'
          ? { salaryMin: { sort: q.sortOrder, nulls: 'last' } }
          : { expiresAt: { sort: q.sortOrder, nulls: 'last' } };
    const [data, total] = await this.db.$transaction(
      async (tx) => {
        const data = await tx.job.findMany({
          where,
          select: {
            id: true,
            title: true,
            location: true,
            employmentType: true,
            workMode: true,
            salaryMin: true,
            salaryMax: true,
            salaryCurrency: true,
            publishedAt: true,
            expiresAt: true,
            category: { select: { id: true, name: true } },
            company: { select: { id: true, displayName: true, logoUrl: true } },
            requiredSkills: {
              select: { skill: { select: { id: true, name: true } } },
            },
          },
          orderBy: [ordering, { id: 'asc' }],
          skip: (q.page - 1) * q.limit,
          take: q.limit,
        });
        const total = await tx.job.count({ where });
        return [data, total] as const;
      },
      { isolationLevel: 'RepeatableRead' },
    );
    return {
      data,
      total,
      page: q.page,
      limit: q.limit,
      totalPages: Math.ceil(total / q.limit),
    };
  }
}
