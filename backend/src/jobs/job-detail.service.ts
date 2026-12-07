import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { publicJobVisibility } from './job-visibility.js';

const detailSelect = {
  id: true,
  title: true,
  description: true,
  responsibilities: true,
  qualifications: true,
  location: true,
  employmentType: true,
  workMode: true,
  salaryMin: true,
  salaryMax: true,
  salaryCurrency: true,
  publishedAt: true,
  expiresAt: true,
  category: { select: { id: true, name: true } },
  company: {
    select: {
      id: true,
      displayName: true,
      logoUrl: true,
      websiteUrl: true,
      industry: true,
      description: true,
      headquarters: true,
      size: true,
    },
  },
  requiredSkills: {
    select: {
      isRequired: true,
      importance: true,
      skill: { select: { id: true, name: true } },
    },
    orderBy: { skillId: 'asc' as const },
  },
} as const;

@Injectable()
export class JobDetailService {
  constructor(private readonly db: PrismaService) {}
  async detail(id: string) {
    const job = await this.db.job.findFirst({
      where: { AND: [{ id }, publicJobVisibility(new Date())] },
      select: detailSelect,
    });
    if (!job) throw new NotFoundException('Job unavailable.');
    return job;
  }
  async skills(id: string) {
    return (await this.detail(id)).requiredSkills;
  }
  async related(id: string) {
    const job = await this.detail(id);
    const skills = job.requiredSkills.map((item) => item.skill.id);
    const related = [
      ...(job.category ? [{ categoryId: job.category.id }] : []),
      ...(skills.length
        ? [{ requiredSkills: { some: { skillId: { in: skills } } } }]
        : []),
    ];
    if (!related.length) return [];
    return this.db.job.findMany({
      where: {
        AND: [
          publicJobVisibility(new Date()),
          { id: { not: id } },
          { OR: related },
        ],
      },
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
        company: { select: { id: true, displayName: true, logoUrl: true } },
      },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      take: 10,
    });
  }
}
