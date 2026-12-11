import 'dotenv/config';
import { randomBytes, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';

const target = new URL(process.env.DATABASE_URL ?? '');
if (
  target.hostname !== '127.0.0.1' ||
  target.port !== '5433' ||
  target.pathname !== '/careermatch_flutter'
) {
  throw new Error(
    'Unexpected database configuration; refusing integration test.',
  );
}
target.pathname = '/careermatch_flutter_test';
process.env.DATABASE_URL = target.href;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(48).toString('hex');

const { AppModule } = await import('../dist/app.module.js');
const { PrismaService } = await import('../dist/prisma/prisma.service.js');
const { hashPassword } = await import('../dist/auth/password.js');
const module = await Test.createTestingModule({
  imports: [AppModule],
}).compile();
const app = module.createNestApplication();
app.setGlobalPrefix('api/v1');
app.useGlobalPipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
);
await app.listen(0, '127.0.0.1');
try {
  const db = app.get(PrismaService);
  const password = `${randomBytes(24).toString('base64url')}aA1!`;
  const userEmail = `flutter-integration-${randomUUID()}@example.invalid`;
  await db.user.create({
    data: {
      email: userEmail,
      passwordHash: await hashPassword(password),
      role: 'STUDENT',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      studentProfile: { create: {} },
    },
  });
  const employerEmail = `flutter-employer-${randomUUID()}@example.invalid`;
  const adminEmail = `flutter-admin-${randomUUID()}@example.invalid`;
  await db.user.create({
    data: {
      email: employerEmail,
      passwordHash: await hashPassword(password),
      role: 'EMPLOYER',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      employerProfile: { create: {} },
    },
  });
  await db.user.create({
    data: {
      email: adminEmail,
      passwordHash: await hashPassword(password),
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });
  const skill = await db.skill.create({
    data: { name: `Flutter integration ${randomUUID()}` },
  });
  const category = await db.careerCategory.create({
    data: {
      name: `Integration ${randomUUID()}`,
      slug: `integration-${randomUUID()}`,
    },
  });
  const server = app.getHttpServer().address();
  if (typeof server === 'string' || server === null)
    throw new Error('No TCP endpoint');
  const flutter = resolve('..', '..', 'flutter', 'bin', 'flutter.bat');
  const args = [
    '/d',
    '/c',
    flutter,
    'test',
    'test/real_profile_api_integration_test.dart',
    '--reporter',
    'expanded',
  ];
  const childEnv = { ...process.env };
  delete childEnv.DATABASE_URL;
  delete childEnv.TEST_DATABASE_URL;
  delete childEnv.JWT_SECRET;
  const exitCode = await new Promise((resolveExit, reject) => {
    const child = spawn(process.env.ComSpec ?? 'cmd.exe', args, {
      cwd: resolve('..'),
      stdio: 'inherit',
      windowsHide: true,
      env: {
        ...childEnv,
        CM_TEST_EMAIL: userEmail,
        CM_TEST_EMPLOYER_EMAIL: employerEmail,
        CM_TEST_ADMIN_EMAIL: adminEmail,
        CM_TEST_PASSWORD: password,
        CM_TEST_API: `http://127.0.0.1:${server.port}/api/v1`,
        CM_TEST_SKILL: skill.id,
        CM_TEST_CATEGORY: category.id,
      },
    });
    child.on('error', reject);
    child.on('exit', (code) => resolveExit(code ?? 1));
  });
  process.exitCode = exitCode;
} finally {
  await app.close();
}
