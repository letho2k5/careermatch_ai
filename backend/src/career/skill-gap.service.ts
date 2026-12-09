import { Injectable, NotFoundException } from '@nestjs/common';
import { publicJobVisibility } from '../jobs/job-visibility.js';
import {
  compareSkills,
  type SkillRequirement,
} from '../matching/skill-comparison.js';
import { PrismaService } from '../prisma/prisma.service.js';

const limit = 200;
const requirementsSelect = {
  skillId: true,
  isRequired: true,
  importance: true,
  skill: { select: { name: true } },
} as const;

@Injectable()
export class SkillGapService {
  constructor(private readonly db: PrismaService) {}

  async summary(userId: string) {
    const profile = await this.db.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Student profile unavailable.');
    const goals = await this.db.careerGoal.findMany({
      where: { studentProfileId: profile.id, status: 'ACTIVE' },
      select: { id: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: 11,
    });
    const summaries: Awaited<ReturnType<SkillGapService['goal']>>[] = [];
    for (const goal of goals.slice(0, 10))
      summaries.push(await this.goal(userId, goal.id));
    return { data: summaries, goalLimit: 10, truncated: goals.length > 10 };
  }

  async job(userId: string, id: string) {
    return this.db.$transaction(
      async (tx) => {
        const profile = await tx.studentProfile.findUnique({
          where: { userId },
          select: { skills: { select: { skillId: true, proficiency: true } } },
        });
        if (!profile)
          throw new NotFoundException('Student profile unavailable.');
        const job = await tx.job.findFirst({
          where: { AND: [{ id }, publicJobVisibility(new Date())] },
          select: {
            id: true,
            title: true,
            requiredSkills: { select: requirementsSelect },
          },
        });
        if (!job) throw new NotFoundException('Job unavailable.');
        return this.result(
          'job',
          job.id,
          job.title,
          job.requiredSkills,
          profile.skills,
          {
            source: 'job_requirements',
            jobCount: 1,
            truncated: false,
          },
        );
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  async goal(userId: string, id: string) {
    return this.db.$transaction(
      async (tx) => {
        const profile = await tx.studentProfile.findUnique({
          where: { userId },
          select: {
            id: true,
            skills: { select: { skillId: true, proficiency: true } },
          },
        });
        if (!profile)
          throw new NotFoundException('Student profile unavailable.');
        const goal = await tx.careerGoal.findFirst({
          where: { id, studentProfileId: profile.id },
          select: { id: true, title: true, categoryId: true },
        });
        if (!goal) throw new NotFoundException('Career goal unavailable.');
        const where = {
          AND: [
            { categoryId: goal.categoryId! },
            publicJobVisibility(new Date()),
          ],
        };
        const jobs = goal.categoryId
          ? await tx.job.findMany({
              where,
              orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
              take: limit,
              select: { requiredSkills: { select: requirementsSelect } },
            })
          : [];
        const total = goal.categoryId ? await tx.job.count({ where }) : 0;
        const aggregate = new Map<
          string,
          SkillRequirement & { occurrences: number }
        >();
        for (const job of jobs)
          for (const skill of job.requiredSkills) {
            const previous = aggregate.get(skill.skillId);
            aggregate.set(skill.skillId, {
              ...skill,
              isRequired: (previous?.isRequired ?? false) || skill.isRequired,
              importance: Math.max(previous?.importance ?? 0, skill.importance),
              occurrences: (previous?.occurrences ?? 0) + 1,
            });
          }
        return this.result(
          'career_goal',
          goal.id,
          goal.title,
          [...aggregate.values()],
          profile.skills,
          {
            source: 'published_jobs_in_category_not_official_standard',
            jobCount: jobs.length,
            totalEligibleJobs: total,
            truncated: total > limit,
          },
        );
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }

  private result<T extends SkillRequirement>(
    type: string,
    id: string,
    title: string,
    requirements: T[],
    skills: { skillId: string; proficiency: string }[],
    source: object,
  ) {
    const comparison = compareSkills(requirements, skills);
    const missing = [...comparison.missing].sort(
      (a, b) =>
        Number(b.isRequired) - Number(a.isRequired) ||
        b.importance - a.importance ||
        a.skill.name.localeCompare(b.skill.name),
    );
    return {
      targetType: type,
      targetId: id,
      targetTitle: title,
      totalRequiredSkills: requirements.length,
      matchedSkills: comparison.matched.map(comparison.describe),
      missingSkills: missing.map(comparison.describe),
      insufficientSkills: null,
      skillCoverage:
        skills.length && requirements.length
          ? Math.round(
              (comparison.matched.length * 10000) / requirements.length,
            ) / 100
          : null,
      weightedSkillScore: comparison.skillScore,
      prioritySkills: missing.map(comparison.describe),
      recommendations: missing.map((item) => ({
        skillId: item.skillId,
        reason: item.isRequired
          ? 'Required by at least one source job.'
          : 'Preferred in source job requirements.',
      })),
      dataCoverage: {
        ...source,
        studentSkillsDeclared: skills.length > 0,
        requirementsAvailable: requirements.length > 0,
        requiredProficiencyAvailable: false,
      },
      algorithmVersion: 'skill-gap-v1',
      calculatedAt: new Date().toISOString(),
    };
  }
}
