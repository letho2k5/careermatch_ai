import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createJobsApi, jobToCard } from '../api/jobs.ts';

test('job search encodes query and saved-job mutations use the Web contract', async () => {
  const calls = [];
  const jobs = createJobsApi({ request: async (path, options) => { calls.push({ path, options }); return {}; } });
  await jobs.search({ search: ' C++ ', workMode: 'HYBRID', page: 2 });
  await jobs.detail('job-id');
  await jobs.save('job-id', 'token');
  await jobs.unsave('job-id', 'token');
  await jobs.saved('token', 2);
  await jobs.savedStatus('job-id', 'token');
  assert.equal(calls[0].path, '/jobs?search=C%2B%2B&workMode=HYBRID&page=2');
  assert.equal(calls[1].path, '/jobs/job-id');
  assert.deepEqual(calls[2], { path: '/jobs/job-id/save', options: { method: 'POST', accessToken: 'token' } });
  assert.deepEqual(calls[3], { path: '/jobs/job-id/save', options: { method: 'DELETE', accessToken: 'token' } });
  assert.deepEqual(calls[4], { path: '/jobs/saved?page=2&pageSize=20', options: { accessToken: 'token' } });
  assert.deepEqual(calls[5], { path: '/jobs/job-id/save-status', options: { accessToken: 'token' } });
});

test('job mapping uses actual fields and leaves missing data explicit', () => {
  const card = jobToCard({ id: '1', title: 'Engineer', company: { name: 'Company', location: null }, location: null, salary: null, employmentType: null, workMode: 'HYBRID', skills: [{ skill: { name: 'Python' } }] });
  assert.equal(card.company, 'Company');
  assert.equal(card.mode, 'Hybrid');
  assert.equal(card.salary, 'Chưa cập nhật');
  assert.deepEqual(card.skills, ['Python']);
});
