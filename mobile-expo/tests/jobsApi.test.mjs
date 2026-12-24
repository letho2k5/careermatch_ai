import { test } from 'node:test';
import assert from 'node:assert/strict';
import { companyJobToJob, createJobsApi, jobToApplicationRef, jobToCard } from '../api/jobs.ts';

test('job search encodes query and saved-job mutations use the Web contract', async () => {
  const calls = [];
  const jobs = createJobsApi({ request: async (path, options) => { calls.push({ path, options }); return {}; } });
  await jobs.search({ search: ' C++ ', workMode: 'HYBRID', page: 2 });
  await jobs.detail('job-id');
  await jobs.company('company-id');
  await jobs.save('job-id', 'token');
  await jobs.unsave('job-id', 'token');
  await jobs.saved('token', 2);
  await jobs.savedStatus('job-id', 'token');
  assert.equal(calls[0].path, '/jobs?search=C%2B%2B&workMode=HYBRID&page=2');
  assert.equal(calls[1].path, '/jobs/job-id');
  assert.equal(calls[2].path, '/companies/company-id');
  assert.deepEqual(calls[3], { path: '/jobs/job-id/save', options: { method: 'POST', accessToken: 'token' } });
  assert.deepEqual(calls[4], { path: '/jobs/job-id/save', options: { method: 'DELETE', accessToken: 'token' } });
  assert.deepEqual(calls[5], { path: '/jobs/saved?page=2&pageSize=20', options: { accessToken: 'token' } });
  assert.deepEqual(calls[6], { path: '/jobs/job-id/save-status', options: { accessToken: 'token' } });
});

test('company job mapping keeps public company and job data explicit', () => {
  const mapped = companyJobToJob({ id: 'job-1', title: 'Engineer', description: 'Build', location: null, workMode: 'REMOTE', skills: [] }, {
    id: 'company-1', name: 'Company', tagline: null, description: 'About', website: null, location: null,
    address: null, industry: null, companySize: null, foundedYear: null, verificationStatus: 'PENDING',
    verifiedAt: null, jobs: [], _count: { jobs: 1 },
  });
  assert.equal(mapped.id, 'job-1');
  assert.equal(mapped.company.name, 'Company');
  assert.equal(mapped.salary, null);
});

test('job mapping uses actual fields and leaves missing data explicit', () => {
  const card = jobToCard({ id: '1', title: 'Engineer', company: { name: 'Company', location: null }, location: null, salary: null, employmentType: null, workMode: 'HYBRID', skills: [{ skill: { name: 'Python' } }] });
  assert.equal(card.company, 'Company');
  assert.equal(card.mode, 'Hybrid');
  assert.equal(card.salary, 'Chưa cập nhật');
  assert.deepEqual(card.skills, ['Python']);
});

test('live job detail maps to the existing application flow without demo fallback', () => {
  const applicationJob = jobToApplicationRef({
    id: 'web-job-42', title: 'Backend Intern', description: 'Build APIs', salary: '8-10 million',
    employmentType: 'INTERNSHIP', location: 'HCMC', workMode: 'HYBRID', requirements: null, benefits: null,
    company: { id: 'company-2', name: 'Example Co', location: null, logoUrl: null }, skills: [],
  });
  assert.deepEqual(applicationJob, { id: 'web-job-42', title: 'Backend Intern', company: 'Example Co', salary: '8-10 million' });
});
