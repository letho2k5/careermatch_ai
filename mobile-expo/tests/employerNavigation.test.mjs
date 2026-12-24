import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('dashboard demo candidate actions carry the selected ID to detail and invitation', () => {
  const source = readFileSync(new URL('../Employer.tsx', import.meta.url), 'utf8');
  assert.match(source, /setSelectedCandidate\(candidate\.id\); navigate\('employer-candidate-detail'\)/);
  assert.match(source, /setSelectedCandidate\(candidate\.id\); navigate\('employer-interview-invite'\)/);
});

test('saved employer job draft opens its detail page', () => {
  const source = readFileSync(new URL('../EmployerJobs.tsx', import.meta.url), 'utf8');
  assert.match(source, /setDraft\(savedDraft\); navigate\('employer-job-detail'\)/);
});
