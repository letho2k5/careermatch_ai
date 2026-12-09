import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { CvStorageService } from '../src/student/cv-storage.service.js';

describe('employer candidates (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let student: string;
  let employer: string;
  let otherEmployer: string;
  let employerUserId: string;
  let jobId: string;
  let applicationId: string;
  let cvId: string;
  let foreignCvId: string;
  const pdf = Buffer.from('%PDF test candidate');
  const password = 'Test-only-Password-123!';
  const api = '/api/v1/employers/me';
  beforeAll(async () => {
    const target = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      target.hostname !== '127.0.0.1' ||
      target.port !== '5433' ||
      target.pathname !== '/careermatch_flutter_test'
    )
      throw new Error('Unsafe E2E database');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CvStorageService)
      .useValue({ get: async () => pdf })
      .compile();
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
    const createUser = async (role: 'STUDENT' | 'EMPLOYER') => {
      const email = `candidate-${randomUUID()}@example.invalid`;
      const user = await db.user.create({
        data: {
          email,
          firstName: 'Candidate',
          lastName: 'Test',
          passwordHash: await hashPassword(password),
          role,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          ...(role === 'STUDENT'
            ? { studentProfile: { create: { university: 'Test University' } } }
            : { employerProfile: { create: {} } }),
        },
        include: { studentProfile: true, employerProfile: true },
      });
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);
      return { user, token: login.body.accessToken as string };
    };
    const one = await createUser('STUDENT');
    const secondStudent = await createUser('STUDENT');
    const hr = await createUser('EMPLOYER');
    const other = await createUser('EMPLOYER');
    student = one.token;
    employer = hr.token;
    otherEmployer = other.token;
    employerUserId = hr.user.id;
    const company = await db.company.create({
      data: {
        slug: `candidate-${randomUUID()}`,
        displayName: 'Candidate Company',
        verificationStatus: 'VERIFIED',
      },
    });
    jobId = (
      await db.job.create({
        data: {
          title: 'Candidate Job',
          description: 'Demo',
          companyId: company.id,
          createdByEmployerId: hr.user.employerProfile!.id,
          employmentType: 'INTERNSHIP',
          status: 'PUBLISHED',
          publishedAt: new Date(),
        },
      })
    ).id;
    const cv = await db.cv.create({
      data: {
        studentProfileId: one.user.studentProfile!.id,
        name: 'test.pdf',
        storageKey: randomUUID(),
        mimeType: 'application/pdf',
        size: pdf.length,
      },
    });
    cvId = cv.id;
    foreignCvId = (
      await db.cv.create({
        data: {
          studentProfileId: secondStudent.user.studentProfile!.id,
          name: 'foreign-private.pdf',
          storageKey: randomUUID(),
          mimeType: 'application/pdf',
          size: pdf.length,
        },
      })
    ).id;
    applicationId = (
      await db.application.create({
        data: {
          jobId,
          studentProfileId: one.user.studentProfile!.id,
          cvId: cv.id,
          statusHistory: {
            create: { status: 'SUBMITTED', actorUserId: one.user.id },
          },
        },
      })
    ).id;
  });
  afterAll(async () => {
    await app.close();
  });
  it('restricts candidate and CV access to the employer who owns the job', async () => {
    await request(app.getHttpServer())
      .get(`${api}/applications`)
      .auth(student, { type: 'bearer' })
      .expect(403);
    await request(app.getHttpServer())
      .get(`${api}/applications/${applicationId}`)
      .auth(otherEmployer, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .get(`${api}/applications/${applicationId}/cv/download`)
      .auth(otherEmployer, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .get(`${api}/jobs/${jobId}/applications`)
      .auth(otherEmployer, { type: 'bearer' })
      .expect(404);
    const list = await request(app.getHttpServer())
      .get(`${api}/jobs/${jobId}/applications`)
      .query({ keyword: 'Candidate', status: 'SUBMITTED', limit: 1 })
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(list.body.total).toBe(1);
    expect(JSON.stringify(list.body)).not.toContain('passwordHash');
    expect(JSON.stringify(list.body)).not.toContain('storageKey');
    const download = await request(app.getHttpServer())
      .get(`${api}/applications/${applicationId}/cv/download`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(download.body).toEqual(pdf);
  });
  it('enforces transitions, records the actor and keeps retries idempotent', async () => {
    const url = `${api}/applications/${applicationId}/status`;
    await request(app.getHttpServer())
      .patch(url)
      .auth(employer, { type: 'bearer' })
      .send({ status: 'WITHDRAWN' })
      .expect(409);
    await request(app.getHttpServer())
      .patch(url)
      .auth(employer, { type: 'bearer' })
      .send({ status: 'REJECTED' })
      .expect(400);
    await request(app.getHttpServer())
      .patch(url)
      .auth(employer, { type: 'bearer' })
      .send({ status: 'UNDER_REVIEW', actorUserId: randomUUID() })
      .expect(400);
    const results = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .patch(url)
          .auth(employer, { type: 'bearer' })
          .send({ status: 'UNDER_REVIEW' }),
      ),
    );
    expect(results.map((x) => x.status)).toEqual([200, 200]);
    const notifications = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(
      notifications.body.data.filter(
        (item: { data: { applicationId: string; status: string } }) =>
          item.data?.applicationId === applicationId &&
          item.data.status === 'UNDER_REVIEW',
      ),
    ).toHaveLength(1);
    const history = await request(app.getHttpServer())
      .get(`${api}/applications/${applicationId}/history`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(history.body).toHaveLength(2);
    expect(history.body[1]).toMatchObject({
      previousStatus: 'SUBMITTED',
      status: 'UNDER_REVIEW',
      actorUserId: employerUserId,
    });
    await request(app.getHttpServer())
      .patch(url)
      .auth(employer, { type: 'bearer' })
      .send({ status: 'REJECTED', note: 'Internal reason' })
      .expect(200);
    const studentHistory = await request(app.getHttpServer())
      .get(`/api/v1/students/me/applications/${applicationId}/history`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(JSON.stringify(studentHistory.body)).not.toContain(
      'Internal reason',
    );
    await request(app.getHttpServer())
      .patch(url)
      .auth(employer, { type: 'bearer' })
      .send({ status: 'SHORTLISTED' })
      .expect(409);
  });
  it('does not expose a CV owned by a different student even if linked by inconsistent data', async () => {
    await db.application.update({
      where: { id: applicationId },
      data: { cvId: foreignCvId },
    });
    const detail = await request(app.getHttpServer())
      .get(`${api}/applications/${applicationId}`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(detail.body.cv).toBeNull();
    const studentDetail = await request(app.getHttpServer())
      .get(`/api/v1/students/me/applications/${applicationId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(studentDetail.body.cv).toBeNull();
    await request(app.getHttpServer())
      .get(`${api}/applications/${applicationId}/cv/download`)
      .auth(employer, { type: 'bearer' })
      .expect(404);
    await db.application.update({
      where: { id: applicationId },
      data: { cvId },
    });
  });
});
