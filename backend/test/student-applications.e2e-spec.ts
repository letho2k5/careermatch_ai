import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { CvStorageService } from '../src/student/cv-storage.service.js';
import { validPdf } from './pdf-fixture.js';

describe('student applications (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let student: string;
  let other: string;
  let employer: string;
  let jobId: string;
  let draftJobId: string;
  let closedJobId: string;
  let expiredJobId: string;
  let secondJobId: string;
  let ownCvId: string;
  let otherCvId: string;
  let applicationId: string;
  const files = new Map<string, Buffer>();
  const api = '/api/v1/students/me/applications';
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
    })
      .overrideProvider(CvStorageService)
      .useValue({
        put: async (data: Buffer) => {
          const id = randomUUID();
          files.set(id, data);
          return id;
        },
        get: async (id: string) => {
          const data = files.get(id);
          if (!data)
            throw Object.assign(new Error('Missing'), { code: 'ENOENT' });
          return data;
        },
        remove: async (id: string) => {
          files.delete(id);
        },
      })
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
      const email = `application-${randomUUID()}@example.invalid`;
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
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);
      return { user, token: login.body.accessToken as string };
    };
    const one = await createUser('STUDENT');
    const two = await createUser('STUDENT');
    const hr = await createUser('EMPLOYER');
    student = one.token;
    other = two.token;
    employer = hr.token;
    const upload = async (token: string) =>
      request(app.getHttpServer())
        .post('/api/v1/students/me/cvs')
        .auth(token, { type: 'bearer' })
        .attach('file', validPdf(), {
          filename: 'test.pdf',
          contentType: 'application/pdf',
        })
        .expect(201);
    const ownCv = await upload(student);
    ownCvId = ownCv.body.id as string;
    await request(app.getHttpServer())
      .patch(`/api/v1/students/me/cvs/${ownCv.body.id}/default`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    otherCvId = (await upload(other)).body.id as string;
    const company = await db.company.create({
      data: {
        slug: `application-${randomUUID()}`,
        displayName: 'Application company',
        verificationStatus: 'VERIFIED',
      },
    });
    const base = {
      title: 'Application role',
      description: 'Demo job',
      companyId: company.id,
      createdByEmployerId: hr.user.employerProfile!.id,
      employmentType: 'INTERNSHIP' as const,
      publishedAt: new Date(Date.now() - 1000),
    };
    jobId = (await db.job.create({ data: { ...base, status: 'PUBLISHED' } }))
      .id;
    draftJobId = (await db.job.create({ data: { ...base, status: 'DRAFT' } }))
      .id;
    closedJobId = (await db.job.create({ data: { ...base, status: 'CLOSED' } }))
      .id;
    expiredJobId = (
      await db.job.create({
        data: {
          ...base,
          status: 'PUBLISHED',
          expiresAt: new Date(Date.now() - 500),
        },
      })
    ).id;
    secondJobId = (
      await db.job.create({ data: { ...base, status: 'PUBLISHED' } })
    ).id;
  });
  afterAll(async () => {
    await app.close();
  });
  it('enforces role, ownership and public job requirements', async () => {
    await request(app.getHttpServer()).get(api).expect(401);
    await request(app.getHttpServer())
      .get(api)
      .auth(employer, { type: 'bearer' })
      .expect(403);
    await request(app.getHttpServer())
      .post(api)
      .auth(student, { type: 'bearer' })
      .send({ jobId, cvId: otherCvId })
      .expect(404);
    await request(app.getHttpServer())
      .post(api)
      .auth(student, { type: 'bearer' })
      .send({ jobId: draftJobId })
      .expect(404);
    for (const unavailableId of [closedJobId, expiredJobId]) {
      await request(app.getHttpServer())
        .post(api)
        .auth(student, { type: 'bearer' })
        .send({ jobId: unavailableId })
        .expect(404);
    }
    await request(app.getHttpServer())
      .post(api)
      .auth(student, { type: 'bearer' })
      .send({ jobId, cvId: randomUUID() })
      .expect(404);
    await request(app.getHttpServer())
      .post(api)
      .auth(student, { type: 'bearer' })
      .send({ jobId, status: 'HIRED' })
      .expect(400);
  });
  it('creates a single application under concurrency and retains private history', async () => {
    const record = await db.cv.findUniqueOrThrow({ where: { id: ownCvId } });
    const contents = files.get(record.storageKey)!;
    files.delete(record.storageKey);
    await request(app.getHttpServer())
      .post(api)
      .auth(student, { type: 'bearer' })
      .send({ jobId })
      .expect(404);
    expect(await db.application.count({ where: { jobId } })).toBe(0);
    files.set(record.storageKey, contents);
    const results = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .post(api)
          .auth(student, { type: 'bearer' })
          .send({ jobId, coverLetter: 'My application' }),
      ),
    );
    expect(results.map((x) => x.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    applicationId = results.find((x) => x.status === 201)!.body.id as string;
    await request(app.getHttpServer())
      .delete(`/api/v1/students/me/cvs/${ownCvId}`)
      .auth(student, { type: 'bearer' })
      .expect(409);
    await db.applicationStatusHistory.updateMany({
      where: { applicationId },
      data: { note: 'private employer note' },
    });
    const history = await request(app.getHttpServer())
      .get(`${api}/${applicationId}/history`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(history.body).toHaveLength(1);
    expect(JSON.stringify(history.body)).not.toContain('private employer note');
    await request(app.getHttpServer())
      .get(`${api}/${applicationId}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    const detail = await request(app.getHttpServer())
      .get(`${api}/${applicationId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(detail.body).toMatchObject({
      jobId,
      status: 'SUBMITTED',
      cv: { id: ownCvId },
    });
    const list = await request(app.getHttpServer())
      .get(api)
      .query({ keyword: 'Application', status: 'SUBMITTED', limit: 1 })
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(list.body.total).toBe(1);
  });
  it('withdraws once and preserves the application history', async () => {
    await request(app.getHttpServer())
      .post(`${api}/${applicationId}/withdraw`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    const response = await request(app.getHttpServer())
      .post(`${api}/${applicationId}/withdraw`)
      .auth(student, { type: 'bearer' })
      .expect(201);
    expect(response.body.status).toBe('WITHDRAWN');
    await request(app.getHttpServer())
      .post(`${api}/${applicationId}/withdraw`)
      .auth(student, { type: 'bearer' })
      .expect(409);
    const history = await request(app.getHttpServer())
      .get(`${api}/${applicationId}/history`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(history.body.map((item: { status: string }) => item.status)).toEqual(
      ['SUBMITTED', 'WITHDRAWN'],
    );
  });
  it('accepts an explicitly selected owned CV and rejects withdrawing a terminal application', async () => {
    const result = await request(app.getHttpServer())
      .post(api)
      .auth(student, { type: 'bearer' })
      .send({ jobId: secondJobId, cvId: ownCvId })
      .expect(201);
    expect(result.body.cv.id).toBe(ownCvId);
    await db.application.update({
      where: { id: result.body.id as string },
      data: { status: 'HIRED' },
    });
    await request(app.getHttpServer())
      .post(`${api}/${result.body.id}/withdraw`)
      .auth(student, { type: 'bearer' })
      .expect(409);
  });
  it('delivers application notifications once and enforces ownership', async () => {
    const url = '/api/v1/notifications';
    await request(app.getHttpServer()).get(url).expect(401);
    const employerList = await request(app.getHttpServer())
      .get(url)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    const related = employerList.body.data.filter(
      (item: { data: { applicationId: string } }) =>
        item.data?.applicationId === applicationId,
    );
    expect(related).toHaveLength(2);
    expect(JSON.stringify(related)).not.toContain('My application');
    const id = related[0].id as string;
    await request(app.getHttpServer())
      .get(`${url}/${id}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`${url}/${id}/read`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    const first = await request(app.getHttpServer())
      .patch(`${url}/${id}/read`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    const second = await request(app.getHttpServer())
      .patch(`${url}/${id}/read`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(first.body.readAt).toBe(second.body.readAt);
    const filtered = await request(app.getHttpServer())
      .get(url)
      .query({ status: 'read', limit: 1 })
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(filtered.body.data).toHaveLength(1);
    await request(app.getHttpServer())
      .get(`${url}/unread-count`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`${url}/read-all`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    const count = await request(app.getHttpServer())
      .get(`${url}/unread-count`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(count.body.count).toBe(0);
    await request(app.getHttpServer())
      .delete(`${url}/${id}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`${url}/${id}`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    await request(app.getHttpServer())
      .get(`${url}/${id}`)
      .auth(employer, { type: 'bearer' })
      .expect(404);
  });
});
