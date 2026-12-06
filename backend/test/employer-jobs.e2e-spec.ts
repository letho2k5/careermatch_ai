import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('employer job management (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let owner: string;
  let other: string;
  let student: string;
  const password = 'Test-only-Password-123!';
  const api = '/api/v1/employers/me/jobs';
  const payload = {
    title: 'Backend intern',
    description: 'Develop applications',
    employmentType: 'INTERNSHIP',
  };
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
    const login = async (role: 'STUDENT' | 'EMPLOYER') => {
      const email = `jobs-${randomUUID()}@example.invalid`;
      const company =
        role === 'EMPLOYER'
          ? await db.company.create({
              data: {
                slug: `jobs-${randomUUID()}`,
                displayName: 'Example',
                verificationStatus: 'VERIFIED',
              },
            })
          : null;
      await db.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          ...(role === 'STUDENT'
            ? { studentProfile: { create: {} } }
            : { employerProfile: { create: { companyId: company!.id } } }),
        },
      });
      return (
        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password })
          .expect(200)
      ).body.accessToken as string;
    };
    owner = await login('EMPLOYER');
    other = await login('EMPLOYER');
    student = await login('STUDENT');
  });
  afterAll(async () => {
    await app.close();
  });
  it('creates and edits drafts, enforces ownership and serializes submission', async () => {
    await request(app.getHttpServer()).get(api).expect(401);
    await request(app.getHttpServer())
      .get(api)
      .auth(student, { type: 'bearer' })
      .expect(403);
    const skill = await db.skill.create({
      data: { name: `job-skill-${randomUUID()}` },
    });
    const created = await request(app.getHttpServer())
      .post(api)
      .auth(owner, { type: 'bearer' })
      .send({ ...payload, skillIds: [skill.id] })
      .expect(201);
    const id = created.body.id as string;
    expect(created.body.status).toBe('DRAFT');
    await request(app.getHttpServer())
      .get(`${api}/${id}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`${api}/${id}`)
      .auth(other, { type: 'bearer' })
      .send({ title: 'Stolen' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`${api}/${id}`)
      .auth(owner, { type: 'bearer' })
      .send({ salaryMin: 10, salaryMax: 20 })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`${api}/${id}`)
      .auth(owner, { type: 'bearer' })
      .send({ salaryMin: 30 })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`${api}/${id}`)
      .auth(owner, { type: 'bearer' })
      .send({ status: 'PUBLISHED' })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`${api}/${id}`)
      .auth(owner, { type: 'bearer' })
      .send({ skillIds: [randomUUID()] })
      .expect(400);
    const kept = await request(app.getHttpServer())
      .get(`${api}/${id}`)
      .auth(owner, { type: 'bearer' })
      .expect(200);
    expect(kept.body.requiredSkills).toEqual(
      expect.arrayContaining([expect.objectContaining({ skillId: skill.id })]),
    );
    const responses = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .post(`${api}/${id}/submit`)
          .auth(owner, { type: 'bearer' }),
      ),
    );
    expect(responses.map((x) => x.status).sort((a, b) => a - b)).toEqual([
      200, 409,
    ]);
    expect((await db.job.findUniqueOrThrow({ where: { id } })).status).toBe(
      'PENDING_REVIEW',
    );
    await request(app.getHttpServer())
      .post(`${api}/${id}/close`)
      .auth(owner, { type: 'bearer' })
      .expect(409);
    await db.job.update({ where: { id }, data: { status: 'PUBLISHED' } });
    await request(app.getHttpServer())
      .post(`${api}/${id}/close`)
      .auth(owner, { type: 'bearer' })
      .expect(200);
    const reopened = await request(app.getHttpServer())
      .post(`${api}/${id}/reopen`)
      .auth(owner, { type: 'bearer' })
      .expect(200);
    expect(reopened.body.status).toBe('PENDING_REVIEW');
  });
  it('validates references and removes only unused drafts', async () => {
    await request(app.getHttpServer())
      .post(api)
      .auth(owner, { type: 'bearer' })
      .send({ ...payload, categoryId: randomUUID() })
      .expect(400);
    await request(app.getHttpServer())
      .post(api)
      .auth(owner, { type: 'bearer' })
      .send({ ...payload, expiresAt: '2001-01-01T00:00:00Z' })
      .expect(400);
    const created = await request(app.getHttpServer())
      .post(api)
      .auth(owner, { type: 'bearer' })
      .send(payload)
      .expect(201);
    await request(app.getHttpServer())
      .delete(`${api}/${created.body.id as string}`)
      .auth(owner, { type: 'bearer' })
      .expect(204);
    await request(app.getHttpServer())
      .get(`${api}/${created.body.id as string}`)
      .auth(owner, { type: 'bearer' })
      .expect(404);
  });
});
