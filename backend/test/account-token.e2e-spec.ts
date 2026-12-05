import { randomUUID } from 'node:crypto';
import {
  INestApplication,
  ServiceUnavailableException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { MailService } from '../src/mail/mail.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('email verification and password recovery (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
  const sent = new Map<string, string>();
  let failMail = false;
  const password = 'Test-only-Password-123!';
  const replacement = 'New-test-Password-456!';
  const address = () => `token-${randomUUID()}@example.invalid`;
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      url.hostname !== '127.0.0.1' ||
      url.port !== '5433' ||
      url.pathname !== '/careermatch_flutter_test'
    )
      throw new Error('Unsafe E2E database');
    const send = async (email: string, token: string) => {
      if (failMail) throw new ServiceUnavailableException('SMTP unavailable');
      sent.set(email, token);
    };
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue({ sendVerification: send, sendPasswordReset: send })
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
  });
  afterAll(async () => {
    await app.close();
  });

  it('verifies once, blocks wrong purpose, and revokes sessions after reset', async () => {
    const email = address();
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, role: 'STUDENT' })
      .expect(201);
    const verify = sent.get(email)!;
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: verify, password: replacement })
      .expect(400);
    const attempts = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .post('/api/v1/auth/verify-email')
          .send({ token: verify }),
      ),
    );
    expect(attempts.map((r) => r.status).sort((a, b) => a - b)).toEqual([200, 400]);
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email })
      .expect(202);
    const reset = sent.get(email)!;
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: reset, password: 'weak' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: reset, password: replacement })
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken as string}`)
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: login.body.refreshToken })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: replacement })
      .expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: reset, password: replacement })
      .expect(400);
  });

  it('invalidates previous verification tokens and rejects expired or locked accounts', async () => {
    const email = address();
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, role: 'STUDENT' })
      .expect(201);
    const first = sent.get(email)!;
    await request(app.getHttpServer())
      .post('/api/v1/auth/resend-verification')
      .send({ email })
      .expect(202);
    const second = sent.get(email)!;
    expect(first).not.toBe(second);
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token: first })
      .expect(400);
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    await db.accountToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { expiresAt: new Date(0) },
    });
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token: second })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/auth/resend-verification')
      .send({ email })
      .expect(202);
    await db.user.update({
      where: { id: user.id },
      data: { status: 'SUSPENDED' },
    });
    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token: sent.get(email) })
      .expect(400);
  });

  it('returns the same response for unknown accounts and handles SMTP failure', async () => {
    const email = address();
    failMail = true;
    try {
      await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email, password, role: 'STUDENT' })
        .expect(503);
      const known = await request(app.getHttpServer())
        .post('/api/v1/auth/resend-verification')
        .send({ email })
        .expect(202);
      const unknown = await request(app.getHttpServer())
        .post('/api/v1/auth/resend-verification')
        .send({ email: address() })
        .expect(202);
      expect(known.body).toEqual(unknown.body);
    } finally {
      failMail = false;
    }
  });

  it('rate limits repeated recovery requests', async () => {
    const results: number[] = [];
    for (let i = 0; i < 12; i++) {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ email: address() });
      results.push(response.status);
    }
    expect(results).toContain(202);
    expect(results).toContain(429);
  });
});
