import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJobsApi } from '../api/jobs.ts';

test('job search encodes query and saved-job mutations use the Web contract', async () => {
  const calls = [];
  const jobs = createJobsApi({ request: async (path, options) => { calls.push({ path, options }); return {}; } });
  await jobs.search({ search: ' C++ ', workMode: 'HYBRID', page: 2 });
  await jobs.detail('job-id');
  await jobs.save('job-id', 'token');
  await jobs.unsave('job-id', 'token');
  assert.equal(calls[0].path, '/jobs?search=C%2B%2B&workMode=HYBRID&page=2');
  assert.equal(calls[1].path, '/jobs/job-id');
  assert.deepEqual(calls[2], { path: '/jobs/job-id/save', options: { method: 'POST', accessToken: 'token' } });
  assert.deepEqual(calls[3], { path: '/jobs/job-id/save', options: { method: 'DELETE', accessToken: 'token' } });
});
