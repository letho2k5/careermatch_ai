import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('job session belongs to the student flow and is passed to jobs', () => {
  const student = readFileSync(new URL('../Student.tsx', import.meta.url), 'utf8');
  const jobs = readFileSync(new URL('../Jobs.tsx', import.meta.url), 'utf8');
  assert.match(student, /const jobsSession=useJobsSession\(\)/);
  assert.match(student, /<Jobs session=\{jobsSession\}/);
  assert.match(jobs, /export function useJobsSession\(\)/);
  assert.match(jobs, /\{query,setQuery,submitted,setSubmitted,selectedId,setSelectedId/);
});
