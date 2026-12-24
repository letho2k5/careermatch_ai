import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAdminModerationApi } from '../api/adminModeration.ts';

test('admin moderation uses real queue, company verification and job moderation contracts', async () => {
  const calls = [];
  const client = { request: async (path, options) => { calls.push({ path, options }); return {}; } };
  const api = createAdminModerationApi(client);
  await api.jobs('admin-token');
  await api.companies('admin-token');
  await api.moderateJob('admin-token', 'job/1', 'PUBLISHED');
  await api.moderateJob('admin-token', 'job/1', 'REJECTED', 'Missing salary details');
  await api.verifyCompany('admin-token', 'company/1', 'VERIFIED');
  assert.deepEqual(calls.map(({ path, options }) => [path, options.method ?? 'GET']), [
    ['/admin/jobs?page=1&pageSize=100&status=PENDING_APPROVAL', 'GET'],
    ['/admin/companies?page=1&pageSize=100&status=PENDING', 'GET'],
    ['/admin/jobs/job%2F1/moderate', 'PATCH'],
    ['/admin/jobs/job%2F1/moderate', 'PATCH'],
    ['/admin/companies/company%2F1/verify', 'PATCH'],
  ]);
  assert.ok(calls.every(call => call.options.accessToken === 'admin-token'));
  assert.deepEqual(calls[2].options.body, { status: 'PUBLISHED' });
  assert.deepEqual(calls[3].options.body, { status: 'REJECTED', reason: 'Missing salary details' });
});
