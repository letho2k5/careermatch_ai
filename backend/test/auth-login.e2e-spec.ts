import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { hashPassword } from '../src/auth/password.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('JWT login (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwt: JwtService;
  let activeEmail: string;
  let activeId: string;
  const password = 'Test-only-Password-123!';
  const email = () => `e2e-${randomUUID()}@example.invalid`;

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
    activeEmail = email();
    const user = await prisma.user.create({
      data: {
        email: activeEmail,
        passwordHash: await hashPassword(password),
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });
    activeId = user.id;
  });
  afterAll(async () => {
    await app.close();
  });

  it('logs in and returns current user for a signed token', async () => {
    const result = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: ` ${activeEmail.toUpperCase()} `, password })
      .expect(200);
    expect(result.body).toMatchObject({ tokenType: 'Bearer', expiresIn: 900 });
    expect(result.body.accessToken).toEqual(expect.any(String));
    const me = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(result.body.accessToken, { type: 'bearer' })
      .expect(200);
    expect(me.body).toMatchObject({
      id: activeId,
      email: activeEmail,
      status: 'ACTIVE',
    });
    expect(me.body).not.toHaveProperty('passwordHash');
  });

  it('rejects wrong passwords and unknown email with the same message', async () => {
    const wrong = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: activeEmail, password: 'wrong-password' })
      .expect(401);
    const missing = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: email(), password: 'wrong-password' })
      .expect(401);
    expect(wrong.body.message).toBe(missing.body.message);
  });

  it.each(['SUSPENDED', 'PENDING_EMAIL_VERIFICATION'] as const)(
    'rejects account status %s',
    async (status) => {
      const address = email();
      await prisma.user.create({
        data: {
          email: address,
          passwordHash: await hashPassword(password),
          status,
        },
      });
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: address, password })
        .expect(401);
    },
  );

  it('rejects active but unverified accounts', async () => {
    const address = email();
    await prisma.user.create({
      data: {
        email: address,
        passwordHash: await hashPassword(password),
        status: 'ACTIVE',
      },
    });
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: address, password })
      .expect(401);
  });

  it('rejects missing, expired and incorrectly signed tokens', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    const expired = await jwt.signAsync({ sub: activeId }, { expiresIn: -1 });
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(expired, { type: 'bearer' })
      .expect(401);
    const badSignature = await jwt.signAsync(
      { sub: activeId },
      { secret: 'different-test-secret-with-at-least-32-characters' },
    );
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(badSignature, { type: 'bearer' })
      .expect(401);
  });

  it('ignores a forged role claim and reads the role from the database', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: activeEmail, password })
      .expect(200);
    const { sid } = await jwt.verifyAsync<{ sid: string }>(
      login.body.accessToken,
    );
    const claimedAdmin = await jwt.signAsync({
      sub: activeId,
      sid,
      role: 'ADMIN',
    });
    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(claimedAdmin, { type: 'bearer' })
      .expect(200);
    expect(response.body.role).toBe('STUDENT');
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(response.body).not.toHaveProperty('refreshToken');
  });

  it('rejects a tampered JWT payload', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: activeEmail, password })
      .expect(200);
    const token = login.body.accessToken as string;
    const [header, payload, signature] = token.split('.');
    const claims = JSON.parse(
      Buffer.from(payload, 'base64url').toString(),
    ) as Record<string, unknown>;
    claims.sub = randomUUID();
    const altered = `${header}.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.${signature}`;
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .auth(altered, { type: 'bearer' })
      .expect(401);
  });

  it('rejects injection-shaped and privilege assignment input', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: "' OR 1=1 --", password })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: activeEmail, password, role: 'ADMIN' })
      .expect(400);
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: activeId },
    });
    expect(user.role).toBe('STUDENT');
  });
});
