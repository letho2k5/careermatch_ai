import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('student profile (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let studentToken: string;
  let employerToken: string;
  const password = 'Test-only-Password-123!';
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      url.hostname !== '127.0.0.1' ||
      url.port !== '5433' ||
      url.pathname !== '/careermatch_flutter_test'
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
    const create = async (role: 'STUDENT' | 'EMPLOYER') => {
      const email = `profile-${randomUUID()}@example.invalid`;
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
      const result = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200);
      return result.body.accessToken as string;
    };
    studentToken = await create('STUDENT');
    employerToken = await create('EMPLOYER');
  });
  afterAll(async () => {
    await app.close();
  });
  it('requires a valid session and student role', async () => {
    await request(app.getHttpServer()).get('/api/v1/students/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/students/me')
      .auth(employerToken, { type: 'bearer' })
      .expect(403);
  });
  it('partially updates a real profile and calculates completion', async () => {
    const before = await request(app.getHttpServer())
      .get('/api/v1/students/me/profile-completion')
      .auth(studentToken, { type: 'bearer' })
      .expect(200);
    expect(before.body).toEqual({ completed: 0, total: 12, percentage: 0 });
    const update = await request(app.getHttpServer())
      .patch('/api/v1/students/me')
      .auth(studentToken, { type: 'bearer' })
      .send({ firstName: 'Test', university: 'Example University', gpa: 3.42 })
      .expect(200);
    expect(update.body.user.firstName).toBe('Test');
    expect(update.body.gpa).toBe('3.42');
    expect(update.body.user).not.toHaveProperty('passwordHash');
    await request(app.getHttpServer())
      .patch('/api/v1/students/me')
      .auth(studentToken, { type: 'bearer' })
      .send({ major: 'Software' })
      .expect(200);
    const after = await request(app.getHttpServer())
      .get('/api/v1/students/me')
      .auth(studentToken, { type: 'bearer' })
      .expect(200);
    expect(after.body.university).toBe('Example University');
    expect(after.body.major).toBe('Software');
    const completion = await request(app.getHttpServer())
      .get('/api/v1/students/me/profile-completion')
      .auth(studentToken, { type: 'bearer' })
      .expect(200);
    expect(completion.body).toEqual({
      completed: 4,
      total: 12,
      percentage: 33,
    });
  });
  it.each([
    { gpa: 4.1 },
    { studyYear: 0 },
    { role: 'ADMIN' },
    { userId: randomUUID() },
    { status: 'ACTIVE' },
  ])('rejects invalid or unauthorized updates %#', async (body) => {
    await request(app.getHttpServer())
      .patch('/api/v1/students/me')
      .auth(studentToken, { type: 'bearer' })
      .send(body)
      .expect(400);
  });
});
