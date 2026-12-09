import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SkillGapService } from './skill-gap.service.js';
import { publicJobVisibility } from '../jobs/job-visibility.js';
import { CreateRoadmapDto, UpdateRoadmapDto } from './roadmap.dto.js';

type Tx = Prisma.TransactionClient;
const include = {
  milestones: {
    orderBy: { position: 'asc' as const },
    include: { tasks: { orderBy: { position: 'asc' as const } } },
  },
};

@Injectable()
export class RoadmapService {
  constructor(
    private readonly db: PrismaService,
    private readonly gaps: SkillGapService,
  ) {}

  private async owner(tx: Tx, userId: string) {
    const profile = await tx.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Student profile unavailable.');
    return profile.id;
  }
  private async lock(tx: Tx, id: string) {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`careermatch-roadmaps:${id}`}, 0))::text AS locked`;
  }
  private async owned(tx: Tx, profileId: string, id: string) {
    const roadmap = await tx.skillRoadmap.findFirst({
      where: { id, studentProfileId: profileId },
      include,
    });
    if (!roadmap) throw new NotFoundException('Roadmap unavailable.');
    return roadmap;
  }
  private stats(roadmap: Awaited<ReturnType<RoadmapService['owned']>>) {
    const milestones = roadmap.milestones.map((milestone) => {
      const completed = milestone.tasks.filter(
        (task) => task.status === 'COMPLETED',
      ).length;
      const total = milestone.tasks.length;
      return {
        id: milestone.id,
        completedTasks: completed,
        totalTasks: total,
        percentage: total
          ? Math.round((completed * 10000) / total) / 100
          : null,
      };
    });
    const total = milestones.reduce((sum, item) => sum + item.totalTasks, 0);
    const completed = milestones.reduce(
      (sum, item) => sum + item.completedTasks,
      0,
    );
    return {
      completedTasks: completed,
      totalTasks: total,
      percentage: total ? Math.round((completed * 10000) / total) / 100 : null,
      milestones,
    };
  }
  async learningResources(skillId?: string) {
    const data = await this.db.learningResource.findMany({
      where: skillId ? { skills: { some: { skillId } } } : undefined,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: 101,
    });
    return {
      data: data.slice(0, 100),
      limit: 100,
      truncated: data.length > 100,
      skillLinksAvailable: true,
    };
  }
  async list(userId: string) {
    const profile = await this.owner(this.db, userId);
    return this.db.skillRoadmap.findMany({
      where: { studentProfileId: profile },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: 100,
    });
  }
  async detail(userId: string, id: string) {
    const roadmap = await this.owned(
      this.db,
      await this.owner(this.db, userId),
      id,
    );
    const skillIds = roadmap.milestones.flatMap((milestone) =>
      milestone.tasks
        .map(
          (task) => task.description?.match(/^skill-id:([0-9a-f-]{36})$/i)?.[1],
        )
        .filter((skillId): skillId is string => !!skillId),
    );
    const mappings = skillIds.length
      ? await this.db.learningResourceSkill.findMany({
          where: { skillId: { in: skillIds } },
          include: { resource: true },
          orderBy: [{ skillId: 'asc' }, { resourceId: 'asc' }],
          take: 1000,
        })
      : [];
    return {
      ...roadmap,
      milestones: roadmap.milestones.map((milestone) => ({
        ...milestone,
        tasks: milestone.tasks.map((task) => {
          const skillId = task.description?.match(
            /^skill-id:([0-9a-f-]{36})$/i,
          )?.[1];
          return {
            ...task,
            learningResources: mappings
              .filter((mapping) => mapping.skillId === skillId)
              .map((mapping) => mapping.resource),
          };
        }),
      })),
      resourceMappingsTruncated: mappings.length === 1000,
    };
  }
  async progress(userId: string, id: string) {
    return this.stats(await this.detail(userId, id));
  }
  async create(userId: string, dto: CreateRoadmapDto) {
    const { careerGoalId: goalId, targetJobId: jobId } = dto;
    if (!!goalId === !!jobId)
      throw new BadRequestException(
        'Specify exactly one careerGoalId or targetJobId.',
      );
    const gap = goalId
      ? await this.gaps.goal(userId, goalId)
      : await this.gaps.job(userId, jobId!);
    if (
      !gap.dataCoverage.studentSkillsDeclared ||
      !gap.dataCoverage.requirementsAvailable
    )
      throw new BadRequestException(
        'Insufficient structured skill data to create a roadmap.',
      );
    return this.db.$transaction(async (tx) => {
      const profileId = await this.owner(tx, userId);
      await this.lock(tx, profileId);
      const goal = goalId
        ? await tx.careerGoal.findFirst({
            where: {
              id: goalId,
              studentProfileId: profileId,
              status: 'ACTIVE',
            },
          })
        : null;
      if (goalId && !goal)
        throw new NotFoundException('Active career goal unavailable.');
      const job = jobId
        ? await tx.job.findFirst({
            where: { AND: [{ id: jobId }, publicJobVisibility(new Date())] },
          })
        : null;
      if (jobId && !job) throw new NotFoundException('Job unavailable.');
      const existing = await tx.skillRoadmap.findFirst({
        where: {
          studentProfileId: profileId,
          ...(goalId ? { careerGoalId: goalId } : { targetJobId: jobId }),
          status: { not: 'ARCHIVED' },
        },
        orderBy: { createdAt: 'asc' },
        include,
      });
      if (existing) return existing;
      return tx.skillRoadmap.create({
        data: {
          studentProfileId: profileId,
          careerGoalId: goalId,
          targetJobId: jobId,
          title: goal?.title ?? job!.title,
          milestones: gap.prioritySkills.length
            ? {
                create: [
                  {
                    position: 1,
                    title: 'Phát triển kỹ năng ưu tiên',
                    description:
                      'Được tạo từ dữ liệu việc làm hiện có; không phải tiêu chuẩn nghề nghiệp chính thức.',
                    tasks: {
                      create: gap.prioritySkills.map((skill, index) => ({
                        position: index + 1,
                        title: `Học ${skill.name}`,
                        description: `skill-id:${skill.id}`,
                      })),
                    },
                  },
                ],
              }
            : undefined,
        },
        include,
      });
    });
  }
  async update(userId: string, id: string, dto: UpdateRoadmapDto) {
    return this.db.$transaction(async (tx) => {
      const profile = await this.owner(tx, userId);
      await this.lock(tx, profile);
      await this.owned(tx, profile, id);
      return tx.skillRoadmap.update({ where: { id }, data: dto, include });
    });
  }
  async regenerate(userId: string, id: string) {
    const current = await this.detail(userId, id);
    if (!current.careerGoalId && !current.targetJobId)
      throw new BadRequestException('Roadmap has no available target.');
    const gap = current.careerGoalId
      ? await this.gaps.goal(userId, current.careerGoalId)
      : await this.gaps.job(userId, current.targetJobId!);
    if (
      !gap.dataCoverage.studentSkillsDeclared ||
      !gap.dataCoverage.requirementsAvailable
    )
      throw new BadRequestException(
        'Insufficient structured skill data to regenerate a roadmap.',
      );
    return this.db.$transaction(async (tx) => {
      const profile = await this.owner(tx, userId);
      await this.lock(tx, profile);
      const roadmap = await this.owned(tx, profile, id);
      if (
        roadmap.careerGoalId !== current.careerGoalId ||
        roadmap.targetJobId !== current.targetJobId
      )
        throw new BadRequestException('Roadmap goal changed; retry.');
      const existing = new Set(
        roadmap.milestones.flatMap((m) => m.tasks.map((t) => t.description)),
      );
      const additions = gap.prioritySkills.filter(
        (s) => !existing.has(`skill-id:${s.id}`),
      );
      if (additions.length)
        await tx.roadmapMilestone.create({
          data: {
            roadmapId: id,
            position:
              Math.max(0, ...roadmap.milestones.map((m) => m.position)) + 1,
            title: 'Kỹ năng bổ sung',
            description: 'Bổ sung từ dữ liệu việc làm hiện có.',
            tasks: {
              create: additions.map((s, i) => ({
                position: i + 1,
                title: `Học ${s.name}`,
                description: `skill-id:${s.id}`,
              })),
            },
          },
        });
      return this.owned(tx, profile, id);
    });
  }
  async task(userId: string, id: string, taskId: string, completed: boolean) {
    return this.db.$transaction(async (tx) => {
      const profile = await this.owner(tx, userId);
      await this.lock(tx, profile);
      const roadmap = await this.owned(tx, profile, id);
      const milestone = roadmap.milestones.find((m) =>
        m.tasks.some((t) => t.id === taskId),
      );
      if (!milestone) throw new NotFoundException('Task unavailable.');
      const current = milestone.tasks.find((t) => t.id === taskId)!;
      if ((current.status === 'COMPLETED') === completed) return roadmap;
      await tx.roadmapTask.update({
        where: { id: taskId },
        data: {
          status: completed ? 'COMPLETED' : 'NOT_STARTED',
          completedAt: completed ? new Date() : null,
        },
      });
      const tasks = await tx.roadmapTask.findMany({
        where: { milestoneId: milestone.id },
        select: { status: true },
      });
      const count = tasks.filter((t) => t.status === 'COMPLETED').length;
      await tx.roadmapMilestone.update({
        where: { id: milestone.id },
        data: {
          status:
            count === tasks.length
              ? 'COMPLETED'
              : count
                ? 'IN_PROGRESS'
                : 'NOT_STARTED',
          completedAt: count === tasks.length ? new Date() : null,
        },
      });
      return this.owned(tx, profile, id);
    });
  }
}
