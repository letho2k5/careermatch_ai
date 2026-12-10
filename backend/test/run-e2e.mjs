import 'dotenv/config';
import { spawnSync } from 'node:child_process';

const baseUrl = new URL(process.env.DATABASE_URL ?? '');
if (
  baseUrl.hostname !== '127.0.0.1' ||
  baseUrl.port !== '5433' ||
  baseUrl.pathname !== '/careermatch_flutter'
) {
  throw new Error(
    'E2E tests require the local Flutter development database URL to derive the isolated test database.',
  );
}
baseUrl.pathname = '/careermatch_flutter_test';
const testUrl = process.env.TEST_DATABASE_URL
  ? new URL(process.env.TEST_DATABASE_URL)
  : baseUrl;
if (
  testUrl.hostname !== '127.0.0.1' ||
  testUrl.port !== '5433' ||
  testUrl.pathname !== '/careermatch_flutter_test'
) {
  throw new Error(
    'E2E tests are restricted to the dedicated local careermatch_flutter_test database.',
  );
}
const result = spawnSync(
  process.execPath,
  [
    '--experimental-vm-modules',
    './node_modules/jest/bin/jest.js',
    '--testRegex',
    '.*\\.e2e-spec\\.ts$',
    // Integration setup and workflows use real PostgreSQL and file operations.
    // Keep the unit-test timeout unchanged; callers may override this Jest flag.
    '--testTimeout=30000',
    ...process.argv.slice(2),
  ],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_URL: testUrl.href,
      JWT_SECRET: 'test-only-secret-not-for-any-deployment-123456789',
    },
  },
);
process.exit(result.status ?? 1);
