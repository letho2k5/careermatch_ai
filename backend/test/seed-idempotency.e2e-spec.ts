import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

const execute = promisify(execFile);

describe('isolated development seed (e2e)', () => {
  let app: INestApplication;
  let db: PrismaService;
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
    await app.init();
    db = app.get(PrismaService);
  });
  afterAll(async () => {
    await app?.close();
  });

  it('is repeatable and preserves existing seeded account passwords', async () => {
    const runSeed = () =>
      execute(process.execPath, ['prisma/seed.mjs'], {
        env: {
          ...process.env,
          NODE_ENV: 'test',
          ALLOW_TEST_DEMO_SEED: 'true',
          RESET_DEMO_PASSWORD: 'false',
          DEMO_SEED_PASSWORD: 'test-only-fixture-password-123!',
        },
        timeout: 25000,
      });
    await runSeed();
    // Compare only deterministic demo account addresses, never print password hashes.
    const demo = await db.user.findUniqueOrThrow({
      where: { email: 'demo-admin-0@example.invalid' },
      select: { id: true, passwordHash: true },
    });
    const counts = await Promise.all([
      db.user.count(),
      db.careerCategory.count(),
      db.skill.count(),
      db.assessment.count(),
    ]);
    await runSeed();
    const after = await db.user.findUniqueOrThrow({
      where: { email: 'demo-admin-0@example.invalid' },
      select: { id: true, passwordHash: true },
    });
    expect(after).toEqual(demo);
    expect(
      await Promise.all([
        db.user.count(),
        db.careerCategory.count(),
        db.skill.count(),
        db.assessment.count(),
      ]),
    ).toEqual(counts);
  });

  it('rejects password reset in test mode before connecting', async () => {
    await expect(
      execute(process.execPath, ['prisma/seed.mjs'], {
        env: {
          ...process.env,
          NODE_ENV: 'test',
          ALLOW_TEST_DEMO_SEED: 'true',
          RESET_DEMO_PASSWORD: 'true',
          DEMO_SEED_PASSWORD: 'test-only-fixture-password-123!',
        },
        timeout: 25000,
      }),
    ).rejects.toThrow('restricted');
  });
});
