import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('admin account management (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let admin: string;
  let adminId: string;
  let student: string;
  let studentId: string;
  let employer: string;
  let employerId: string;
  const password = 'Test-only-Password-123!';
  const api = '/api/v1/admin/users';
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
      const email = `admin-test-${randomUUID()}@example.invalid`;
      const user = await db.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      });
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);
      return { id: user.id, token: login.body.accessToken as string };
    };
    const a = await create('ADMIN');
    const s = await create('STUDENT');
    const e = await create('EMPLOYER');
    admin = a.token;
    adminId = a.id;
    student = s.token;
    studentId = s.id;
    employer = e.token;
    employerId = e.id;
    await db.employerProfile.create({ data: { userId: employerId } });
  });
  afterAll(async () => {
    await app?.close();
  });
  it('enforces admin access and does not expose credentials', async () => {
    await request(app.getHttpServer()).get(api).expect(401);
    await request(app.getHttpServer())
      .get(api)
      .auth(student, { type: 'bearer' })
      .expect(403);
    const result = await request(app.getHttpServer())
      .get(api)
      .query({ role: 'STUDENT', limit: 1 })
      .auth(admin, { type: 'bearer' })
      .expect(200);
    expect(result.body.data).toHaveLength(1);
    expect(JSON.stringify(result.body)).not.toContain('passwordHash');
    await request(app.getHttpServer())
      .get(`${api}/${randomUUID()}`)
      .auth(admin, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`${api}/${adminId}/status`)
      .auth(admin, { type: 'bearer' })
      .send({ status: 'SUSPENDED', reason: 'self lock' })
      .expect(409);
  });
  it('revokes the target session and records the reason when suspending', async () => {
    await request(app.getHttpServer())
      .patch(`${api}/${studentId}/status`)
      .auth(admin, { type: 'bearer' })
      .send({ status: 'SUSPENDED', reason: 'policy violation' })
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .auth(student, { type: 'bearer' })
      .expect(401);
    const history = await request(app.getHttpServer())
      .get(`${api}/${studentId}/history`)
      .auth(admin, { type: 'bearer' })
      .expect(200);
    expect(history.body[0]).toMatchObject({
      action: 'USER_STATUS_CHANGED',
      actorUserId: adminId,
      metadata: {
        previousStatus: 'ACTIVE',
        status: 'SUSPENDED',
        reason: 'policy violation',
      },
    });
    await request(app.getHttpServer())
      .patch(`${api}/${studentId}/status`)
      .auth(admin, { type: 'bearer' })
      .send({ status: 'ACTIVE', reason: 'reviewed' })
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .auth(student, { type: 'bearer' })
      .expect(401);
  });
  it('requires an employer request before admin verification and invalidates changed company details', async () => {
    const company = await db.company.create({
      data: {
        slug: `admin-company-${randomUUID()}`,
        displayName: 'Admin test',
        legalName: 'Admin test limited',
        businessNumber: randomUUID(),
      },
    });
    await db.employerProfile.update({
      where: { userId: employerId },
      data: { companyId: company.id },
    });
    const decision = `/api/v1/admin/companies/${company.id}/verify`;
    await request(app.getHttpServer())
      .post(decision)
      .auth(employer, { type: 'bearer' })
      .send({ reason: 'reviewed' })
      .expect(403);
    await request(app.getHttpServer())
      .post(decision)
      .auth(admin, { type: 'bearer' })
      .send({ reason: 'reviewed' })
      .expect(409);
    await request(app.getHttpServer())
      .post('/api/v1/employers/me/company/verification-request')
      .auth(employer, { type: 'bearer' })
      .expect(201);
    await request(app.getHttpServer())
      .post(decision)
      .auth(admin, { type: 'bearer' })
      .send({ reason: 'reviewed' })
      .expect(201);
    expect(
      (await db.company.findUniqueOrThrow({ where: { id: company.id } }))
        .verificationStatus,
    ).toBe('VERIFIED');
    const profile = await db.employerProfile.findUniqueOrThrow({
      where: { userId: employerId },
    });
    await request(app.getHttpServer())
      .post('/api/v1/employers/me/verification-request')
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/employers/me/verification-request')
      .auth(employer, { type: 'bearer' })
      .expect(201);
    const pendingProfile = await request(app.getHttpServer())
      .get('/api/v1/employers/me')
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(pendingProfile.body.verificationStatus).toBe('PENDING');
    await request(app.getHttpServer())
      .post(`/api/v1/admin/employers/${profile.id}/verify`)
      .auth(admin, { type: 'bearer' })
      .send({ reason: 'identity verified' })
      .expect(201);
    expect(
      (
        await db.employerProfile.findUniqueOrThrow({
          where: { id: profile.id },
        })
      ).verificationStatus,
    ).toBe('VERIFIED');
    const verifiedProfile = await request(app.getHttpServer())
      .get('/api/v1/employers/me')
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(verifiedProfile.body.verificationStatus).toBe('VERIFIED');
    await request(app.getHttpServer())
      .patch('/api/v1/employers/me/company')
      .auth(employer, { type: 'bearer' })
      .send({ legalName: 'Changed legal name' })
      .expect(200);
    expect(
      (await db.company.findUniqueOrThrow({ where: { id: company.id } }))
        .verificationStatus,
    ).toBe('UNVERIFIED');
    expect(
      (
        await db.employerProfile.findUniqueOrThrow({
          where: { id: profile.id },
        })
      ).verificationStatus,
    ).toBe('UNVERIFIED');
  });
});
