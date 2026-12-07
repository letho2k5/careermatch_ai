import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('career assessment (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let student: string;
  let other: string;
  let assessmentId: string;
  let questionIds: string[];
  let optionIds: string[][];
  let categoryIds: string[];
  let attemptId: string;
  const users: string[] = [];
  const password = 'Test-only-Password-123!';
  const api = '/api/v1/students/me/career-assessments';
  beforeAll(async () => {
    const target = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      target.hostname !== '127.0.0.1' ||
      target.port !== '5433' ||
      target.pathname !== '/careermatch_flutter_test'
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
    const login = async () => {
      const email = `career-${randomUUID()}@example.invalid`;
      const user = await db.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role: 'STUDENT',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          studentProfile: { create: {} },
        },
      });
      users.push(user.id);
      return (
        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password })
          .expect(200)
      ).body.accessToken as string;
    };
    student = await login();
    other = await login();
    categoryIds = [];
    for (const name of ['Alpha', 'Beta'])
      categoryIds.push(
        (
          await db.careerCategory.create({
            data: { name, slug: `career-${randomUUID()}` },
          })
        ).id,
      );
    const assessment = await db.assessment.create({
      data: {
        slug: `career-${randomUUID()}`,
        title: 'Example',
        version: 'test-v1',
        isPublished: true,
      },
    });
    assessmentId = assessment.id;
    questionIds = [];
    optionIds = [];
    for (let i = 1; i <= 2; i++) {
      const q = await db.assessmentQuestion.create({
        data: { assessmentId, position: i, prompt: `Question ${i}` },
      });
      questionIds.push(q.id);
      const a = await db.assessmentOption.create({
        data: {
          questionId: q.id,
          position: 1,
          label: 'Alpha',
          score: 1,
          dimensionScores: { [categoryIds[0]]: 1 },
        },
      });
      const b = await db.assessmentOption.create({
        data: {
          questionId: q.id,
          position: 2,
          label: 'Beta',
          score: 0,
          dimensionScores: { [categoryIds[1]]: 1 },
        },
      });
      optionIds.push([a.id, b.id]);
    }
  });
  afterAll(async () => {
    if (db) {
      await db.careerGoal.deleteMany({
        where: { studentProfile: { userId: { in: users } } },
      });
      await db.user.deleteMany({ where: { id: { in: users } } });
      if (assessmentId)
        await db.assessment.delete({ where: { id: assessmentId } });
      if (categoryIds)
        await db.careerCategory.deleteMany({
          where: { id: { in: categoryIds } },
        });
    }
    if (app) await app.close();
  });
  it('starts, saves and resumes validated answers without exposing scoring configuration', async () => {
    const list = await request(app.getHttpServer())
      .get('/api/v1/career/assessments')
      .expect(200);
    expect(list.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: assessmentId })]),
    );
    const details = await request(app.getHttpServer())
      .get(`/api/v1/career/assessments/${assessmentId}`)
      .expect(200);
    expect(JSON.stringify(details.body)).not.toContain('dimensionScores');
    expect(JSON.stringify(details.body)).not.toContain('"score"');
    const started = await request(app.getHttpServer())
      .post(api)
      .auth(student, { type: 'bearer' })
      .send({ assessmentId })
      .expect(201);
    attemptId = started.body.id as string;
    expect(JSON.stringify(started.body)).not.toContain('dimensions');
    await request(app.getHttpServer())
      .post(`${api}/${attemptId}/submit`)
      .auth(student, { type: 'bearer' })
      .expect(400);
    await request(app.getHttpServer())
      .put(`${api}/${attemptId}/answers`)
      .auth(student, { type: 'bearer' })
      .send({
        answers: [{ questionId: questionIds[0], optionId: optionIds[1][0] }],
      })
      .expect(400);
    await request(app.getHttpServer())
      .put(`${api}/${attemptId}/answers`)
      .auth(student, { type: 'bearer' })
      .send({
        answers: [{ questionId: randomUUID(), optionId: optionIds[0][0] }],
      })
      .expect(400);
    await request(app.getHttpServer())
      .put(`${api}/${attemptId}/answers`)
      .auth(student, { type: 'bearer' })
      .send({
        answers: [
          { questionId: questionIds[0], optionId: optionIds[0][0] },
          { questionId: questionIds[1], optionId: randomUUID() },
        ],
      })
      .expect(400);
    const noPartialSave = await request(app.getHttpServer())
      .get(`${api}/${attemptId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(noPartialSave.body.answers).toEqual([]);
    await request(app.getHttpServer())
      .put(`${api}/${attemptId}/answers`)
      .auth(student, { type: 'bearer' })
      .send({
        answers: [{ questionId: questionIds[0], optionId: optionIds[0][0] }],
      })
      .expect(200);
    const resumed = await request(app.getHttpServer())
      .get(`${api}/${attemptId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(resumed.body.answers).toEqual([
      expect.objectContaining({
        questionId: questionIds[0],
        selectedOptionId: optionIds[0][0],
      }),
    ]);
    await request(app.getHttpServer())
      .get(`${api}/${attemptId}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
  });
  it('uses the captured version, normalizes ties and submits only once concurrently', async () => {
    await request(app.getHttpServer())
      .put(`${api}/${attemptId}/answers`)
      .auth(student, { type: 'bearer' })
      .send({
        answers: [{ questionId: questionIds[1], optionId: optionIds[1][1] }],
      })
      .expect(200);
    await db.assessmentOption.update({
      where: { id: optionIds[0][0] },
      data: { score: 0, dimensionScores: {} },
    });
    const responses = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .post(`${api}/${attemptId}/submit`)
          .auth(student, { type: 'bearer' }),
      ),
    );
    expect(responses.map((x) => x.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    const value = responses.find((x) => x.status === 201)!.body;
    expect(value).toMatchObject({
      assessmentVersion: 'test-v1',
      algorithmVersion: 'category-normalized-v1',
      overallScore: 50,
      questionCount: 2,
    });
    expect(value.groups).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ categoryId: categoryIds[0], score: 50 }),
        expect.objectContaining({ categoryId: categoryIds[1], score: 50 }),
      ]),
    );
    expect(value.suggestedCategoryIds).toHaveLength(2);
    await request(app.getHttpServer())
      .get(`${api}/${attemptId}/result`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    const persisted = await request(app.getHttpServer())
      .get(`${api}/${attemptId}/result`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(persisted.body).toEqual(value);
    await request(app.getHttpServer())
      .put(`${api}/${attemptId}/answers`)
      .auth(student, { type: 'bearer' })
      .send({
        answers: [{ questionId: questionIds[0], optionId: optionIds[0][1] }],
      })
      .expect(409);
    const history = await request(app.getHttpServer())
      .get(`${api}/history`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(history.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: attemptId, status: 'COMPLETED' }),
      ]),
    );
  });
  it('enforces goal ownership and category validation', async () => {
    const goals = '/api/v1/students/me/career-goals';
    await request(app.getHttpServer())
      .post(goals)
      .auth(student, { type: 'bearer' })
      .send({ title: 'Goal', categoryId: randomUUID() })
      .expect(400);
    const created = await request(app.getHttpServer())
      .post(goals)
      .auth(student, { type: 'bearer' })
      .send({ title: 'Career goal', categoryId: categoryIds[0] })
      .expect(201);
    await request(app.getHttpServer())
      .patch(`${goals}/${created.body.id}`)
      .auth(other, { type: 'bearer' })
      .send({ title: 'Other' })
      .expect(404);
    const updated = await request(app.getHttpServer())
      .patch(`${goals}/${created.body.id}`)
      .auth(student, { type: 'bearer' })
      .send({ status: 'PAUSED' })
      .expect(200);
    expect(updated.body.status).toBe('PAUSED');
    await request(app.getHttpServer())
      .patch(`${goals}/${created.body.id}`)
      .auth(student, { type: 'bearer' })
      .send({ status: null })
      .expect(400);
  });
});
