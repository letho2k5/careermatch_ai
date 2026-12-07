import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('public job search (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let companyId: string;
  let categoryId: string;
  let skillId: string;
  let tag: string;
  let publishedId: string;
  const api = '/api/v1/jobs';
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
    tag = `search-${randomUUID()}`;
    const company = await db.company.create({
      data: {
        slug: tag,
        displayName: tag,
        contactEmail: 'private@example.invalid',
        verificationStatus: 'VERIFIED',
      },
    });
    companyId = company.id;
    const category = await db.careerCategory.create({
      data: { slug: tag, name: tag },
    });
    categoryId = category.id;
    const skill = await db.skill.create({ data: { name: tag } });
    skillId = skill.id;
    const user = await db.user.create({
      data: {
        email: `${tag}@example.invalid`,
        passwordHash: await hashPassword('Test-only-Password-123!'),
        role: 'EMPLOYER',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
        employerProfile: { create: { companyId } },
      },
      include: { employerProfile: true },
    });
    const base = {
      title: tag,
      description: 'Example',
      companyId,
      createdByEmployerId: user.employerProfile!.id,
      employmentType: 'INTERNSHIP' as const,
      location: 'Ha Noi',
      categoryId,
      salaryMin: 10,
      salaryMax: 20,
      publishedAt: new Date(Date.now() - 60000),
    };
    const published = await db.job.create({
      data: {
        ...base,
        status: 'PUBLISHED',
        requiredSkills: { create: [{ skillId }] },
      },
    });
    publishedId = published.id;
    await db.job.create({ data: { ...base, status: 'DRAFT' } });
    await db.job.create({ data: { ...base, status: 'CLOSED' } });
    await db.job.create({ data: { ...base, status: 'PENDING_REVIEW' } });
    await db.job.create({
      data: {
        ...base,
        status: 'PUBLISHED',
        expiresAt: new Date(Date.now() - 60000),
      },
    });
  });
  afterAll(async () => {
    await app.close();
  });
  it('filters published unexpired jobs with combined filters and hides private fields', async () => {
    const response = await request(app.getHttpServer())
      .get(api)
      .query({
        keyword: tag.toUpperCase(),
        categoryId,
        companyId,
        location: 'ha noi',
        employmentType: 'INTERNSHIP',
        salaryMin: 15,
        salaryMax: 18,
        skillIds: skillId,
        page: 1,
        limit: 1,
      })
      .expect(200);
    expect(response.body.total).toBe(1);
    expect(response.body.totalPages).toBe(1);
    expect(response.body.data[0].id).toBe(publishedId);
    expect(response.body.data[0].company).not.toHaveProperty('contactEmail');
    expect(response.body.data[0]).not.toHaveProperty('createdBy');
    const empty = await request(app.getHttpServer())
      .get(api)
      .query({ companyId, page: 2, limit: 1 })
      .expect(200);
    expect(empty.body.data).toEqual([]);
  });
  it('validates query parameters and supports deterministic sorting', async () => {
    await request(app.getHttpServer())
      .get(api)
      .query({ limit: 101 })
      .expect(400);
    await request(app.getHttpServer())
      .get(api)
      .query({ salaryMin: 30, salaryMax: 10 })
      .expect(400);
    await request(app.getHttpServer())
      .get(api)
      .query({ sortBy: 'arbitrary' })
      .expect(400);
    await request(app.getHttpServer())
      .get(api)
      .query({ keyword: "' OR 1=1 --" })
      .expect(200);
    const result = await request(app.getHttpServer())
      .get(api)
      .query({ companyId, sortBy: 'salaryMin', sortOrder: 'asc' })
      .expect(200);
    expect(result.body.data[0].id).toBe(publishedId);
  });
  it('requires every requested skill and breaks equal sort values by ID', async () => {
    const token = `ordered-${randomUUID()}`;
    const source = await db.job.findUniqueOrThrow({
      where: { id: publishedId },
    });
    const secondSkill = await db.skill.create({
      data: { name: `skill-${randomUUID()}` },
    });
    const base = {
      title: token,
      description: 'Example',
      companyId,
      createdByEmployerId: source.createdByEmployerId,
      employmentType: 'INTERNSHIP' as const,
      status: 'PUBLISHED' as const,
      publishedAt: new Date(Date.now() - 60000),
      salaryMin: 20,
      salaryMax: 30,
    };
    const a = await db.job.create({
      data: {
        ...base,
        requiredSkills: { create: [{ skillId }, { skillId: secondSkill.id }] },
      },
    });
    const b = await db.job.create({
      data: {
        ...base,
        requiredSkills: { create: [{ skillId }, { skillId: secondSkill.id }] },
      },
    });
    await db.job.create({
      data: { ...base, requiredSkills: { create: [{ skillId }] } },
    });
    const response = await request(app.getHttpServer())
      .get(api)
      .query({
        keyword: token,
        skillIds: `${skillId},${secondSkill.id}`,
        sortBy: 'salaryMin',
        sortOrder: 'asc',
      })
      .expect(200);
    expect(response.body.total).toBe(2);
    expect(response.body.data.map((job: { id: string }) => job.id)).toEqual(
      [a.id, b.id].sort(),
    );
  });

  it('hides jobs from suspended employers and unverified companies', async () => {
    const token = `hidden-${randomUUID()}`;
    const company = await db.company.create({
      data: {
        slug: token,
        displayName: token,
        verificationStatus: 'UNVERIFIED',
      },
    });
    const employer = await db.user.create({
      data: {
        email: `${token}@example.invalid`,
        passwordHash: await hashPassword('Test-only-Password-123!'),
        role: 'EMPLOYER',
        status: 'SUSPENDED',
        emailVerifiedAt: new Date(),
        employerProfile: { create: { companyId: company.id } },
      },
      include: { employerProfile: true },
    });
    await db.job.create({
      data: {
        title: token,
        description: 'Example',
        companyId: company.id,
        createdByEmployerId: employer.employerProfile!.id,
        employmentType: 'INTERNSHIP',
        status: 'PUBLISHED',
        publishedAt: new Date(Date.now() - 1000),
      },
    });
    await db.company.update({
      where: { id: company.id },
      data: { verificationStatus: 'VERIFIED' },
    });
    const suspended = await request(app.getHttpServer())
      .get(api)
      .query({ keyword: token })
      .expect(200);
    expect(suspended.body.total).toBe(0);
    await db.user.update({
      where: { id: employer.id },
      data: { status: 'ACTIVE' },
    });
    await db.company.update({
      where: { id: company.id },
      data: { verificationStatus: 'UNVERIFIED' },
    });
    const unverified = await request(app.getHttpServer())
      .get(api)
      .query({ keyword: token })
      .expect(200);
    expect(unverified.body.total).toBe(0);
  });
  it('exposes only visible job details and related jobs', async () => {
    const source = await db.job.findUniqueOrThrow({
      where: { id: publishedId },
    });
    const related = await db.job.create({
      data: {
        title: `related-${randomUUID()}`,
        description: 'Related',
        companyId,
        createdByEmployerId: source.createdByEmployerId,
        categoryId,
        employmentType: 'INTERNSHIP',
        status: 'PUBLISHED',
        publishedAt: new Date(Date.now() - 1000),
      },
    });
    const hidden = await db.job.create({
      data: {
        title: 'Hidden',
        description: 'Hidden',
        companyId,
        createdByEmployerId: source.createdByEmployerId,
        categoryId,
        employmentType: 'INTERNSHIP',
        status: 'DRAFT',
      },
    });
    const detail = await request(app.getHttpServer())
      .get(`${api}/${publishedId}`)
      .expect(200);
    expect(detail.body.id).toBe(publishedId);
    expect(detail.body.company).not.toHaveProperty('contactEmail');
    expect(detail.body).not.toHaveProperty('createdBy');
    const skills = await request(app.getHttpServer())
      .get(`${api}/${publishedId}/skills`)
      .expect(200);
    expect(skills.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          skill: expect.objectContaining({ id: skillId }),
        }),
      ]),
    );
    const matches = await request(app.getHttpServer())
      .get(`${api}/${publishedId}/related`)
      .expect(200);
    expect(matches.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: related.id })]),
    );
    expect(matches.body.map((item: { id: string }) => item.id)).not.toContain(
      publishedId,
    );
    expect(matches.body.map((item: { id: string }) => item.id)).not.toContain(
      hidden.id,
    );
    await request(app.getHttpServer()).get(`${api}/${hidden.id}`).expect(404);
    await request(app.getHttpServer())
      .get(`${api}/${randomUUID()}`)
      .expect(404);
    await request(app.getHttpServer()).get(`${api}/invalid`).expect(400);
  });
});
