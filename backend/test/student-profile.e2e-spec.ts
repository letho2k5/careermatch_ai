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

  it('searches skills and manages a personal skill without deleting the catalog', async () => {
    const name = `Skill-${randomUUID()}`;
    const skill = await db.skill.create({ data: { name } });
    const catalog = await request(app.getHttpServer())
      .get('/api/v1/skills')
      .query({ search: name, page: 1, limit: 1 })
      .expect(200);
    expect(catalog.body.total).toBe(1);
    expect(catalog.body.items[0].id).toBe(skill.id);
    await request(app.getHttpServer())
      .post('/api/v1/students/me/skills')
      .auth(studentToken, { type: 'bearer' })
      .send({ skillId: skill.id, proficiency: 'BEGINNER' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/v1/students/me/skills')
      .auth(studentToken, { type: 'bearer' })
      .send({ skillId: skill.id, proficiency: 'BEGINNER' })
      .expect(409);
    await request(app.getHttpServer())
      .patch(`/api/v1/students/me/skills/${skill.id}`)
      .auth(studentToken, { type: 'bearer' })
      .send({ proficiency: 'ADVANCED' })
      .expect(200);
    const list = await request(app.getHttpServer())
      .get('/api/v1/students/me/skills')
      .auth(studentToken, { type: 'bearer' })
      .expect(200);
    expect(list.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ skillId: skill.id, proficiency: 'ADVANCED' }),
      ]),
    );
    await request(app.getHttpServer())
      .delete(`/api/v1/students/me/skills/${skill.id}`)
      .auth(studentToken, { type: 'bearer' })
      .expect(204);
    expect(
      await db.skill.findUnique({ where: { id: skill.id } }),
    ).not.toBeNull();
    await request(app.getHttpServer())
      .post('/api/v1/students/me/skills')
      .auth(studentToken, { type: 'bearer' })
      .send({ skillId: randomUUID(), proficiency: 'BEGINNER' })
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/v1/students/me/skills')
      .auth(employerToken, { type: 'bearer' })
      .expect(403);
  });

  it('replaces interests atomically and rejects missing or duplicate categories', async () => {
    const slug = `test-${randomUUID()}`;
    const category = await db.careerCategory.create({
      data: { name: slug, slug },
    });
    const url = '/api/v1/students/me/interests';
    await request(app.getHttpServer())
      .put(url)
      .auth(studentToken, { type: 'bearer' })
      .send({ categoryIds: [category.id] })
      .expect(200);
    await request(app.getHttpServer())
      .put(url)
      .auth(studentToken, { type: 'bearer' })
      .send({ categoryIds: [category.id, randomUUID()] })
      .expect(400);
    await request(app.getHttpServer())
      .put(url)
      .auth(studentToken, { type: 'bearer' })
      .send({ categoryIds: [category.id, category.id] })
      .expect(400);
    const result = await request(app.getHttpServer())
      .get(url)
      .auth(studentToken, { type: 'bearer' })
      .expect(200);
    expect(result.body).toEqual([
      expect.objectContaining({ categoryId: category.id }),
    ]);
    const categories = await request(app.getHttpServer())
      .get('/api/v1/career-categories')
      .expect(200);
    expect(categories.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: category.id })]),
    );
  });

  it('persists education, validates ownership, dates and primary uniqueness', async () => {
    const url = '/api/v1/students/me/education';
    const otherEmail = `education-${randomUUID()}@example.invalid`;
    await db.user.create({
      data: {
        email: otherEmail,
        passwordHash: await hashPassword(password),
        role: 'STUDENT',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
        studentProfile: { create: {} },
      },
    });
    const other = (
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: otherEmail, password })
        .expect(200)
    ).body.accessToken as string;
    await request(app.getHttpServer()).get(url).expect(401);
    await request(app.getHttpServer())
      .get(url)
      .auth(employerToken, { type: 'bearer' })
      .expect(403);
    await request(app.getHttpServer())
      .post(url)
      .auth(studentToken, { type: 'bearer' })
      .send({ institution: ' ', isPrimary: true })
      .expect(400);
    await request(app.getHttpServer())
      .post(url)
      .auth(studentToken, { type: 'bearer' })
      .send({
        institution: 'University',
        startMonth: '06/2028',
        endMonth: '01/2026',
      })
      .expect(400);
    const created = await request(app.getHttpServer())
      .post(url)
      .auth(studentToken, { type: 'bearer' })
      .send({
        institution: 'University',
        degree: 'Bachelor',
        major: 'Computing',
        startMonth: '09/2024',
        endMonth: '06/2028',
        gpa: 3.5,
        isPrimary: true,
      })
      .expect(201);
    const id = created.body.id as string;
    await request(app.getHttpServer())
      .post(url)
      .auth(studentToken, { type: 'bearer' })
      .send({ institution: 'Other', isPrimary: true })
      .expect(409);
    await request(app.getHttpServer())
      .patch(`${url}/${id}`)
      .auth(other, { type: 'bearer' })
      .send({ institution: 'Other' })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`${url}/${id}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`${url}/${id}`)
      .auth(studentToken, { type: 'bearer' })
      .send({ institution: null })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`${url}/${id}`)
      .auth(studentToken, { type: 'bearer' })
      .send({ degree: 'Master' })
      .expect(200);
    const list = await request(app.getHttpServer())
      .get(url)
      .auth(studentToken, { type: 'bearer' })
      .expect(200);
    expect(list.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id,
          degree: 'Master',
          institution: 'University',
          gpa: '3.5',
        }),
      ]),
    );
    await request(app.getHttpServer())
      .delete(`${url}/${id}`)
      .auth(studentToken, { type: 'bearer' })
      .expect(204);
    await request(app.getHttpServer())
      .delete(`${url}/${id}`)
      .auth(studentToken, { type: 'bearer' })
      .expect(404);
  });
});
