import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('weighted job matching (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let student: string;
  let other: string;
  let employer: string;
  let studentProfileId: string;
  let otherProfileId: string;
  let employerProfileId: string;
  let jobId: string;
  let missingJobId: string;
  let blankJobId: string;
  let draftJobId: string;
  let firstSkill: string;
  let secondSkill: string;
  let categoryId: string;
  let assessmentId: string;
  let companyId: string;
  const users: string[] = [];
  const jobs: string[] = [];
  const skillIds: string[] = [];
  const categories: string[] = [];
  const password = 'Test-only-Password-123!';
  const api = '/api/v1/students/me/job-matches';
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      url.hostname !== '127.0.0.1' ||
      url.port !== '5433' ||
      url.pathname !== '/careermatch_flutter_test'
    )
      throw new Error('Unsafe E2E database');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
    db = app.get(PrismaService);
    const login = async (role: 'STUDENT' | 'EMPLOYER') => {
      const email = `matching-${randomUUID()}@example.invalid`;
      const user = await db.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          ...(role === 'STUDENT'
            ? { studentProfile: { create: {} } }
            : { employerProfile: { create: {} } }),
        },
        include: { studentProfile: true, employerProfile: true },
      });
      users.push(user.id);
      const token = (
        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password })
          .expect(200)
      ).body.accessToken as string;
      return { user, token };
    };
    const s = await login('STUDENT');
    const o = await login('STUDENT');
    const e = await login('EMPLOYER');
    student = s.token;
    other = o.token;
    employer = e.token;
    studentProfileId = s.user.studentProfile!.id;
    otherProfileId = o.user.studentProfile!.id;
    employerProfileId = e.user.employerProfile!.id;
    const category = await db.careerCategory.create({
      data: { name: 'Matching category', slug: `matching-${randomUUID()}` },
    });
    categoryId = category.id;
    categories.push(category.id);
    const category2 = await db.careerCategory.create({
      data: { name: 'Other category', slug: `matching-${randomUUID()}` },
    });
    categories.push(category2.id);
    for (const n of ['one', 'two'])
      skillIds.push(
        (
          await db.skill.create({
            data: { name: `matching-${n}-${randomUUID()}` },
          })
        ).id,
      );
    [firstSkill, secondSkill] = skillIds;
    await db.studentSkill.create({
      data: { studentProfileId, skillId: firstSkill, proficiency: 'BEGINNER' },
    });
    await db.studentCareerInterest.create({
      data: { studentProfileId, categoryId },
    });
    const company = await db.company.create({
      data: {
        slug: `matching-${randomUUID()}`,
        displayName: 'Matching Company',
        verificationStatus: 'VERIFIED',
      },
    });
    companyId = company.id;
    const base = {
      companyId,
      createdByEmployerId: e.user.employerProfile!.id,
      description: 'Matching job',
      employmentType: 'INTERNSHIP' as const,
      publishedAt: new Date(Date.now() - 1000),
    };
    const createJob = async (data: {
      title: string;
      status: 'PUBLISHED' | 'DRAFT';
      categoryId?: string;
    }) => {
      const row = await db.job.create({ data: { ...base, ...data } });
      jobs.push(row.id);
      return row.id;
    };
    jobId = await createJob({
      title: 'Weighted job',
      status: 'PUBLISHED',
      categoryId,
    });
    missingJobId = await createJob({
      title: 'Required missing',
      status: 'PUBLISHED',
      categoryId,
    });
    blankJobId = await createJob({
      title: 'No structured data',
      status: 'PUBLISHED',
    });
    draftJobId = await createJob({
      title: 'Hidden draft',
      status: 'DRAFT',
      categoryId,
    });
    await db.jobSkill.createMany({
      data: [
        { jobId, skillId: firstSkill, isRequired: true },
        { jobId, skillId: secondSkill, isRequired: false },
        { jobId: missingJobId, skillId: secondSkill, isRequired: true },
      ],
    });
    const assessment = await db.assessment.create({
      data: {
        title: 'Matching assessment',
        slug: `matching-${randomUUID()}`,
        isPublished: true,
        version: 'test-v1',
      },
    });
    assessmentId = assessment.id;
    const q = await db.assessmentQuestion.create({
      data: { assessmentId, position: 1, prompt: 'Choose interest' },
    });
    const option = await db.assessmentOption.create({
      data: {
        questionId: q.id,
        position: 1,
        label: 'Match',
        dimensionScores: { [categoryId]: 1 },
      },
    });
    await db.assessmentOption.create({
      data: {
        questionId: q.id,
        position: 2,
        label: 'Other',
        dimensionScores: { [category2.id]: 1 },
      },
    });
    const attempt = await request(app.getHttpServer())
      .post('/api/v1/students/me/career-assessments')
      .auth(student, { type: 'bearer' })
      .send({ assessmentId })
      .expect(201);
    await request(app.getHttpServer())
      .put(`/api/v1/students/me/career-assessments/${attempt.body.id}/answers`)
      .auth(student, { type: 'bearer' })
      .send({ answers: [{ questionId: q.id, optionId: option.id }] })
      .expect(200);
    await request(app.getHttpServer())
      .post(`/api/v1/students/me/career-assessments/${attempt.body.id}/submit`)
      .auth(student, { type: 'bearer' })
      .expect(201);
  });
  afterAll(async () => {
    if (db) {
      await db.job.deleteMany({ where: { id: { in: jobs } } });
      await db.user.deleteMany({ where: { id: { in: users } } });
      if (assessmentId)
        await db.assessment.delete({ where: { id: assessmentId } });
      if (companyId) await db.company.delete({ where: { id: companyId } });
      await db.skill.deleteMany({ where: { id: { in: skillIds } } });
      await db.careerCategory.deleteMany({ where: { id: { in: categories } } });
    }
    if (app) await app.close();
  });
  it('compares skill gaps with matching and enforces access to jobs and goals', async () => {
    const gapApi = '/api/v1/students/me/skill-gap';
    await request(app.getHttpServer()).get(`${gapApi}/summary`).expect(401);
    await request(app.getHttpServer())
      .get(`${gapApi}/summary`)
      .auth(employer, { type: 'bearer' })
      .expect(403);
    const match = await request(app.getHttpServer())
      .get(`${api}/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    const gap = await request(app.getHttpServer())
      .get(`${gapApi}/jobs/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(gap.body).toMatchObject({
      targetId: jobId,
      totalRequiredSkills: 2,
      skillCoverage: 50,
      weightedSkillScore: match.body.skillScore,
      insufficientSkills: null,
    });
    expect(
      gap.body.matchedSkills.map((item: { id: string }) => item.id),
    ).toEqual(match.body.matchedSkills.map((item: { id: string }) => item.id));
    expect(
      gap.body.missingSkills.map((item: { id: string }) => item.id),
    ).toEqual(match.body.missingSkills.map((item: { id: string }) => item.id));
    const noSkills = await request(app.getHttpServer())
      .get(`${gapApi}/jobs/${jobId}`)
      .auth(other, { type: 'bearer' })
      .expect(200);
    expect(noSkills.body).toMatchObject({
      skillCoverage: null,
      missingSkills: [],
      dataCoverage: { studentSkillsDeclared: false },
    });
    const noRequirements = await request(app.getHttpServer())
      .get(`${gapApi}/jobs/${blankJobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(noRequirements.body).toMatchObject({
      skillCoverage: null,
      totalRequiredSkills: 0,
    });
    await db.studentSkill.create({
      data: { studentProfileId, skillId: secondSkill, proficiency: 'ADVANCED' },
    });
    const fullGap = await request(app.getHttpServer())
      .get(`${gapApi}/jobs/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(fullGap.body).toMatchObject({
      skillCoverage: 100,
      weightedSkillScore: 100,
      missingSkills: [],
    });
    await db.studentSkill.delete({
      where: {
        studentProfileId_skillId: { studentProfileId, skillId: secondSkill },
      },
    });
    await request(app.getHttpServer())
      .get(`${gapApi}/jobs/${draftJobId}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .get(`${gapApi}/jobs/${randomUUID()}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
    await db.job.update({
      where: { id: draftJobId },
      data: { status: 'PUBLISHED', expiresAt: new Date(Date.now() - 1000) },
    });
    await request(app.getHttpServer())
      .get(`${gapApi}/jobs/${draftJobId}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
    await db.job.update({
      where: { id: draftJobId },
      data: { status: 'DRAFT', expiresAt: null },
    });
    const goal = await db.careerGoal.create({
      data: { studentProfileId, categoryId, title: 'Gap goal' },
    });
    const result = await request(app.getHttpServer())
      .get(`${gapApi}/career-goals/${goal.id}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(result.body.dataCoverage).toMatchObject({
      source: 'published_jobs_in_category_not_official_standard',
      jobCount: 2,
      truncated: false,
    });
    expect(result.body.skillCoverage).toBe(50);
    expect(result.body.prioritySkills[0]).toMatchObject({
      id: secondSkill,
      required: true,
    });
    const uncategorized = await db.careerGoal.create({
      data: { studentProfileId, title: 'Goal without category' },
    });
    const noCategory = await request(app.getHttpServer())
      .get(`${gapApi}/career-goals/${uncategorized.id}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(noCategory.body).toMatchObject({
      totalRequiredSkills: 0,
      skillCoverage: null,
      dataCoverage: { jobCount: 0, requirementsAvailable: false },
    });
    await request(app.getHttpServer())
      .get(`${gapApi}/career-goals/${goal.id}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .get(`${gapApi}/career-goals/${randomUUID()}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
    const summary = await request(app.getHttpServer())
      .get(`${gapApi}/summary`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(
      summary.body.data.map((item: { targetId: string }) => item.targetId),
    ).toContain(goal.id);
  });
  it('creates and regenerates an owned roadmap while preserving progress', async () => {
    const route = '/api/v1/students/me/roadmaps';
    const goal = await db.careerGoal.create({
      data: { studentProfileId, categoryId, title: 'Roadmap goal' },
    });
    await request(app.getHttpServer()).get(route).expect(401);
    await request(app.getHttpServer())
      .post(route)
      .auth(employer, { type: 'bearer' })
      .send({ careerGoalId: goal.id })
      .expect(403);
    await request(app.getHttpServer())
      .post(route)
      .auth(other, { type: 'bearer' })
      .send({ careerGoalId: goal.id })
      .expect(404);
    const created = await request(app.getHttpServer())
      .post(route)
      .auth(student, { type: 'bearer' })
      .send({ careerGoalId: goal.id })
      .expect(201);
    const id = created.body.id as string;
    expect(created.body.milestones).toHaveLength(1);
    const jobRoadmap = await request(app.getHttpServer())
      .post(route)
      .auth(student, { type: 'bearer' })
      .send({ targetJobId: jobId })
      .expect(201);
    expect(jobRoadmap.body.targetJobId).toBe(jobId);
    await request(app.getHttpServer())
      .post(route)
      .auth(student, { type: 'bearer' })
      .send({ targetJobId: draftJobId })
      .expect(404);
    await request(app.getHttpServer())
      .post(route)
      .auth(student, { type: 'bearer' })
      .send({ targetJobId: jobId, careerGoalId: goal.id })
      .expect(400);
    const resource = await db.learningResource.create({
      data: {
        title: 'Documentation fixture',
        url: 'https://example.org/docs',
        skills: { create: [{ skillId: secondSkill }] },
      },
    });
    const resources = await request(app.getHttpServer())
      .get('/api/v1/career/learning-resources')
      .query({ skillId: secondSkill })
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(
      resources.body.data.map((item: { id: string }) => item.id),
    ).toContain(resource.id);
    const detailsWithResource = await request(app.getHttpServer())
      .get(`${route}/${jobRoadmap.body.id}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(
      detailsWithResource.body.milestones[0].tasks[0].learningResources.map(
        (item: { id: string }) => item.id,
      ),
    ).toContain(resource.id);
    await db.learningResource.delete({ where: { id: resource.id } });
    const task = created.body.milestones[0].tasks[0].id as string;
    const duplicate = await request(app.getHttpServer())
      .post(route)
      .auth(student, { type: 'bearer' })
      .send({ careerGoalId: goal.id })
      .expect(201);
    expect(duplicate.body.id).toBe(id);
    const concurrentGoal = await db.careerGoal.create({
      data: { studentProfileId, categoryId, title: 'Concurrent goal' },
    });
    const concurrent = await Promise.all([
      request(app.getHttpServer())
        .post(route)
        .auth(student, { type: 'bearer' })
        .send({ careerGoalId: concurrentGoal.id }),
      request(app.getHttpServer())
        .post(route)
        .auth(student, { type: 'bearer' })
        .send({ careerGoalId: concurrentGoal.id }),
    ]);
    expect(concurrent.map((response) => response.status)).toEqual([201, 201]);
    expect(concurrent[0].body.id).toBe(concurrent[1].body.id);
    expect(
      await db.skillRoadmap.count({
        where: { careerGoalId: concurrentGoal.id },
      }),
    ).toBe(1);
    await request(app.getHttpServer())
      .get(`${route}/${id}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`${route}/${id}/tasks/${randomUUID()}`)
      .auth(student, { type: 'bearer' })
      .send({ completed: true })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`${route}/${id}/tasks/${task}`)
      .auth(student, { type: 'bearer' })
      .send({ completed: true })
      .expect(200);
    const sameCompletion = await Promise.all([
      request(app.getHttpServer())
        .patch(`${route}/${id}/tasks/${task}`)
        .auth(student, { type: 'bearer' })
        .send({ completed: true }),
      request(app.getHttpServer())
        .patch(`${route}/${id}/tasks/${task}`)
        .auth(student, { type: 'bearer' })
        .send({ completed: true }),
    ]);
    expect(sameCompletion.map((response) => response.status)).toEqual([
      200, 200,
    ]);
    expect(sameCompletion[0].body.milestones[0].tasks[0].completedAt).toBe(
      sameCompletion[1].body.milestones[0].tasks[0].completedAt,
    );
    const progress = await request(app.getHttpServer())
      .get(`${route}/${id}/progress`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(progress.body).toMatchObject({
      completedTasks: 1,
      totalTasks: 1,
      percentage: 100,
    });
    const regenerated = await request(app.getHttpServer())
      .post(`${route}/${id}/regenerate`)
      .auth(student, { type: 'bearer' })
      .expect(201);
    expect(regenerated.body.milestones[0].tasks[0]).toMatchObject({
      id: task,
      status: 'COMPLETED',
    });
    const newSkill = await db.skill.create({
      data: { name: `roadmap-new-${randomUUID()}` },
    });
    skillIds.push(newSkill.id);
    await db.jobSkill.create({
      data: { jobId, skillId: newSkill.id, isRequired: true },
    });
    const expanded = await request(app.getHttpServer())
      .post(`${route}/${id}/regenerate`)
      .auth(student, { type: 'bearer' })
      .expect(201);
    expect(expanded.body.milestones).toHaveLength(2);
    expect(expanded.body.milestones[0].tasks[0]).toMatchObject({
      id: task,
      status: 'COMPLETED',
    });
    const expandedProgress = await request(app.getHttpServer())
      .get(`${route}/${id}/progress`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(expandedProgress.body).toMatchObject({
      completedTasks: 1,
      totalTasks: 2,
      percentage: 50,
    });
    await db.jobSkill.delete({
      where: { jobId_skillId: { jobId, skillId: newSkill.id } },
    });
    await request(app.getHttpServer())
      .patch(`${route}/${id}/tasks/${task}`)
      .auth(student, { type: 'bearer' })
      .send({ completed: false })
      .expect(200);
    const reopened = await request(app.getHttpServer())
      .get(`${route}/${id}/progress`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(reopened.body).toMatchObject({
      completedTasks: 0,
      totalTasks: 2,
      percentage: 0,
    });
  });
  it('uses real skills, interests and assessment and marks unsupported factors', async () => {
    await request(app.getHttpServer()).get(api).expect(401);
    const response = await request(app.getHttpServer())
      .get(`${api}/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(response.body).toMatchObject({
      jobId,
      skillScore: 66.67,
      interestScore: 100,
      assessmentScore: 100,
      matchingScore: 80.39,
      qualificationScore: null,
      preferenceScore: null,
      insufficientSkills: null,
      dataCoverage: { availableWeight: 85, limited: true },
    });
    expect(
      response.body.matchedSkills.map((x: { id: string }) => x.id),
    ).toEqual([firstSkill]);
    expect(
      response.body.missingSkills.map((x: { id: string }) => x.id),
    ).toEqual([secondSkill]);
    const missing = await request(app.getHttpServer())
      .get(`${api}/${missingJobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(missing.body.matchingScore).toBeLessThanOrEqual(60);
    const noInputs = await request(app.getHttpServer())
      .get(`${api}/${jobId}`)
      .auth(other, { type: 'bearer' })
      .expect(200);
    expect(noInputs.body).toMatchObject({
      matchingScore: null,
      skillScore: null,
      interestScore: null,
      assessmentScore: null,
      dataCoverage: { availableWeight: 0 },
    });
    await db.studentCareerInterest.create({
      data: { studentProfileId: otherProfileId, categoryId: categories[1] },
    });
    const differentInterest = await request(app.getHttpServer())
      .get(`${api}/${jobId}`)
      .auth(other, { type: 'bearer' })
      .expect(200);
    expect(differentInterest.body).toMatchObject({
      interestScore: 0,
      skillScore: null,
      assessmentScore: null,
      dataCoverage: { availableWeight: 20 },
    });
    const blank = await request(app.getHttpServer())
      .get(`${api}/${blankJobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(blank.body.matchingScore).toBeNull();
    await request(app.getHttpServer())
      .get(`${api}/${draftJobId}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
  });
  it('uses current student and job skills rather than stale persisted scores', async () => {
    await db.studentSkill.create({
      data: { studentProfileId, skillId: secondSkill, proficiency: 'ADVANCED' },
    });
    const full = await request(app.getHttpServer())
      .get(`${api}/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(full.body.matchingScore).toBe(100);
    await db.studentSkill.delete({
      where: {
        studentProfileId_skillId: { studentProfileId, skillId: firstSkill },
      },
    });
    const changed = await request(app.getHttpServer())
      .get(`${api}/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(changed.body.matchingScore).toBeLessThanOrEqual(60);
    expect(
      changed.body.missingSkills.map((x: { id: string }) => x.id),
    ).toContain(firstSkill);
    await db.jobSkill.update({
      where: { jobId_skillId: { jobId, skillId: firstSkill } },
      data: { isRequired: false },
    });
    const updatedJob = await request(app.getHttpServer())
      .get(`${api}/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(updatedJob.body.missingSkills[0]).toMatchObject({
      id: firstSkill,
      required: false,
    });
    expect(updatedJob.body.matchingScore).toBeGreaterThan(60);
  });
  it('reports truncation when more than 200 visible jobs exist', async () => {
    const batch = Array.from({ length: 201 }, (_, i) => ({
      id: randomUUID(),
      companyId,
      createdByEmployerId: employerProfileId,
      title: `Truncation fixture ${i}`,
      description: 'Isolated test fixture',
      employmentType: 'INTERNSHIP' as const,
      status: 'PUBLISHED' as const,
      publishedAt: new Date(Date.now() - 1000),
    }));
    jobs.push(...batch.map((job) => job.id));
    await db.job.createMany({ data: batch });
    try {
      const result = await request(app.getHttpServer())
        .get(api)
        .auth(student, { type: 'bearer' })
        .expect(200);
      expect(result.body).toMatchObject({
        candidateLimit: 200,
        truncated: true,
        total: 200,
      });
      expect(result.body.totalEligible).toBeGreaterThanOrEqual(201);
    } finally {
      await db.job.deleteMany({
        where: { id: { in: batch.map((job) => job.id) } },
      });
    }
  });
  it('paginates live rankings and limits concurrent recalculation', async () => {
    const batch = Array.from({ length: 40 }, (_, i) => ({
      id: randomUUID(),
      companyId,
      createdByEmployerId: employerProfileId,
      title: `Performance job ${i}`,
      description: 'Performance fixture',
      employmentType: 'INTERNSHIP' as const,
      status: 'PUBLISHED' as const,
      publishedAt: new Date(Date.now() - 1000),
    }));
    jobs.push(...batch.map((job) => job.id));
    await db.job.createMany({ data: batch });
    const startedAt = Date.now();
    const a = await request(app.getHttpServer())
      .get(api)
      .query({ page: 1, limit: 1 })
      .auth(student, { type: 'bearer' })
      .expect(200);
    const b = await request(app.getHttpServer())
      .get(api)
      .query({ page: 2, limit: 1 })
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(a.body.data).toHaveLength(1);
    expect(Date.now() - startedAt).toBeLessThan(15000);
    expect(a.body.candidateLimit).toBe(200);
    const tieFirst = await request(app.getHttpServer())
      .get(api)
      .query({ page: 1, limit: 100 })
      .auth(other, { type: 'bearer' })
      .expect(200);
    const tieSecond = await request(app.getHttpServer())
      .get(api)
      .query({ page: 2, limit: 100 })
      .auth(other, { type: 'bearer' })
      .expect(200);
    const batchIds = new Set<string>(batch.map((job) => job.id));
    const tieIds = [...tieFirst.body.data, ...tieSecond.body.data]
      .filter((item: { jobId: string }) => batchIds.has(item.jobId))
      .map((item: { jobId: string }) => item.jobId) as string[];
    expect(tieIds).toHaveLength(40);
    expect(tieIds).toEqual(
      [...tieIds].sort((left, right) => left.localeCompare(right)),
    );
    expect(b.body.data).toHaveLength(1);
    if (
      a.body.data[0].matchingScore !== null &&
      b.body.data[0].matchingScore !== null
    )
      expect(a.body.data[0].matchingScore).toBeGreaterThanOrEqual(
        b.body.data[0].matchingScore,
      );
    const calls = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .post(`${api}/recalculate`)
          .auth(student, { type: 'bearer' }),
      ),
    );
    expect(calls.filter((x) => x.status === 201)).toHaveLength(1);
    expect([409, 429]).toContain(calls.find((x) => x.status !== 201)!.status);
    await request(app.getHttpServer())
      .post(`${api}/recalculate`)
      .auth(student, { type: 'bearer' })
      .expect(429);
    expect(
      await db.jobMatch.count({ where: { studentProfileId, jobId } }),
    ).toBe(1);
    await db.job.update({ where: { id: jobId }, data: { status: 'CLOSED' } });
    await request(app.getHttpServer())
      .get(`${api}/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
    await db.job.update({
      where: { id: blankJobId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await request(app.getHttpServer())
      .get(`${api}/${blankJobId}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
    await db.company.update({
      where: { id: companyId },
      data: { verificationStatus: 'REJECTED' },
    });
    await request(app.getHttpServer())
      .get(`${api}/${missingJobId}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
  });
});
