import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmployerJobsApi, employerJobError, employerJobInput } from '../api/employerJobs.ts';

test('maps the current employer form to the Web create-job DTO without claiming unsupported fields', () => {
  assert.deepEqual(employerJobInput({
    title: 'Backend Intern', description: 'Build and test API services.', type: 'Thực tập', model: 'Remote',
    location: 'Ho Chi Minh City', minimum: '8000000', maximum: '12000000', skills: 'TypeScript, NestJS', softSkills: 'Communication',
  }), {
    title: 'Backend Intern', description: 'Build and test API services.', employmentType: 'Internship',
    salary: '8000000 - 12000000 VND/tháng', requirements: 'TypeScript, NestJS\nKỹ năng mềm: Communication',
    location: 'Ho Chi Minh City', workMode: 'REMOTE',
  });
});

test('employer job adapter uses owned list, create, update and submit endpoints', async () => {
  const calls = [];
  const client = { request: async (path, options = {}) => { calls.push({ path, options }); return { id: 'job-1', status: 'DRAFT' }; } };
  const api = createEmployerJobsApi(client);
  const input = employerJobInput({ title: 'Backend Intern', description: 'Build and test API services.', type: 'Thực tập', model: 'Hybrid', location: 'HCMC', minimum: '', maximum: '', skills: '', softSkills: '' });
  await api.list('token');
  await api.createDraft('token', input);
  await api.updateDraft('token', 'job-1', input);
  await api.submitForApproval('token', 'job-1');
  assert.deepEqual(calls.map(call => [call.path, call.options.method ?? 'GET']), [
    ['/jobs/my?page=1&pageSize=20', 'GET'], ['/jobs', 'POST'], ['/jobs/job-1', 'PATCH'], ['/jobs/job-1/submit-approval', 'POST'],
  ]);
  assert.equal(calls.every(call => call.options.accessToken === 'token'), true);
});

test('company verification errors explain why the job remains a draft', () => {
  assert.match(employerJobError('COMPANY_NOT_VERIFIED'), /Admin xác minh/);
});
