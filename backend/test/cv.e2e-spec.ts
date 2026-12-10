import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { CvStorageService } from '../src/student/cv-storage.service.js';
import { zipFixture } from './zip-fixture.js';
import { validPdf } from './pdf-fixture.js';

describe('student CV (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  let first: string;
  let other: string;
  const files = new Map<string, Buffer>();
  const password = 'Test-only-Password-123!';
  const pdf = validPdf();
  const api = '/api/v1/students/me/cvs';
  beforeAll(async () => {
    const u = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      u.hostname !== '127.0.0.1' ||
      u.port !== '5433' ||
      u.pathname !== '/careermatch_flutter_test'
    )
      throw new Error('Unsafe E2E database');
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CvStorageService)
      .useValue({
        put: async (data: Buffer) => {
          const id = randomUUID();
          files.set(id, data);
          return id;
        },
        get: async (id: string) => files.get(id),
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
    const login = async () => {
      const email = `cv-${randomUUID()}@example.invalid`;
      await db.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          role: 'STUDENT',
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
          studentProfile: { create: {} },
        },
      });
      return (
        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password })
          .expect(200)
      ).body.accessToken as string;
    };
    first = await login();
    other = await login();
  });
  afterAll(async () => {
    await app.close();
  });
  it('uploads, lists, renames, downloads and deletes a PDF with ownership enforcement', async () => {
    const upload = await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', pdf, {
        filename: 'sample.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    const id = upload.body.id as string;
    expect(upload.body).not.toHaveProperty('storageKey');
    const list = await request(app.getHttpServer())
      .get(api)
      .auth(first, { type: 'bearer' })
      .expect(200);
    expect(list.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ id })]),
    );
    await request(app.getHttpServer())
      .get(`${api}/${id}`)
      .auth(other, { type: 'bearer' })
      .expect(404);
    await request(app.getHttpServer())
      .patch(`${api}/${id}`)
      .auth(first, { type: 'bearer' })
      .send({ name: 'renamed.pdf' })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`${api}/${id}/default`)
      .auth(first, { type: 'bearer' })
      .expect(200);
    const download = await request(app.getHttpServer())
      .get(`${api}/${id}/download`)
      .auth(first, { type: 'bearer' })
      .expect(200);
    expect(download.body).toEqual(pdf);
    await request(app.getHttpServer())
      .delete(`${api}/${id}`)
      .auth(first, { type: 'bearer' })
      .expect(204);
    await request(app.getHttpServer())
      .get(`${api}/${id}`)
      .auth(first, { type: 'bearer' })
      .expect(404);
  });
  it('rejects spoofed, malformed and oversized files', async () => {
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .field('unexpected', 'value')
      .attach('file', pdf, {
        filename: 'x.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', Buffer.from('not pdf'), {
        filename: 'x.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', pdf, {
        filename: 'x.docx',
        contentType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
      .expect(400);
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', pdf, { filename: 'x.pdf', contentType: 'text/plain' })
      .expect(400);
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', Buffer.alloc(10 * 1024 * 1024 + 1), {
        filename: 'x.pdf',
        contentType: 'application/pdf',
      })
      .expect(413);
  });

  it('accepts a DOCX archive with required entries and rejects missing entries and traversal', async () => {
    const mime =
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const entries: [string, Buffer][] = [
      ['[Content_Types].xml', Buffer.from('<Types/>')],
      ['_rels/.rels', Buffer.from('<Relationships/>')],
      ['word/document.xml', Buffer.from('<document/>')],
    ];
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', zipFixture(entries), {
        filename: 'sample.docx',
        contentType: mime,
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', zipFixture(entries.slice(0, 2)), {
        filename: 'sample.docx',
        contentType: mime,
      })
      .expect(400);
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach(
        'file',
        zipFixture([...entries, ['../escape', Buffer.from('x')]]),
        { filename: 'sample.docx', contentType: mime },
      )
      .expect(400);
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach(
        'file',
        zipFixture(
          Array.from(
            { length: 1001 },
            (_, i) => [`entry-${i}`, Buffer.from('x')] as [string, Buffer],
          ),
        ),
        { filename: 'sample.docx', contentType: mime },
      )
      .expect(400);
  });

  it('rejects a high-expansion ZIP archive', async () => {
    const mime =
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const bomb = zipFixture(
      [['word/document.xml', Buffer.alloc(2 * 1024 * 1024, 65)]],
      true,
    );
    await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', bomb, { filename: 'bomb.docx', contentType: mime })
      .expect(400);
  });
  it('serializes concurrent default changes', async () => {
    const upload = () =>
      request(app.getHttpServer())
        .post(api)
        .auth(first, { type: 'bearer' })
        .attach('file', pdf, {
          filename: 'sample.pdf',
          contentType: 'application/pdf',
        });
    const [a, b] = await Promise.all([upload(), upload()]);
    expect([a.status, b.status]).toEqual([201, 201]);
    const responses = await Promise.all(
      [a, b].map((x) =>
        request(app.getHttpServer())
          .patch(`${api}/${x.body.id as string}/default`)
          .auth(first, { type: 'bearer' }),
      ),
    );
    expect(responses.map((x) => x.status)).toEqual([200, 200]);
    const list = await request(app.getHttpServer())
      .get(api)
      .auth(first, { type: 'bearer' })
      .expect(200);
    expect(
      (list.body as { isDefault: boolean }[]).filter((x) => x.isDefault),
    ).toHaveLength(1);
  });

  it('prevents deletion while an application references the CV', async () => {
    const upload = await request(app.getHttpServer())
      .post(api)
      .auth(first, { type: 'bearer' })
      .attach('file', pdf, {
        filename: 'application.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);
    const cv = await db.cv.findUniqueOrThrow({
      where: { id: upload.body.id as string },
    });
    const employer = await db.user.create({
      data: {
        email: `employer-${randomUUID()}@example.invalid`,
        passwordHash: await hashPassword(password),
        role: 'EMPLOYER',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
        employerProfile: { create: {} },
      },
      include: { employerProfile: true },
    });
    const company = await db.company.create({
      data: { slug: `cv-test-${randomUUID()}`, displayName: 'Example company' },
    });
    const job = await db.job.create({
      data: {
        companyId: company.id,
        createdByEmployerId: employer.employerProfile!.id,
        title: 'Example role',
        description: 'Test',
        employmentType: 'INTERNSHIP',
      },
    });
    await db.application.create({
      data: {
        jobId: job.id,
        studentProfileId: cv.studentProfileId,
        cvId: cv.id,
      },
    });
    await request(app.getHttpServer())
      .delete(`${api}/${cv.id}`)
      .auth(first, { type: 'bearer' })
      .expect(409);
    await request(app.getHttpServer())
      .get(`${api}/${cv.id}`)
      .auth(first, { type: 'bearer' })
      .expect(200);
  });
});
