import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('admin dashboard (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let admin: string;
  let student: string;
  const api = '/api/v1/admin/dashboard';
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
    const password = 'Test-only-Password-123!';
    const create = async (role: 'ADMIN' | 'STUDENT') => {
      const email = `dashboard-${randomUUID()}@example.invalid`;
      await db.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      });
      return (
        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password })
          .expect(200)
      ).body.accessToken as string;
    };
    admin = await create('ADMIN');
    student = await create('STUDENT');
  });
  afterAll(async () => {
    await app?.close();
  });
  it('enforces admin access and returns actual database counts without secrets', async () => {
    await request(app.getHttpServer()).get(api).expect(401);
    await request(app.getHttpServer())
      .get(api)
      .auth(student, { type: 'bearer' })
      .expect(403);
    const response = await request(app.getHttpServer())
      .get(api)
      .auth(admin, { type: 'bearer' })
      .expect(200);
    expect(response.body.overview.users).toBe(await db.user.count());
    expect(response.body.overview.jobs).toBe(await db.job.count());
    expect(response.body.overview.applications).toBe(
      await db.application.count(),
    );
    expect(response.body.range.timezone).toBe('Asia/Ho_Chi_Minh');
    expect(response.body.trends).toHaveLength(30);
    expect(JSON.stringify(response.body)).not.toMatch(
      /passwordHash|tokenHash|coverLetter|resolutionNote|reporterUserId/,
    );
  });
  it('validates ranges and fills empty days without fabricated growth', async () => {
    const response = await request(app.getHttpServer())
      .get(api)
      .query({ from: '2000-01-01', to: '2000-01-02' })
      .auth(admin, { type: 'bearer' })
      .expect(200);
    expect(response.body.trends).toEqual([
      { day: '2000-01-01', users: 0, jobs: 0, applications: 0 },
      { day: '2000-01-02', users: 0, jobs: 0, applications: 0 },
    ]);
    expect(response.body.userGrowth.rate).toBeNull();
    for (const query of [
      { from: '2026-02-30', to: '2026-03-01' },
      { from: '2026-03-02', to: '2026-03-01' },
      { from: '2020-01-01', to: '2022-01-01' },
      { from: '2026-01-01' },
      { days: 14 },
    ])
      await request(app.getHttpServer())
        .get(api)
        .query(query)
        .auth(admin, { type: 'bearer' })
        .expect(400);
  });
  it('groups registrations at the Vietnam midnight boundary', async () => {
    const prefix = `tz-${randomUUID()}`;
    const before = await db.user.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: {
          gte: new Date('2035-12-31T17:00:00Z'),
          lt: new Date('2036-01-02T17:00:00Z'),
        },
      },
      _count: { _all: true },
    });
    for (const [index, instant] of [
      '2036-01-01T16:59:59Z',
      '2036-01-01T17:00:00Z',
    ].entries()) {
      await db.user.create({
        data: {
          email: `${prefix}-${index}@example.invalid`,
          passwordHash: 'test-only-placeholder',
          role: 'STUDENT',
          status: 'ACTIVE',
          createdAt: new Date(instant),
        },
      });
    }
    const response = await request(app.getHttpServer())
      .get(api)
      .query({ from: '2036-01-01', to: '2036-01-02' })
      .auth(admin, { type: 'bearer' })
      .expect(200);
    const baseline = [0, 0];
    for (const row of before)
      baseline[row.createdAt < new Date('2036-01-01T17:00:00Z') ? 0 : 1] +=
        row._count._all;
    expect(
      response.body.trends.map((item: { users: number }) => item.users),
    ).toEqual(baseline.map((count) => count + 1));
  });
});
