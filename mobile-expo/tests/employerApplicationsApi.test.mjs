import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmployerApplicationsApi } from '../api/employerApplications.ts';

test('employer application actions use account-scoped Web routes and bearer token', async () => {
  const calls = [];
  const client = { request: async (path, options) => { calls.push({ path, options }); return { data: [], meta: { total: 0 } }; } };
  const api = createEmployerApplicationsApi(client);
  await api.list('token');
  await api.review('token', 'app/1');
  await api.shortlist('token', 'app/1');
  await api.schedule('token', 'app/1', { scheduledAt: '2026-12-26T12:00:00.000Z', durationMin: 30, location: 'HQ' });
  assert.equal(calls[0].path, '/applications?page=1&pageSize=50');
  assert.deepEqual(calls.slice(1).map(call => call.path), [
    '/applications/app%2F1/review',
    '/applications/app%2F1/shortlist',
    '/applications/app%2F1/interviews',
  ]);
  assert.ok(calls.every(call => call.options.accessToken === 'token'));
  assert.deepEqual(calls[3].options.body, { scheduledAt: '2026-12-26T12:00:00.000Z', durationMin: 30, location: 'HQ' });
});
