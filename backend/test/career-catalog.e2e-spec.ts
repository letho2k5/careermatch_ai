import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('career catalog seed idempotence (e2e)', () => {
  it('keeps catalog contents stable and does not change user passwords', async () => {
    const url = new URL(process.env.DATABASE_URL ?? '');
    if (
      process.env.NODE_ENV !== 'test' ||
      url.hostname !== '127.0.0.1' ||
      url.port !== '5433' ||
      url.pathname !== '/careermatch_flutter_test'
    )
      throw new Error('Unsafe test database');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = module.createNestApplication();
    await app.init();
    const db = app.get(PrismaService);
    try {
      const userFingerprint = async () =>
        createHash('sha256')
          .update(
            JSON.stringify(
              await db.user.findMany({
                select: { id: true, passwordHash: true },
                orderBy: { id: 'asc' },
              }),
            ),
          )
          .digest('hex');
      const catalogFingerprint = async () =>
        createHash('sha256')
          .update(
            JSON.stringify({
              categories: await db.careerCategory.findMany({
                orderBy: { id: 'asc' },
              }),
              assessments: await db.assessment.findMany({
                where: { slug: 'demo-career-interests-v1' },
                include: {
                  questions: {
                    orderBy: { position: 'asc' },
                    include: { options: { orderBy: { position: 'asc' } } },
                  },
                },
              }),
            }),
          )
          .digest('hex');
      const run = () => {
        const result = spawnSync(
          process.execPath,
          ['prisma/seed-career-catalog.mjs'],
          {
            cwd: process.cwd(),
            encoding: 'utf8',
            env: { ...process.env, ALLOW_CAREER_CATALOG_SEED: 'true' },
          },
        );
        expect(result.status).toBe(0);
        return JSON.parse(result.stdout.trim()) as {
          questions: number;
          options: number;
          categories: number;
        };
      };
      const beforeUsers = await userFingerprint();
      const first = run();
      const firstCatalog = await catalogFingerprint();
      expect(await userFingerprint()).toBe(beforeUsers);
      const second = run();
      expect(second).toEqual(first);
      expect(second).toMatchObject({
        categories: 10,
        questions: 4,
        options: 16,
      });
      expect(await catalogFingerprint()).toBe(firstCatalog);
      expect(await userFingerprint()).toBe(beforeUsers);
    } finally {
      await app.close();
    }
  });
});
