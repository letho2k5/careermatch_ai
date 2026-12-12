import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('admin moderation (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let admin: string;
  let student: string;
  let employer: string;
  let employerProfileId: string;
  let companyId: string;
  let jobId: string;
  const password = 'Test-only-Password-123!';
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
    const create = async (role: 'ADMIN' | 'STUDENT' | 'EMPLOYER') => {
      const email = `moderation-${randomUUID()}@example.invalid`;
      const user = await db.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          ...(role === 'EMPLOYER' ? { employerProfile: { create: {} } } : {}),
        },
        include: { employerProfile: true },
      });
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);
      return { user, token: login.body.accessToken as string };
    };
    const a = await create('ADMIN');
    const s = await create('STUDENT');
    const e = await create('EMPLOYER');
    admin = a.token;
    student = s.token;
    employer = e.token;
    employerProfileId = e.user.employerProfile!.id;
    const company = await db.company.create({
      data: {
        slug: `moderation-${randomUUID()}`,
        displayName: 'Moderation Company',
        verificationStatus: 'VERIFIED',
      },
    });
    companyId = company.id;
    await db.employerProfile.update({
      where: { id: employerProfileId },
      data: { companyId },
    });
    const job = await db.job.create({
      data: {
        title: 'Moderation role',
        description: 'Description',
        companyId,
        createdByEmployerId: employerProfileId,
        employmentType: 'INTERNSHIP',
      },
    });
    jobId = job.id;
  });
  afterAll(async () => {
    await app?.close();
  });
  it('enforces moderation and withdraws a published job from public access', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/admin/jobs/${jobId}`)
      .expect(401);
    await request(app.getHttpServer())
      .get(`/api/v1/admin/jobs/${jobId}`)
      .auth(employer, { type: 'bearer' })
      .expect(403);
    await request(app.getHttpServer())
      .get(`/api/v1/admin/jobs/${jobId}`)
      .auth(student, { type: 'bearer' })
      .expect(403);
    const detail = await request(app.getHttpServer())
      .get(`/api/v1/admin/jobs/${jobId}`)
      .auth(admin, { type: 'bearer' })
      .expect(200);
    expect(detail.body.description).toBe('Description');
    await request(app.getHttpServer())
      .get(`/api/v1/admin/jobs/${randomUUID()}`)
      .auth(admin, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/v1/admin/jobs/${jobId}/approve`)
      .auth(employer, { type: 'bearer' })
      .send({ reason: 'approved' })
      .expect(403);
    await request(app.getHttpServer())
      .post(`/api/v1/employers/me/jobs/${jobId}/submit`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    const results = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .post(`/api/v1/admin/jobs/${jobId}/approve`)
          .auth(admin, { type: 'bearer' })
          .send({ reason: 'approved' }),
      ),
    );
    expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    expect(
      (await db.job.findUniqueOrThrow({ where: { id: jobId } })).status,
    ).toBe('PUBLISHED');
    await request(app.getHttpServer()).get(`/api/v1/jobs/${jobId}`).expect(200);
    const audit = await db.auditLog.findMany({
      where: { entityType: 'Job', entityId: jobId },
    });
    expect(audit).toHaveLength(1);
    await request(app.getHttpServer())
      .post(`/api/v1/admin/jobs/${jobId}/unpublish`)
      .auth(admin, { type: 'bearer' })
      .send({ reason: 'removed' })
      .expect(201);
    expect(
      (await db.job.findUniqueOrThrow({ where: { id: jobId } })).status,
    ).toBe('CLOSED');
    await request(app.getHttpServer()).get(`/api/v1/jobs/${jobId}`).expect(404);
  });
  it('checks target, prevents duplicate reports and hides internal notes', async () => {
    const url = '/api/v1/reports';
    await request(app.getHttpServer())
      .post(url)
      .auth(student, { type: 'bearer' })
      .send({
        targetType: 'COMPANY',
        category: 'OTHER',
        targetId: randomUUID(),
        reason: 'Invalid test company',
      })
      .expect(404);
    const report = await request(app.getHttpServer())
      .post(url)
      .auth(student, { type: 'bearer' })
      .send({
        targetType: 'COMPANY',
        category: 'FRAUD',
        targetId: companyId,
        reason: 'Company needs review',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(url)
      .auth(student, { type: 'bearer' })
      .send({
        targetType: 'COMPANY',
        category: 'FRAUD',
        targetId: companyId,
        reason: 'Company needs review',
      })
      .expect(409);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/reports/${report.body.id}`)
      .auth(student, { type: 'bearer' })
      .send({ status: 'RESOLVED', note: 'internal note' })
      .expect(403);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/reports/${report.body.id}`)
      .auth(admin, { type: 'bearer' })
      .send({ status: 'RESOLVED', note: 'internal note' })
      .expect(200);
    const mine = await request(app.getHttpServer())
      .get(`${url}/mine`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(JSON.stringify(mine.body)).not.toContain('internal note');
    const history = await db.auditLog.findMany({
      where: { entityType: 'Report', entityId: report.body.id as string },
    });
    expect(history).toHaveLength(1);
    const notices = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(
      notices.body.data.some(
        (item: { data: { reportId: string } }) =>
          item.data?.reportId === report.body.id,
      ),
    ).toBe(true);
  });
  it('rejects a pending job and permits its employer to resubmit', async () => {
    const job = await db.job.create({
      data: {
        title: 'Rejection role',
        description: 'Description',
        companyId,
        createdByEmployerId: employerProfileId,
        employmentType: 'INTERNSHIP',
        status: 'PENDING_REVIEW',
      },
    });
    await request(app.getHttpServer())
      .post(`/api/v1/admin/jobs/${job.id}/reject`)
      .auth(admin, { type: 'bearer' })
      .send({ reason: 'needs changes' })
      .expect(201);
    await request(app.getHttpServer())
      .get(`/api/v1/jobs/${job.id}`)
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/v1/employers/me/jobs/${job.id}/submit`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(
      (await db.job.findUniqueOrThrow({ where: { id: job.id } })).status,
    ).toBe('PENDING_REVIEW');
    const notices = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(
      notices.body.data.some(
        (item: { data: { jobId: string; status: string } }) =>
          item.data?.jobId === job.id && item.data.status === 'REJECTED',
      ),
    ).toBe(true);
  });
  it('limits report creation and rejects reporter impersonation', async () => {
    const url = '/api/v1/reports';
    const target = await db.company.create({
      data: {
        slug: `rate-${randomUUID()}`,
        displayName: 'Rate test',
        verificationStatus: 'VERIFIED',
      },
    });
    await request(app.getHttpServer())
      .post(url)
      .auth(student, { type: 'bearer' })
      .send({
        targetType: 'COMPANY',
        targetId: target.id,
        category: 'OTHER',
        reason: 'Requires a review',
        reporterUserId: randomUUID(),
      })
      .expect(400);
    for (let i = 0; i < 4; i++) {
      const company = await db.company.create({
        data: {
          slug: `rate-${randomUUID()}`,
          displayName: 'Rate test',
          verificationStatus: 'VERIFIED',
        },
      });
      await request(app.getHttpServer())
        .post(url)
        .auth(student, { type: 'bearer' })
        .send({
          targetType: 'COMPANY',
          targetId: company.id,
          category: 'OTHER',
          reason: 'Requires a review',
        })
        .expect(201);
    }
    await request(app.getHttpServer())
      .post(url)
      .auth(student, { type: 'bearer' })
      .send({
        targetType: 'COMPANY',
        targetId: target.id,
        category: 'OTHER',
        reason: 'Requires a review',
      })
      .expect(429);
  });
});
