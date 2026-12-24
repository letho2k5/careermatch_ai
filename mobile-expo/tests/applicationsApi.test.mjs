import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applicationErrorMessage, createApplicationsApi } from '../api/applications.ts';

test('application API follows student routes and submits only supported fields', async () => {
  const calls = [];
  const api = createApplicationsApi({ request: async (path, options) => { calls.push({ path, options }); return {}; } });
  await api.list('token');
  await api.detail('token', 'app/id');
  await api.apply('token', { jobId: 'job/id', cvId: 'cv-id', coverLetter: '  I am interested.  ' });
  await api.withdraw('token', 'app-id', 'I accepted another offer.');
  await api.acceptInterview('token', 'interview/id');
  await api.declineInterview('token', 'interview/id', 'Please suggest Friday afternoon.');
  assert.deepEqual(calls, [
    { path: '/applications/my?page=1&pageSize=20', options: { accessToken: 'token' } },
    { path: '/applications/app%2Fid', options: { accessToken: 'token' } },
    { path: '/applications/jobs/job%2Fid/apply', options: { method: 'POST', accessToken: 'token', body: { cvId: 'cv-id', coverLetter: 'I am interested.' } } },
    { path: '/applications/app-id/withdraw', options: { method: 'POST', accessToken: 'token', body: { reason: 'I accepted another offer.' } } },
    { path: '/interviews/interview%2Fid/accept', options: { method: 'POST', accessToken: 'token' } },
    { path: '/interviews/interview%2Fid/decline', options: { method: 'POST', accessToken: 'token', body: { reason: 'Please suggest Friday afternoon.' } } },
  ]);
});

test('application errors distinguish duplicate, unavailable job and invalid CV', () => {
  assert.match(applicationErrorMessage('APPLICATION_ALREADY_EXISTS'), /đã nộp/i);
  assert.match(applicationErrorMessage('JOB_NOT_ACCEPTING_APPLICATIONS'), /không nhận/i);
  assert.match(applicationErrorMessage('INVALID_CV_ATTACHMENT'), /CV không thuộc/i);
});
