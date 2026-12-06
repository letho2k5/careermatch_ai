import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('employer profile (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let employer: string;
  let student: string;
  const password = 'Test-only-Password-123!';
  const url = '/api/v1/employers/me';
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
      const email = `employer-profile-${randomUUID()}@example.invalid`;
      await db.user.create({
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
      });
      return (
        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password })
          .expect(200)
      ).body.accessToken as string;
    };
    employer = await login('EMPLOYER');
    student = await login('STUDENT');
  });
  afterAll(async () => {
    await app.close();
  });
  it('restricts profiles to authenticated employers', async () => {
    await request(app.getHttpServer()).get(url).expect(401);
    await request(app.getHttpServer())
      .get(url)
      .auth(student, { type: 'bearer' })
      .expect(403);
    await request(app.getHttpServer())
      .get(url)
      .auth(employer, { type: 'bearer' })
      .expect(200);
  });
  it('updates selected fields and calculates completion from stored data', async () => {
    const before = await request(app.getHttpServer())
      .get(`${url}/profile-completion`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(before.body).toEqual({ completed: 0, total: 9, percentage: 0 });
    await request(app.getHttpServer())
      .patch(url)
      .auth(employer, { type: 'bearer' })
      .send({
        firstName: 'Example',
        jobTitle: 'Recruiter',
        contactEmail: 'contact@example.invalid',
      })
      .expect(200);
    await request(app.getHttpServer())
      .patch(url)
      .auth(employer, { type: 'bearer' })
      .send({ phone: '0123456789' })
      .expect(200);
    const result = await request(app.getHttpServer())
      .get(url)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(result.body.jobTitle).toBe('Recruiter');
    expect(result.body.user).not.toHaveProperty('passwordHash');
    const completion = await request(app.getHttpServer())
      .get(`${url}/profile-completion`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(completion.body).toEqual({ completed: 4, total: 9, percentage: 44 });
    const verification = await request(app.getHttpServer())
      .get(`${url}/verification-status`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(verification.body).toEqual({
      companyId: null,
      verificationStatus: null,
    });
  });
  it.each([
    { contactEmail: 'bad' },
    { role: 'ADMIN' },
    { status: 'ACTIVE' },
    { verificationStatus: 'VERIFIED' },
    { companyId: randomUUID() },
    { userId: randomUUID() },
  ])('rejects invalid or privileged payload %#', async (body) => {
    await request(app.getHttpServer())
      .patch(url)
      .auth(employer, { type: 'bearer' })
      .send(body)
      .expect(400);
  });

  it('creates and controls its company, hiding private data and requiring re-verification', async () => {
    const companyUrl = '/api/v1/employers/me/company';
    const slug = `company-${randomUUID()}`;
    await request(app.getHttpServer())
      .get(companyUrl)
      .auth(student, { type: 'bearer' })
      .expect(403);
    await request(app.getHttpServer())
      .post(companyUrl)
      .auth(employer, { type: 'bearer' })
      .send({
        displayName: 'Example company',
        slug,
        verificationStatus: 'VERIFIED',
      })
      .expect(400);
    const created = await request(app.getHttpServer())
      .post(companyUrl)
      .auth(employer, { type: 'bearer' })
      .send({
        displayName: 'Example company',
        slug,
        businessNumber: randomUUID(),
        contactEmail: 'private@example.invalid',
      })
      .expect(201);
    const id = created.body.id as string;
    expect(created.body.verificationStatus).toBe('UNVERIFIED');
    await request(app.getHttpServer())
      .post(companyUrl)
      .auth(employer, { type: 'bearer' })
      .send({ displayName: 'Another', slug: `company-${randomUUID()}` })
      .expect(409);
    await request(app.getHttpServer())
      .get(`/api/v1/companies/${id}`)
      .expect(404);
    await db.company.update({
      where: { id },
      data: { verificationStatus: 'VERIFIED' },
    });
    const publicCompany = await request(app.getHttpServer())
      .get(`/api/v1/companies/${id}`)
      .expect(200);
    expect(publicCompany.body).not.toHaveProperty('businessNumber');
    expect(publicCompany.body).not.toHaveProperty('contactEmail');
    const updated = await request(app.getHttpServer())
      .patch(companyUrl)
      .auth(employer, { type: 'bearer' })
      .send({ displayName: 'New legal identity' })
      .expect(200);
    expect(updated.body.verificationStatus).toBe('UNVERIFIED');
    await request(app.getHttpServer())
      .patch(companyUrl)
      .auth(employer, { type: 'bearer' })
      .send({ verificationStatus: 'VERIFIED' })
      .expect(400);
    await request(app.getHttpServer())
      .get(`/api/v1/companies/${id}`)
      .expect(404);
  });
});
