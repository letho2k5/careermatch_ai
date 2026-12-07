import {
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '../generated/prisma/client.js';
import { publicJobVisibility } from '../jobs/job-visibility.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MatchingQueryDto } from './matching.dto.js';

const VERSION = 'weighted-content-v1';
const LIMIT = 200;
const COOLDOWN_MS = 30000;
const WEIGHTS = {
  skill: 50,
  interest: 20,
  assessment: 15,
  qualification: 10,
  preference: 5,
} as const;
const jobSelect = {
  id: true,
  title: true,
  categoryId: true,
  location: true,
  workMode: true,
  employmentType: true,
  publishedAt: true,
  company: { select: { id: true, displayName: true, logoUrl: true } },
  requiredSkills: {
    orderBy: { skillId: 'asc' },
    select: {
      skillId: true,
      isRequired: true,
      importance: true,
      skill: { select: { name: true } },
    },
  },
} satisfies Prisma.JobSelect;
type Job = Prisma.JobGetPayload<{ select: typeof jobSelect }>;
type Inputs = {
  skills: { skillId: string; proficiency: string }[];
  interests: { categoryId: string }[];
  result: Prisma.JsonValue | null;
};
type Tx = Prisma.TransactionClient;
function round(value: number) {
  return Math.round(value * 100) / 100;
}
function assessmentScore(
  result: Prisma.JsonValue | null,
  categoryId: string | null,
): number | null {
  if (
    !categoryId ||
    !result ||
    typeof result !== 'object' ||
    Array.isArray(result)
  )
    return null;
  const groups = (result as { groups?: unknown }).groups;
  if (!Array.isArray(groups)) return null;
  const found: unknown = groups.find(
    (item: unknown) =>
      !!item &&
      typeof item === 'object' &&
      (item as { categoryId?: unknown }).categoryId === categoryId,
  );
  if (!found || typeof (found as { score?: unknown }).score !== 'number')
    return null;
  const score = (found as { score: number }).score;
  return Number.isFinite(score) && score >= 0 && score <= 100 ? score : null;
}
function calculate(job: Job, input: Inputs, now: Date) {
  const knownSkills = new Map(
    input.skills.map((skill) => [skill.skillId, skill]),
  );
  const hasSkills = input.skills.length > 0;
  const matched = job.requiredSkills.filter((skill) =>
    knownSkills.has(skill.skillId),
  );
  const missing = hasSkills
    ? job.requiredSkills.filter((skill) => !knownSkills.has(skill.skillId))
    : [];
  const skillWeight = (skill: Job['requiredSkills'][number]) =>
    Math.max(1, skill.importance) * (skill.isRequired ? 2 : 1);
  const denominator = job.requiredSkills.reduce(
    (sum, skill) => sum + skillWeight(skill),
    0,
  );
  const skillScore =
    hasSkills && denominator
      ? round(
          (matched.reduce((sum, skill) => sum + skillWeight(skill), 0) * 100) /
            denominator,
        )
      : null;
  const interestScore =
    job.categoryId && input.interests.length
      ? input.interests.some((i) => i.categoryId === job.categoryId)
        ? 100
        : 0
      : null;
  const assessed = assessmentScore(input.result, job.categoryId);
  const components = {
    skill: skillScore,
    interest: interestScore,
    assessment: assessed,
    qualification: null,
    preference: null,
  };
  const availableWeight = Object.entries(components).reduce(
    (sum, [key, score]) =>
      sum + (score !== null ? WEIGHTS[key as keyof typeof WEIGHTS] : 0),
    0,
  );
  const weighted = availableWeight
    ? Object.entries(components).reduce(
        (sum, [key, score]) =>
          sum +
          (score === null ? 0 : score * WEIGHTS[key as keyof typeof WEIGHTS]),
        0,
      ) / availableWeight
    : null;
  const missingRequired = missing.filter((skill) => skill.isRequired).length;
  const matchingScore =
    weighted === null
      ? null
      : round(missingRequired ? Math.min(weighted, 60) : weighted);
  const describe = (skill: Job['requiredSkills'][number]) => ({
    id: skill.skillId,
    name: skill.skill.name,
    required: skill.isRequired,
    importance: skill.importance,
    declaredProficiency: knownSkills.get(skill.skillId)?.proficiency ?? null,
  });
  const reasons: string[] = [];
  if (skillScore !== null)
    reasons.push(
      `${matched.length}/${job.requiredSkills.length} job skills appear in the student profile.`,
    );
  else if (!hasSkills && denominator)
    reasons.push('Skills are undeclared; missing skills cannot be determined.');
  else if (!denominator)
    reasons.push('The job has no structured skill requirements.');
  if (missingRequired)
    reasons.push(
      `${missingRequired} required skill(s) are not declared; the final score is capped at 60.`,
    );
  if (interestScore === 100)
    reasons.push('The job category matches a declared career interest.');
  else if (interestScore === 0)
    reasons.push(
      'The job category is not among the declared career interests.',
    );
  if (assessed !== null)
    reasons.push(
      `The recorded assessment gives this category ${assessed}/100.`,
    );
  reasons.push(
    'Required proficiency, structured qualifications and work preferences are unavailable; they were not scored.',
  );
  return {
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    location: job.location,
    workMode: job.workMode,
    employmentType: job.employmentType,
    matchingScore,
    skillScore,
    interestScore,
    assessmentScore: assessed,
    qualificationScore: null,
    preferenceScore: null,
    matchedSkills: matched.map(describe),
    missingSkills: missing.map(describe),
    insufficientSkills: null,
    matchingReasons: reasons,
    dataCoverage: {
      availableWeight,
      totalWeight: 100,
      missingFactors: Object.entries(components)
        .filter(([, value]) => value === null)
        .map(([key]) => key),
      limited: availableWeight < 100,
    },
    algorithmVersion: VERSION,
    calculatedAt: now.toISOString(),
  };
}
@Injectable()
export class MatchingService {
  constructor(private readonly db: PrismaService) {}
  private async profile(userId: string) {
    const profile = await this.db.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Student profile unavailable.');
    return profile.id;
  }
  private async inputs(tx: Tx, id: string): Promise<Inputs> {
    const profile = await tx.studentProfile.findUniqueOrThrow({
      where: { id },
      select: {
        skills: { select: { skillId: true, proficiency: true } },
        interests: { select: { categoryId: true } },
      },
    });
    const assessment = await tx.assessmentAttempt.findFirst({
      where: {
        studentProfileId: id,
        status: 'COMPLETED',
        result: { not: Prisma.DbNull },
      },
      orderBy: [{ completedAt: 'desc' }, { id: 'asc' }],
      select: { result: true },
    });
    return { ...profile, result: assessment?.result ?? null };
  }
  private async all(tx: Tx, id: string, now: Date) {
    const input = await this.inputs(tx, id);
    const where = publicJobVisibility(now);
    const jobs = await tx.job.findMany({
      where,
      select: jobSelect,
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      take: LIMIT,
    });
    const totalEligible = await tx.job.count({ where });
    const matches = jobs
      .map((job) => calculate(job, input, now))
      .sort((a, b) => {
        if (a.matchingScore === null && b.matchingScore !== null) return 1;
        if (a.matchingScore !== null && b.matchingScore === null) return -1;
        return (
          (b.matchingScore ?? 0) - (a.matchingScore ?? 0) ||
          a.jobId.localeCompare(b.jobId)
        );
      });
    return {
      matches,
      totalEligible,
      candidateLimit: LIMIT,
      considered: jobs.length,
      truncated: totalEligible > LIMIT,
    };
  }
  async list(userId: string, q: MatchingQueryDto) {
    const id = await this.profile(userId);
    return this.db.$transaction(
      async (tx) => {
        const result = await this.all(tx, id, new Date());
        return {
          data: result.matches.slice((q.page - 1) * q.limit, q.page * q.limit),
          page: q.page,
          limit: q.limit,
          total: result.considered,
          totalEligible: result.totalEligible,
          candidateLimit: result.candidateLimit,
          truncated: result.truncated,
        };
      },
      { isolationLevel: 'RepeatableRead', timeout: 15000 },
    );
  }
  async detail(userId: string, jobId: string) {
    const id = await this.profile(userId);
    return this.db.$transaction(
      async (tx) => {
        const now = new Date();
        const job = await tx.job.findFirst({
          where: { AND: [{ id: jobId }, publicJobVisibility(now)] },
          select: jobSelect,
        });
        if (!job) throw new NotFoundException('Job unavailable.');
        return calculate(job, await this.inputs(tx, id), now);
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  async recalculate(userId: string) {
    const id = await this.profile(userId);
    return this.db.$transaction(
      async (tx) => {
        const locks = await tx.$queryRaw<
          { acquired: boolean }[]
        >`SELECT pg_try_advisory_xact_lock(hashtextextended(${`careermatch-match:${id}`}, 0)) AS acquired`;
        if (!locks[0]?.acquired)
          throw new ConflictException('A recalculation is already running.');
        const profile = await tx.studentProfile.findUniqueOrThrow({
          where: { id },
          select: { matchesRecalculatedAt: true },
        });
        const now = new Date();
        if (
          profile.matchesRecalculatedAt &&
          now.getTime() - profile.matchesRecalculatedAt.getTime() < COOLDOWN_MS
        )
          throw new HttpException(
            'Please wait before recalculating again.',
            429,
          );
        const result = await this.all(tx, id, now);
        const stored = result.matches.filter(
          (match) => match.matchingScore !== null,
        );
        if (stored.length) {
          const values = stored.map(
            (match) =>
              Prisma.sql`(${randomUUID()}::uuid, ${id}::uuid, ${match.jobId}::uuid, ${match.matchingScore}::numeric, ${JSON.stringify(match)}::jsonb, ${VERSION}, ${now})`,
          );
          await tx.$executeRaw(
            Prisma.sql`INSERT INTO "job_matches" ("id", "studentProfileId", "jobId", "score", "factors", "modelVersion", "calculatedAt") VALUES ${Prisma.join(values)} ON CONFLICT ("studentProfileId", "jobId") DO UPDATE SET "score" = EXCLUDED."score", "factors" = EXCLUDED."factors", "modelVersion" = EXCLUDED."modelVersion", "calculatedAt" = EXCLUDED."calculatedAt"`,
          );
        }
        await tx.studentProfile.update({
          where: { id },
          data: { matchesRecalculatedAt: now },
        });
        return {
          calculatedAt: now.toISOString(),
          considered: result.considered,
          stored: stored.length,
          totalEligible: result.totalEligible,
          candidateLimit: LIMIT,
          truncated: result.truncated,
        };
      },
      { timeout: 30000 },
    );
  }
}
