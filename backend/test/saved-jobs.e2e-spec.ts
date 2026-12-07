import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('saved jobs (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let student: string;
  let other: string;
  let employer: string;
  let jobId: string;
  let hiddenId: string;
  const password = 'Test-only-Password-123!';
  const api = '/api/v1/students/me/saved-jobs';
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
      const email = `saved-${randomUUID()}@example.invalid`;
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
        include: { employerProfile: true },
      });
      const token = (
        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password })
          .expect(200)
      ).body.accessToken as string;
      return { token, user };
    };
    student = (await login('STUDENT')).token;
    other = (await login('STUDENT')).token;
    const hr = await login('EMPLOYER');
    employer = hr.token;
    const company = await db.company.create({
      data: {
        slug: `saved-${randomUUID()}`,
        displayName: 'Saved Company',
        verificationStatus: 'VERIFIED',
      },
    });
    const base = {
      title: 'Saved role',
      description: 'Secret job description',
      companyId: company.id,
      createdByEmployerId: hr.user.employerProfile!.id,
      employmentType: 'INTERNSHIP' as const,
      publishedAt: new Date(Date.now() - 1000),
    };
    jobId = (await db.job.create({ data: { ...base, status: 'PUBLISHED' } }))
      .id;
    hiddenId = (await db.job.create({ data: { ...base, status: 'DRAFT' } })).id;
  });
  afterAll(async () => {
    await app.close();
  });
  it('requires student authentication and saves idempotently under concurrency', async () => {
    await request(app.getHttpServer()).get(api).expect(401);
    await request(app.getHttpServer())
      .get(api)
      .auth(employer, { type: 'bearer' })
      .expect(403);
    await request(app.getHttpServer())
      .post(`${api}/${hiddenId}`)
      .auth(student, { type: 'bearer' })
      .expect(404);
    const results = await Promise.all(
      [1, 2, 3].map(() =>
        request(app.getHttpServer())
          .post(`${api}/${jobId}`)
          .auth(student, { type: 'bearer' }),
      ),
    );
    expect(results.map((x) => x.status)).toEqual([200, 200, 200]);
    const state = await request(app.getHttpServer())
      .get(`${api}/${jobId}/status`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(state.body.saved).toBe(true);
    const isolated = await request(app.getHttpServer())
      .get(`${api}/${jobId}/status`)
      .auth(other, { type: 'bearer' })
      .expect(200);
    expect(isolated.body.saved).toBe(false);
    const list = await request(app.getHttpServer())
      .get(api)
      .auth(student, { type: 'bearer' })
      .query({ keyword: 'Saved', limit: 1 })
      .expect(200);
    expect(list.body.total).toBe(1);
    await db.job.update({ where: { id: jobId }, data: { status: 'CLOSED' } });
    const unavailable = await request(app.getHttpServer())
      .get(api)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(unavailable.body.data[0]).toMatchObject({
      jobId,
      available: false,
      job: null,
    });
    await request(app.getHttpServer())
      .delete(`${api}/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    await request(app.getHttpServer())
      .delete(`${api}/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
  });
});
