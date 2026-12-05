import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AddSkillDto,
  InterestsDto,
  SkillLevelDto,
  SkillQueryDto,
} from './student-skills.dto.js';

@Injectable()
export class StudentSkillsService {
  constructor(private readonly db: PrismaService) {}
  async catalog(query: SkillQueryDto) {
    const where = {
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' as const } }
        : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
    };
    const [items, total] = await this.db.$transaction([
      this.db.skill.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.db.skill.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }
  categories() {
    return this.db.careerCategory.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        parentId: true,
        description: true,
      },
    });
  }
  private async profile(userId: string) {
    const profile = await this.db.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Student profile unavailable.');
    return profile.id;
  }
  async skills(userId: string) {
    return this.db.studentSkill.findMany({
      where: { studentProfileId: await this.profile(userId) },
      include: { skill: true },
      orderBy: { createdAt: 'asc' },
    });
  }
  async add(userId: string, dto: AddSkillDto) {
    const studentProfileId = await this.profile(userId);
    if (!(await this.db.skill.findUnique({ where: { id: dto.skillId } })))
      throw new NotFoundException('Skill unavailable.');
    try {
      return await this.db.studentSkill.create({
        data: {
          studentProfileId,
          skillId: dto.skillId,
          proficiency: dto.proficiency,
        },
        include: { skill: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      )
        throw new ConflictException('Skill already added.');
      throw error;
    }
  }
  async update(userId: string, skillId: string, dto: SkillLevelDto) {
    const studentProfileId = await this.profile(userId);
    const updated = await this.db.studentSkill.updateMany({
      where: { studentProfileId, skillId },
      data: { proficiency: dto.proficiency },
    });
    if (!updated.count)
      throw new NotFoundException('Student skill unavailable.');
    return this.db.studentSkill.findUniqueOrThrow({
      where: { studentProfileId_skillId: { studentProfileId, skillId } },
      include: { skill: true },
    });
  }
  async remove(userId: string, skillId: string) {
    const deleted = await this.db.studentSkill.deleteMany({
      where: { studentProfileId: await this.profile(userId), skillId },
    });
    if (!deleted.count)
      throw new NotFoundException('Student skill unavailable.');
  }
  async interests(userId: string) {
    return this.db.studentCareerInterest.findMany({
      where: { studentProfileId: await this.profile(userId) },
      include: { category: true },
      orderBy: { createdAt: 'asc' },
    });
  }
  async replaceInterests(userId: string, dto: InterestsDto) {
    const studentProfileId = await this.profile(userId);
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "student_profiles" WHERE "id" = ${studentProfileId}::uuid FOR UPDATE`;
      const found = await tx.careerCategory.count({
        where: { id: { in: dto.categoryIds } },
      });
      if (found !== dto.categoryIds.length)
        throw new BadRequestException('Unknown career category.');
      await tx.studentCareerInterest.deleteMany({
        where: { studentProfileId },
      });
      await tx.studentCareerInterest.createMany({
        data: dto.categoryIds.map((categoryId) => ({
          studentProfileId,
          categoryId,
        })),
      });
      return tx.studentCareerInterest.findMany({
        where: { studentProfileId },
        include: { category: true },
        orderBy: { createdAt: 'asc' },
      });
    });
  }
}
