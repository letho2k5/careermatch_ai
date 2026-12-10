import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

type Schema = {
  type?: string;
  nullable?: boolean;
  required?: string[];
  enum?: unknown[];
  format?: string;
  properties?: Record<string, Schema>;
  items?: Schema;
};

function checkShape(value: unknown, schema: Schema, path = '$'): void {
  if (value === null && schema.nullable) return;
  if (schema.enum && !schema.enum.includes(value))
    throw new Error(`${path} does not match the documented enum`);
  if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw new Error(`${path} is not an object`);
    const object = value as Record<string, unknown>;
    for (const field of schema.required ?? [])
      if (!(field in object)) throw new Error(`${path}.${field} is missing`);
    for (const [field, property] of Object.entries(schema.properties ?? {}))
      if (field in object)
        checkShape(object[field], property, `${path}.${field}`);
  } else if (schema.type === 'array') {
    if (!Array.isArray(value)) throw new Error(`${path} is not an array`);
    if (schema.items)
      for (const [index, item] of value.entries())
        checkShape(item, schema.items, `${path}[${index}]`);
  } else if (schema.type === 'integer') {
    if (typeof value !== 'number' || !Number.isInteger(value))
      throw new Error(`${path} is not an integer`);
  } else if (schema.type && typeof value !== schema.type) {
    throw new Error(`${path} is not a ${schema.type}`);
  }
  if (
    typeof value === 'string' &&
    schema.format === 'uuid' &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  )
    throw new Error(`${path} is not a UUID`);
  if (
    typeof value === 'string' &&
    schema.format === 'date-time' &&
    (!/^\d{4}-\d\d-\d\dT/.test(value) || !Number.isFinite(Date.parse(value)))
  )
    throw new Error(`${path} is not a date-time`);
}

describe('OpenAPI response contracts (e2e)', () => {
  let app: INestApplication;
  let token: string;
  let employerToken: string;
  let adminToken: string;
  let document: ReturnType<typeof SwaggerModule.createDocument>;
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
    document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().addBearerAuth().build(),
    );
    const password = 'Test-only-Password-123!';
    const email = `openapi-${randomUUID()}@example.invalid`;
    await app.get(PrismaService).user.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        role: 'STUDENT',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
        studentProfile: { create: {} },
      },
    });
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);
    token = login.body.accessToken as string;
    async function makeToken(role: 'EMPLOYER' | 'ADMIN'): Promise<string> {
      const accountEmail = `openapi-${randomUUID()}@example.invalid`;
      await app.get(PrismaService).user.create({
        data: {
          email: accountEmail,
          passwordHash: await hashPassword(password),
          role,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          ...(role === 'EMPLOYER' ? { employerProfile: { create: {} } } : {}),
        },
      });
      const result = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: accountEmail, password })
        .expect(200);
      return result.body.accessToken as string;
    }
    employerToken = await makeToken('EMPLOYER');
    adminToken = await makeToken('ADMIN');
  });
  afterAll(async () => {
    await app.close();
  });

  it.each([
    '/api/v1/students/me',
    '/api/v1/students/me/profile-completion',
    '/api/v1/students/me/skills',
    '/api/v1/students/me/interests',
    '/api/v1/students/me/cvs',
    '/api/v1/students/me/applications',
    '/api/v1/students/me/roadmaps',
    '/api/v1/students/me/job-matches',
    '/api/v1/notifications',
    '/api/v1/notifications/unread-count',
    '/api/v1/career/learning-resources',
  ])('matches the documented response for %s', async (path) => {
    const response = await request(app.getHttpServer())
      .get(path)
      .auth(token, { type: 'bearer' })
      .expect(200);
    const operation = document.paths[path]?.get;
    const success = operation?.responses?.['200'];
    if (!success || !('content' in success))
      throw new Error(`Missing response schema for ${path}`);
    const schema = success.content?.['application/json']?.schema;
    if (!schema || '$ref' in schema)
      throw new Error(`Missing inline response schema for ${path}`);
    checkShape(response.body, schema as Schema);
  });

  it('documents role restrictions and binary CV downloads', () => {
    const protectedOperation = document.paths['/api/v1/students/me']?.get;
    const publicOperation = document.paths['/api/v1/jobs']?.get;
    expect(protectedOperation?.security).toEqual(
      expect.arrayContaining([expect.objectContaining({ bearer: [] })]),
    );
    const roleMetadata = protectedOperation as
      | (typeof protectedOperation & { 'x-required-roles'?: string[] })
      | undefined;
    expect(roleMetadata?.['x-required-roles']).toEqual(['STUDENT']);
    expect(publicOperation?.security ?? []).toEqual([]);
    const download =
      document.paths['/api/v1/students/me/cvs/{id}/download']?.get?.responses?.[
        '200'
      ];
    if (!download || !('content' in download))
      throw new Error('Missing CV download response');
    expect(download.content?.['application/pdf']?.schema).toEqual({
      type: 'string',
      format: 'binary',
    });
    expect(
      download.content?.[
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ]?.schema,
    ).toEqual({ type: 'string', format: 'binary' });
  });

  it('matches schemas for a populated profile and student skill', async () => {
    const profile = await request(app.getHttpServer())
      .patch('/api/v1/students/me')
      .auth(token, { type: 'bearer' })
      .send({ firstName: 'Example', gpa: 3.42 })
      .expect(200);
    const profileResponse =
      document.paths['/api/v1/students/me']?.patch?.responses?.['200'];
    if (!profileResponse || !('content' in profileResponse))
      throw new Error('Missing profile schema');
    checkShape(
      profile.body,
      profileResponse.content?.['application/json']?.schema as Schema,
    );
    expect(profile.body.gpa).toBe('3.42');

    const skill = await app
      .get(PrismaService)
      .skill.create({ data: { name: `Contract-${randomUUID()}` } });
    const added = await request(app.getHttpServer())
      .post('/api/v1/students/me/skills')
      .auth(token, { type: 'bearer' })
      .send({ skillId: skill.id, proficiency: 'BEGINNER' })
      .expect(201);
    const skillResponse =
      document.paths['/api/v1/students/me/skills']?.post?.responses?.['201'];
    if (!skillResponse || !('content' in skillResponse))
      throw new Error('Missing student skill schema');
    checkShape(
      added.body,
      skillResponse.content?.['application/json']?.schema as Schema,
    );
    expect(added.body.skill.id).toBe(skill.id);
  });

  it.each([
    ['/api/v1/employers/me', 'employer'],
    ['/api/v1/employers/me/profile-completion', 'employer'],
    ['/api/v1/admin/dashboard', 'admin'],
    ['/api/v1/admin/users', 'admin'],
  ])('matches the documented %s response', async (path, role) => {
    const response = await request(app.getHttpServer())
      .get(path)
      .auth(role === 'admin' ? adminToken : employerToken, { type: 'bearer' })
      .expect(200);
    const success = document.paths[path]?.get?.responses?.['200'];
    if (!success || !('content' in success))
      throw new Error(`Missing response schema for ${path}`);
    checkShape(
      response.body,
      success.content?.['application/json']?.schema as Schema,
    );
  });
});
