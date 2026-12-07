import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateCareerGoalDto,
  SaveAnswersDto,
  UpdateCareerGoalDto,
} from './career.dto.js';

type SnapshotOption = {
  id: string;
  label: string;
  position: number;
  score: number;
  dimensions: Record<string, number>;
};
type SnapshotQuestion = {
  id: string;
  prompt: string;
  position: number;
  options: SnapshotOption[];
};
type Snapshot = {
  assessmentId: string;
  title: string;
  version: string;
  questions: SnapshotQuestion[];
  categories: { id: string; name: string }[];
};
const ALGORITHM = 'category-normalized-v1';

function publicSnapshot(s: Snapshot) {
  return {
    assessmentId: s.assessmentId,
    title: s.title,
    version: s.version,
    questions: s.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      position: q.position,
      options: q.options.map((o) => ({
        id: o.id,
        label: o.label,
        position: o.position,
      })),
    })),
  };
}
function readSnapshot(value: Prisma.JsonValue | null): Snapshot {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    !Array.isArray((value as { questions?: unknown }).questions) ||
    !Array.isArray((value as { categories?: unknown }).categories)
  )
    throw new ConflictException(
      'This historical attempt has no usable question snapshot.',
    );
  return value as unknown as Snapshot;
}
function normalized(score: number, low: number, high: number): number | null {
  return high > low
    ? Math.round(((score - low) / (high - low)) * 10000) / 100
    : null;
}
function calculate(snapshot: Snapshot, answers: Map<string, string>) {
  let total = 0,
    minimum = 0,
    maximum = 0;
  const totals = new Map(
    snapshot.categories.map((c) => [
      c.id,
      { ...c, score: 0, min: 0, max: 0, questionCount: 0 },
    ]),
  );
  for (const question of snapshot.questions) {
    const chosen = question.options.find(
      (o) => o.id === answers.get(question.id),
    );
    if (!chosen)
      throw new BadRequestException('Every question must have a valid answer.');
    const points = question.options.map((o) => o.score);
    total += chosen.score;
    minimum += Math.min(...points);
    maximum += Math.max(...points);
    for (const category of totals.values()) {
      if (!question.options.some((o) => category.id in o.dimensions)) continue;
      const values = question.options.map(
        (o) => o.dimensions[category.id] ?? 0,
      );
      category.score += chosen.dimensions[category.id] ?? 0;
      category.min += Math.min(...values);
      category.max += Math.max(...values);
      category.questionCount++;
    }
  }
  const groups = [...totals.values()]
    .map((c) => ({
      categoryId: c.id,
      name: c.name,
      score: normalized(c.score, c.min, c.max),
      questionCount: c.questionCount,
    }))
    .filter((c) => c.score !== null)
    .sort(
      (a, b) =>
        b.score! - a.score! ||
        a.name.localeCompare(b.name) ||
        a.categoryId.localeCompare(b.categoryId),
    );
  const top = groups[0]?.score;
  return {
    algorithmVersion: ALGORITHM,
    assessmentVersion: snapshot.version,
    overallScore: normalized(total, minimum, maximum),
    answeredCount: answers.size,
    questionCount: snapshot.questions.length,
    groups,
    suggestedCategoryIds:
      top && top > 0
        ? groups.filter((g) => g.score === top).map((g) => g.categoryId)
        : [],
    explanation:
      'Scores summarize the selected answers and configured categories; they are exploratory, not a validated psychological assessment or AI prediction.',
  };
}

@Injectable()
export class CareerService {
  constructor(private readonly db: PrismaService) {}
  private async profile(userId: string) {
    const row = await this.db.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!row) throw new NotFoundException('Student profile unavailable.');
    return row.id;
  }
  catalog() {
    return this.db.assessment.findMany({
      where: { isPublished: true },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        version: true,
        _count: { select: { questions: true } },
      },
      orderBy: { title: 'asc' },
    });
  }
  async catalogDetail(id: string) {
    const assessment = await this.db.assessment.findFirst({
      where: { id, isPublished: true },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        version: true,
        questions: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            position: true,
            prompt: true,
            options: {
              orderBy: { position: 'asc' },
              select: { id: true, position: true, label: true },
            },
          },
        },
      },
    });
    if (!assessment) throw new NotFoundException('Assessment unavailable.');
    return assessment;
  }
  async start(userId: string, id: string) {
    const studentProfileId = await this.profile(userId);
    return this.db.$transaction(
      async (tx) => {
        const assessment = await tx.assessment.findFirst({
          where: { id, isPublished: true },
          include: {
            questions: {
              orderBy: { position: 'asc' },
              include: { options: { orderBy: { position: 'asc' } } },
            },
          },
        });
        if (!assessment) throw new NotFoundException('Assessment unavailable.');
        if (
          !assessment.questions.length ||
          assessment.questions.length > 100 ||
          assessment.questions.some(
            (q) => q.options.length < 2 || q.options.length > 20,
          )
        )
          throw new ConflictException(
            'Assessment questions are not configured.',
          );
        const dimensionIds = new Set<string>();
        const questions: SnapshotQuestion[] = assessment.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          position: q.position,
          options: q.options.map((o) => {
            const dimensions: Record<string, number> = {};
            if (o.dimensionScores !== null) {
              if (
                typeof o.dimensionScores !== 'object' ||
                Array.isArray(o.dimensionScores)
              )
                throw new ConflictException(
                  'Invalid assessment scoring configuration.',
                );
              for (const [key, value] of Object.entries(o.dimensionScores)) {
                if (
                  typeof value !== 'number' ||
                  !Number.isFinite(value) ||
                  value < 0 ||
                  value > 100 ||
                  !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                    key,
                  )
                )
                  throw new ConflictException(
                    'Invalid assessment scoring configuration.',
                  );
                dimensions[key] = value;
                dimensionIds.add(key);
              }
            }
            return {
              id: o.id,
              label: o.label,
              position: o.position,
              score: o.score,
              dimensions,
            };
          }),
        }));
        const categories = await tx.careerCategory.findMany({
          where: { id: { in: [...dimensionIds] } },
          select: { id: true, name: true },
        });
        if (categories.length !== dimensionIds.size)
          throw new ConflictException(
            'Assessment references an unavailable category.',
          );
        const snapshot: Snapshot = {
          assessmentId: id,
          title: assessment.title,
          version: assessment.version,
          questions,
          categories,
        };
        const attempt = await tx.assessmentAttempt.create({
          data: {
            studentProfileId,
            assessmentId: id,
            assessmentVersion: assessment.version,
            algorithmVersion: ALGORITHM,
            questionSnapshot: snapshot as unknown as Prisma.InputJsonValue,
          },
          select: { id: true, status: true, startedAt: true },
        });
        return {
          ...attempt,
          assessment: publicSnapshot(snapshot),
          answers: [],
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async history(userId: string) {
    return this.db.assessmentAttempt.findMany({
      where: { studentProfileId: await this.profile(userId) },
      select: {
        id: true,
        assessmentId: true,
        status: true,
        score: true,
        startedAt: true,
        completedAt: true,
        assessmentVersion: true,
        algorithmVersion: true,
      },
      orderBy: [{ startedAt: 'desc' }, { id: 'asc' }],
      take: 100,
    });
  }
  async attempt(userId: string, id: string) {
    const row = await this.db.assessmentAttempt.findFirst({
      where: { id, studentProfileId: await this.profile(userId) },
      include: {
        responses: { select: { questionId: true, selectedOptionId: true } },
      },
    });
    if (!row) throw new NotFoundException('Assessment attempt unavailable.');
    return {
      id: row.id,
      status: row.status,
      startedAt: row.startedAt,
      completedAt: row.completedAt,
      assessment: publicSnapshot(readSnapshot(row.questionSnapshot)),
      answers: row.responses,
    };
  }
  async answers(userId: string, id: string, dto: SaveAnswersDto) {
    const studentProfileId = await this.profile(userId);
    if (
      new Set(dto.answers.map((a) => a.questionId)).size !== dto.answers.length
    )
      throw new BadRequestException('Duplicate question.');
    return this.db.$transaction(async (tx) => {
      const lock = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "assessment_attempts" WHERE "id" = ${id}::uuid AND "studentProfileId" = ${studentProfileId}::uuid FOR UPDATE`;
      if (!lock.length)
        throw new NotFoundException('Assessment attempt unavailable.');
      const attempt = await tx.assessmentAttempt.findUniqueOrThrow({
        where: { id },
      });
      if (attempt.status !== 'IN_PROGRESS')
        throw new ConflictException('Assessment is already completed.');
      const snapshot = readSnapshot(attempt.questionSnapshot);
      for (const answer of dto.answers) {
        const q = snapshot.questions.find((x) => x.id === answer.questionId);
        if (!q?.options.some((o) => o.id === answer.optionId))
          throw new BadRequestException(
            'Answer does not belong to this assessment version.',
          );
      }
      for (const answer of dto.answers)
        await tx.assessmentResponse.upsert({
          where: {
            attemptId_questionId: {
              attemptId: id,
              questionId: answer.questionId,
            },
          },
          create: {
            attemptId: id,
            questionId: answer.questionId,
            selectedOptionId: answer.optionId,
          },
          update: { selectedOptionId: answer.optionId, answeredAt: new Date() },
        });
      return { saved: dto.answers.length };
    });
  }
  async submit(userId: string, id: string) {
    const studentProfileId = await this.profile(userId);
    return this.db.$transaction(async (tx) => {
      const lock = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "assessment_attempts" WHERE "id" = ${id}::uuid AND "studentProfileId" = ${studentProfileId}::uuid FOR UPDATE`;
      if (!lock.length)
        throw new NotFoundException('Assessment attempt unavailable.');
      const row = await tx.assessmentAttempt.findUniqueOrThrow({
        where: { id },
        include: { responses: true },
      });
      if (row.status !== 'IN_PROGRESS')
        throw new ConflictException('Assessment is already completed.');
      const snapshot = readSnapshot(row.questionSnapshot);
      if (row.responses.length !== snapshot.questions.length)
        throw new BadRequestException('Every question must be answered.');
      const result = calculate(
        snapshot,
        new Map(
          row.responses.map((r) => [r.questionId, r.selectedOptionId ?? '']),
        ),
      );
      await tx.assessmentAttempt.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          score: result.overallScore,
          algorithmVersion: ALGORITHM,
          result: result as unknown as Prisma.InputJsonValue,
        },
      });
      return result;
    });
  }
  async result(userId: string, id: string) {
    const row = await this.db.assessmentAttempt.findFirst({
      where: { id, studentProfileId: await this.profile(userId) },
      select: { status: true, result: true },
    });
    if (!row) throw new NotFoundException('Assessment attempt unavailable.');
    if (row.status !== 'COMPLETED' || !row.result)
      throw new ConflictException('Assessment result unavailable.');
    return row.result;
  }
  async goals(userId: string) {
    return this.db.careerGoal.findMany({
      where: { studentProfileId: await this.profile(userId) },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
  private async validateCategory(categoryId: string | null | undefined) {
    if (
      categoryId &&
      !(await this.db.careerCategory.findUnique({
        where: { id: categoryId },
        select: { id: true },
      }))
    )
      throw new BadRequestException('Career category unavailable.');
  }
  async createGoal(userId: string, dto: CreateCareerGoalDto) {
    await this.validateCategory(dto.categoryId);
    if (!dto.title.trim()) throw new BadRequestException('Title is required.');
    return this.db.careerGoal.create({
      data: {
        studentProfileId: await this.profile(userId),
        title: dto.title.trim(),
        description: dto.description,
        categoryId: dto.categoryId,
        targetDate: dto.targetDate ? new Date(dto.targetDate) : null,
      },
    });
  }
  async updateGoal(userId: string, id: string, dto: UpdateCareerGoalDto) {
    const studentProfileId = await this.profile(userId);
    await this.validateCategory(dto.categoryId);
    if (
      dto.title !== undefined &&
      (typeof dto.title !== 'string' || !dto.title.trim())
    )
      throw new BadRequestException('Title is required.');
    if (dto.status === null)
      throw new BadRequestException('Status is required.');
    const changed = await this.db.careerGoal.updateMany({
      where: { id, studentProfileId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
        ...(dto.targetDate !== undefined
          ? { targetDate: dto.targetDate ? new Date(dto.targetDate) : null }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
    if (!changed.count) throw new NotFoundException('Career goal unavailable.');
    return this.db.careerGoal.findUniqueOrThrow({ where: { id } });
  }
}
