import { randomUUID, scryptSync } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AuthService } from '../src/auth/auth.service.js';
import type { RegisterDto } from '../src/auth/dto/register.dto.js';
import { MailService } from '../src/mail/mail.service.js';
import { AccountTokenService } from '../src/auth/account-token.service.js';

describe('registration (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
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
    })
      .overrideProvider(MailService)
      .useValue({
        sendVerification: async () => {},
        sendPasswordReset: async () => {},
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
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });

  it.each(['STUDENT', 'EMPLOYER'] as const)(
    'registers %s with a profile and a hashed password',
    async (role) => {
      const address = email();
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/register')
        .send({ email: ` ${address.toUpperCase()} `, password, role })
        .expect(201);
      expect(res.body).toMatchObject({
        email: address,
        role,
        status: 'PENDING_EMAIL_VERIFICATION',
      });
      expect(res.body).not.toHaveProperty('passwordHash');
      expect(res.body).not.toHaveProperty('password');
      const user = await prisma.user.findUniqueOrThrow({
        where: { email: address },
        include: { studentProfile: true, employerProfile: true },
      });
      const [algorithm, salt, digest] = user.passwordHash.split('$');
      expect(algorithm).toBe('scrypt');
      expect(scryptSync(password, salt, 64).toString('hex')).toBe(digest);
      expect(user.studentProfile !== null).toBe(role === 'STUDENT');
      expect(user.employerProfile !== null).toBe(role === 'EMPLOYER');
    },
  );

  it('rejects duplicate email, including normalized and concurrent requests', async () => {
    const address = email();
    const result = await Promise.all(
      [1, 2].map(() =>
        request(app.getHttpServer())
          .post('/api/v1/auth/register')
          .send({ email: address, password, role: 'STUDENT' }),
      ),
    );
    expect(result.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: address.toUpperCase(), password, role: 'STUDENT' })
      .expect(409);
  });

  it.each([
    { email: 'bad', password, role: 'STUDENT' },
    { email: 'valid@example.invalid', password: 'weak', role: 'STUDENT' },
    { email: 'valid@example.invalid', password, role: 'ADMIN' },
    {
      email: 'valid@example.invalid',
      password,
      role: 'STUDENT',
      status: 'ACTIVE',
    },
  ])('rejects invalid input %#', async (input) => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send(input)
      .expect(400);
  });

  it('rolls back the user when profile creation fails', async () => {
    const address = email();
    const realTransaction = prisma.$transaction.bind(prisma);
    const stub = {
      $transaction: (callback: Parameters<typeof realTransaction>[0]) =>
        realTransaction(async (tx) =>
          callback({
            ...tx,
            studentProfile: {
              ...tx.studentProfile,
              create: () => {
                throw new Error('simulated profile failure');
              },
            },
          } as typeof tx),
        ),
    } as unknown as PrismaService;
    const service = new AuthService(
      stub,
      app.get(JwtService),
      app.get(AccountTokenService),
    );
    await expect(
      service.register({
        email: address,
        password,
        role: 'STUDENT',
      } satisfies RegisterDto),
    ).rejects.toThrow('simulated profile failure');
    expect(
      await prisma.user.findUnique({ where: { email: address } }),
    ).toBeNull();
  });
});
