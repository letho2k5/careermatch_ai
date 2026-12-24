import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('dashboard opens the real employer application list instead of demo candidates', () => {
  const source = readFileSync(new URL('../Employer.tsx', import.meta.url), 'utf8');
  assert.match(source, /Mở danh sách hồ sơ.*navigate\('employer-candidates'\)/s);
  assert.match(source, /EmployerApplications page=\{page\}/);
});

test('saved employer job draft opens its detail page only after the API save succeeds', () => {
  const source = readFileSync(new URL('../EmployerJobs.tsx', import.meta.url), 'utf8');
  assert.match(source, /const result = await persistDraft\(\); if \(result\) \{ setListRevision\(value => value \+ 1\); navigate\('employer-job-detail'\); \}/);
});
