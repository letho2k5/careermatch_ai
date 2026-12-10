import { randomUUID } from 'node:crypto';
import { mkdtemp, rmdir, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { validPdf } from './pdf-fixture.js';

describe('recruitment integration (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let directory: string;
  const originalStorage = process.env.CV_STORAGE_DIR;
  const users: string[] = [];
  const studentProfiles: string[] = [];
  const companies: string[] = [];
  const jobs: string[] = [];
  const skills: string[] = [];
  const password = 'Test-only-Password-123!';
  const pdf = validPdf();
  let student: string;
  let otherStudent: string;
  let employer: string;
  let otherEmployer: string;
  let admin: string;
  let studentId: string;
  let otherStudentId: string;
  let employerId: string;

  beforeAll(async () => {
    const target = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      target.hostname !== '127.0.0.1' ||
      target.port !== '5433' ||
      target.pathname !== '/careermatch_flutter_test'
    )
      throw new Error('Unsafe E2E database');
    directory = await mkdtemp(join(tmpdir(), 'careermatch-recruitment-'));
    process.env.CV_STORAGE_DIR = directory;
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
    const createUser = async (role: 'STUDENT' | 'EMPLOYER' | 'ADMIN') => {
      const email = `recruitment-${randomUUID()}@example.invalid`;
      const user = await db.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          ...(role === 'STUDENT'
            ? { studentProfile: { create: {} } }
            : role === 'EMPLOYER'
              ? { employerProfile: { create: {} } }
              : {}),
        },
        include: { studentProfile: true },
      });
      users.push(user.id);
      if (user.studentProfile) studentProfiles.push(user.studentProfile.id);
      const login = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);
      return { id: user.id, token: login.body.accessToken as string };
    };
    const s = await createUser('STUDENT');
    const otherS = await createUser('STUDENT');
    const e = await createUser('EMPLOYER');
    const otherE = await createUser('EMPLOYER');
    const a = await createUser('ADMIN');
    student = s.token;
    studentId = s.id;
    otherStudentId = otherS.id;
    otherStudent = otherS.token;
    employer = e.token;
    employerId = e.id;
    otherEmployer = otherE.token;
    admin = a.token;
  });

  afterAll(async () => {
    if (db) {
      const cvs = await db.cv.findMany({
        where: { studentProfileId: { in: studentProfiles } },
        select: { storageKey: true },
      });
      await db.application.deleteMany({
        // Both lists contain only IDs created by this test run. Include jobs
        // as well as profiles so a partially completed workflow is removable.
        where: {
          OR: [
            { studentProfileId: { in: studentProfiles } },
            { jobId: { in: jobs } },
          ],
        },
      });
      await db.savedJob.deleteMany({
        where: { studentProfileId: { in: studentProfiles } },
      });
      await db.job.deleteMany({ where: { id: { in: jobs } } });
      await db.cv.deleteMany({
        where: { studentProfileId: { in: studentProfiles } },
      });
      await db.user.deleteMany({ where: { id: { in: users } } });
      await db.company.deleteMany({ where: { id: { in: companies } } });
      await db.skill.deleteMany({ where: { id: { in: skills } } });
      for (const cv of cvs) await unlink(join(directory, cv.storageKey));
    }
    if (app) await app.close();
    if (directory) await rmdir(directory);
    if (originalStorage === undefined) delete process.env.CV_STORAGE_DIR;
    else process.env.CV_STORAGE_DIR = originalStorage;
  });

  it('runs student and employer recruitment with real CV storage and isolated database', async () => {
    const server = app.getHttpServer();
    await request(server)
      .patch('/api/v1/students/me')
      .auth(student, { type: 'bearer' })
      .send({ firstName: 'Test', university: 'Test University' })
      .expect(200);
    await request(server)
      .patch('/api/v1/employers/me')
      .auth(employer, { type: 'bearer' })
      .send({ jobTitle: 'Recruiter' })
      .expect(200);
    const skill = await db.skill.create({
      data: { name: `integration-${randomUUID()}` },
    });
    skills.push(skill.id);
    await request(server)
      .post('/api/v1/students/me/skills')
      .auth(student, { type: 'bearer' })
      .send({ skillId: skill.id, proficiency: 'INTERMEDIATE' })
      .expect(201);
    const createCompany = await request(server)
      .post('/api/v1/employers/me/company')
      .auth(employer, { type: 'bearer' })
      .send({
        displayName: 'Integration Company',
        slug: `integration-${randomUUID()}`,
        legalName: 'Integration Company Ltd',
        businessNumber: `test-${randomUUID()}`,
      })
      .expect(201);
    const companyId = createCompany.body.id as string;
    companies.push(companyId);
    await request(server)
      .patch('/api/v1/employers/me/company')
      .auth(employer, { type: 'bearer' })
      .send({ industry: 'Software' })
      .expect(200);
    await request(server)
      .post('/api/v1/employers/me/company/verification-request')
      .auth(employer, { type: 'bearer' })
      .expect(201);
    await request(server)
      .post(`/api/v1/admin/companies/${companyId}/verify`)
      .auth(admin, { type: 'bearer' })
      .send({ reason: 'Test company verification' })
      .expect(201);
    const created = await request(server)
      .post('/api/v1/employers/me/jobs')
      .auth(employer, { type: 'bearer' })
      .send({
        title: 'Integration Developer',
        description: 'Development work',
        employmentType: 'INTERNSHIP',
        skillIds: [skill.id],
      })
      .expect(201);
    const jobId = created.body.id as string;
    jobs.push(jobId);
    await request(server)
      .get(`/api/v1/employers/me/jobs/${jobId}`)
      .auth(otherEmployer, { type: 'bearer' })
      .expect(404);
    await request(server)
      .patch(`/api/v1/employers/me/jobs/${jobId}`)
      .auth(employer, { type: 'bearer' })
      .send({ status: 'PUBLISHED' })
      .expect(400);
    await request(server)
      .post(`/api/v1/employers/me/jobs/${jobId}/submit`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    await request(server)
      .post(`/api/v1/admin/jobs/${jobId}/approve`)
      .auth(admin, { type: 'bearer' })
      .send({ reason: 'Test job approval' })
      .expect(201);
    const upload = async (token: string) =>
      request(server)
        .post('/api/v1/students/me/cvs')
        .auth(token, { type: 'bearer' })
        .attach('file', pdf, {
          filename: 'integration.pdf',
          contentType: 'application/pdf',
        })
        .expect(201);
    const cvId = (await upload(student)).body.id as string;
    const alternativeCvId = (await upload(student)).body.id as string;
    const otherCvId = (await upload(otherStudent)).body.id as string;
    const defaults = await Promise.all(
      [cvId, alternativeCvId].map((id) =>
        request(server)
          .patch(`/api/v1/students/me/cvs/${id}/default`)
          .auth(student, { type: 'bearer' }),
      ),
    );
    expect(defaults.map((result) => result.status)).toEqual([200, 200]);
    expect(
      await db.cv.count({
        where: { studentProfileId: studentProfiles[0], isDefault: true },
      }),
    ).toBe(1);
    await request(server)
      .patch(`/api/v1/students/me/cvs/${cvId}/default`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    await request(server)
      .get('/api/v1/jobs')
      .query({ keyword: 'Integration Developer' })
      .expect(200);
    await request(server).get(`/api/v1/jobs/${jobId}`).expect(200);
    const save = `/api/v1/students/me/saved-jobs/${jobId}`;
    const saved = await Promise.all(
      [1, 2].map(() =>
        request(server).post(save).auth(student, { type: 'bearer' }),
      ),
    );
    expect(saved.map((x) => x.status)).toEqual([200, 200]);
    const applicationApi = '/api/v1/students/me/applications';
    await request(server).post(applicationApi).send({ jobId }).expect(401);
    await request(server)
      .post(applicationApi)
      .auth(student, { type: 'bearer' })
      .send({ jobId, cvId: otherCvId })
      .expect(404);
    await request(server)
      .post(applicationApi)
      .auth(student, { type: 'bearer' })
      .send({ jobId, status: 'HIRED' })
      .expect(400);
    const submissions = await Promise.all(
      [1, 2].map(() =>
        request(server)
          .post(applicationApi)
          .auth(student, { type: 'bearer' })
          .send({ jobId }),
      ),
    );
    expect(submissions.map((x) => x.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    const applicationId = submissions.find((x) => x.status === 201)!.body
      .id as string;
    await request(server)
      .get(`${applicationApi}/${applicationId}`)
      .auth(otherStudent, { type: 'bearer' })
      .expect(404);
    await request(server)
      .get(`/api/v1/employers/me/applications/${applicationId}`)
      .auth(otherEmployer, { type: 'bearer' })
      .expect(404);
    await request(server)
      .get(`/api/v1/employers/me/applications/${applicationId}/cv/download`)
      .auth(otherEmployer, { type: 'bearer' })
      .expect(404);
    const cvDownload = await request(server)
      .get(`/api/v1/employers/me/applications/${applicationId}/cv/download`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    expect(cvDownload.body).toEqual(pdf);
    await request(server)
      .delete(`/api/v1/students/me/cvs/${cvId}`)
      .auth(student, { type: 'bearer' })
      .expect(409);
    await request(server)
      .delete(`/api/v1/employers/me/jobs/${jobId}`)
      .auth(employer, { type: 'bearer' })
      .expect(409);
    await request(server)
      .patch(`/api/v1/employers/me/applications/${applicationId}/status`)
      .auth(employer, { type: 'bearer' })
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);
    const detail = await request(server)
      .get(`${applicationApi}/${applicationId}`)
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(detail.body.status).toBe('UNDER_REVIEW');
    const notices = await request(server)
      .get('/api/v1/notifications')
      .auth(student, { type: 'bearer' })
      .expect(200);
    expect(notices.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'APPLICATION_UPDATE',
          data: { applicationId, status: 'UNDER_REVIEW' },
        }),
      ]),
    );
    const dashboard = await request(server)
      .get('/api/v1/admin/dashboard')
      .auth(admin, { type: 'bearer' })
      .expect(200);
    expect(dashboard.body.overview.applications).toBe(
      await db.application.count(),
    );
    const history = await db.applicationStatusHistory.findMany({
      where: { applicationId },
      orderBy: { createdAt: 'asc' },
    });
    expect(history.map((x) => x.status)).toEqual(['SUBMITTED', 'UNDER_REVIEW']);
    expect(history[0].actorUserId).toBe(studentId);
    expect(history[1].actorUserId).toBe(employerId);
    await expect(
      db.$transaction(async (tx) => {
        await tx.application.update({
          where: { id: applicationId },
          data: { status: 'SHORTLISTED' },
        });
        await tx.applicationStatusHistory.create({
          data: {
            applicationId,
            status: 'SHORTLISTED',
            previousStatus: 'UNDER_REVIEW',
            actorUserId: randomUUID(),
          },
        });
      }),
    ).rejects.toThrow();
    expect(
      (await db.application.findUniqueOrThrow({ where: { id: applicationId } }))
        .status,
    ).toBe('UNDER_REVIEW');
    expect(
      await db.applicationStatusHistory.count({ where: { applicationId } }),
    ).toBe(2);
    const statusUrl = `/api/v1/employers/me/applications/${applicationId}/status`;
    const concurrentUpdates = await Promise.all(
      [1, 2].map(() =>
        request(server)
          .patch(statusUrl)
          .auth(employer, { type: 'bearer' })
          .send({ status: 'SHORTLISTED' }),
      ),
    );
    expect(concurrentUpdates.map((result) => result.status)).toEqual([
      200, 200,
    ]);
    expect(
      await db.applicationStatusHistory.count({
        where: { applicationId, status: 'SHORTLISTED' },
      }),
    ).toBe(1);
    const simultaneous = await Promise.all([
      request(server)
        .patch(statusUrl)
        .auth(employer, { type: 'bearer' })
        .send({ status: 'INTERVIEWING' }),
      request(server)
        .post(`${applicationApi}/${applicationId}/withdraw`)
        .auth(student, { type: 'bearer' }),
    ]);
    expect([200, 409]).toContain(simultaneous[0].status);
    expect(simultaneous[1].status).toBe(201);
    const end = await db.application.findUniqueOrThrow({
      where: { id: applicationId },
    });
    expect(end.status).toBe('WITHDRAWN');
    const finalHistory = await db.applicationStatusHistory.findMany({
      where: { applicationId },
      orderBy: { createdAt: 'asc' },
    });
    const withdrawal = finalHistory.find(
      (entry) => entry.status === 'WITHDRAWN',
    );
    expect(withdrawal).toBeDefined();
    expect(withdrawal?.previousStatus).toBe(
      simultaneous[0].status === 200 ? 'INTERVIEWING' : 'SHORTLISTED',
    );
    const second = await request(server)
      .post('/api/v1/employers/me/jobs')
      .auth(employer, { type: 'bearer' })
      .send({
        title: 'Race Job',
        description: 'Development work',
        employmentType: 'INTERNSHIP',
      })
      .expect(201);
    const raceJobId = second.body.id as string;
    jobs.push(raceJobId);
    await request(server)
      .post(`/api/v1/employers/me/jobs/${raceJobId}/submit`)
      .auth(employer, { type: 'bearer' })
      .expect(200);
    await request(server)
      .post(`/api/v1/admin/jobs/${raceJobId}/approve`)
      .auth(admin, { type: 'bearer' })
      .send({ reason: 'Test race job approval' })
      .expect(201);
    const raced = await Promise.all([
      request(server)
        .post(`${applicationApi}`)
        .auth(student, { type: 'bearer' })
        .send({ jobId: raceJobId }),
      request(server)
        .post(`/api/v1/employers/me/jobs/${raceJobId}/close`)
        .auth(employer, { type: 'bearer' }),
    ]);
    expect([201, 404]).toContain(raced[0].status);
    expect(raced[1].status).toBe(200);
    expect(
      (await db.job.findUniqueOrThrow({ where: { id: raceJobId } })).status,
    ).toBe('CLOSED');
    expect(await db.application.count({ where: { jobId: raceJobId } })).toBe(
      raced[0].status === 201 ? 1 : 0,
    );
    await db.user.update({
      where: { id: otherStudentId },
      data: { status: 'SUSPENDED' },
    });
    await request(server)
      .get(applicationApi)
      .auth(otherStudent, { type: 'bearer' })
      .expect(401);
    await request(server)
      .post('/api/v1/auth/logout')
      .auth(student, { type: 'bearer' })
      .expect(200);
    await request(server)
      .get(applicationApi)
      .auth(student, { type: 'bearer' })
      .expect(401);
  });
});
