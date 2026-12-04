import { createHash, randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('refresh and logout (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;
  let userId: string;
  let email: string;
  const password = 'Test-only-Password-123!';
  const digest = (token: string) =>
    createHash('sha256').update(token).digest('hex');
  const login = async () =>
    (
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password })
        .expect(200)
    ).body as { accessToken: string; refreshToken: string };
  const rotate = (refreshToken: string) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });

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
    prisma = app.get(PrismaService);
    jwt = app.get(JwtService);
    email = `e2e-${randomUUID()}@example.invalid`;
    userId = (
      await prisma.user.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      })
    ).id;
  });
  afterAll(async () => {
    await app.close();
  });

  it('rotates valid tokens and stores only hashes', async () => {
    const first = await login();
    const saved = await prisma.refreshToken.findUniqueOrThrow({
      where: { tokenHash: digest(first.refreshToken) },
    });
    expect(saved.tokenHash).not.toBe(first.refreshToken);
    const response = await rotate(first.refreshToken).expect(200);
    expect(response.body.refreshToken).not.toBe(first.refreshToken);
    expect(
      (await prisma.refreshToken.findUniqueOrThrow({ where: { id: saved.id } }))
        .revokedAt,
    ).not.toBeNull();
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(response.body.accessToken, { type: 'bearer' })
      .expect(200);
    await rotate(response.body.refreshToken).expect(200);
  });

  it('rejects invalid and expired refresh tokens', async () => {
    await rotate('invalid').expect(401);
    await rotate('A'.repeat(43)).expect(401);
    const session = await login();
    await prisma.refreshToken.update({
      where: { tokenHash: digest(session.refreshToken) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await rotate(session.refreshToken).expect(401);
  });

  it.each(['revoked', 'expired'] as const)(
    'rejects a %s session',
    async (state) => {
      const session = await login();
      const claims = await jwt.verifyAsync<{ sid: string }>(
        session.accessToken,
      );
      await prisma.authSession.update({
        where: { id: claims.sid },
        data:
          state === 'revoked'
            ? { revokedAt: new Date() }
            : { expiresAt: new Date(Date.now() - 1000) },
      });
      await rotate(session.refreshToken).expect(401);
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .auth(session.accessToken, { type: 'bearer' })
        .expect(401);
    },
  );

  it('rejects refresh after the account is suspended', async () => {
    const address = `e2e-${randomUUID()}@example.invalid`;
    const user = await prisma.user.create({
      data: {
        email: address,
        passwordHash: await hashPassword(password),
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });
    const result = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: address, password })
      .expect(200);
    await prisma.user.update({
      where: { id: user.id },
      data: { status: 'SUSPENDED' },
    });
    await rotate(result.body.refreshToken).expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(result.body.accessToken, { type: 'bearer' })
      .expect(401);
  });

  it('revokes the session and replacement on reuse of an old token', async () => {
    const first = await login();
    const next = await rotate(first.refreshToken).expect(200);
    await rotate(first.refreshToken).expect(401);
    await rotate(next.body.refreshToken).expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(next.body.accessToken, { type: 'bearer' })
      .expect(401);
  });

  it('serializes concurrent refresh and revokes the session on reuse', async () => {
    const first = await login();
    const responses = await Promise.all([
      rotate(first.refreshToken),
      rotate(first.refreshToken),
    ]);
    expect(responses.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      200, 401,
    ]);
    const success = responses.find((r) => r.status === 200);
    expect(success).toBeDefined();
    await rotate(success!.body.refreshToken).expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(success!.body.accessToken, { type: 'bearer' })
      .expect(401);
  });

  it('logs out one session immediately without affecting another', async () => {
    const first = await login();
    const second = await login();
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .auth(first.accessToken, { type: 'bearer' })
      .expect(200)
      .expect({ status: 'logged_out' });
    await rotate(first.refreshToken).expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(first.accessToken, { type: 'bearer' })
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(second.accessToken, { type: 'bearer' })
      .expect(200);
    await rotate(second.refreshToken).expect(200);
  });

  it('rejects tokens with a session belonging to another user', async () => {
    const first = await login();
    const claims = await jwt.verifyAsync<{ sid: string }>(first.accessToken);
    const other = await prisma.user.create({
      data: {
        email: `e2e-${randomUUID()}@example.invalid`,
        passwordHash: await hashPassword(password),
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });
    expect(other.id).not.toBe(userId);
    const forged = await jwt.signAsync({ sub: other.id, sid: claims.sid });
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .auth(forged, { type: 'bearer' })
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(first.accessToken, { type: 'bearer' })
      .expect(200);
  });
});
