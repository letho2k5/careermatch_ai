import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cvEntryOrigin } from '../studentNavigation.ts';

test('CV back returns to the screen from which it was opened', () => {
  assert.equal(cvEntryOrigin('student-home', 'experience'), 'student-home');
  assert.equal(cvEntryOrigin('jobs-search', 'student-home'), 'jobs-search');
  assert.equal(cvEntryOrigin('experience', 'jobs-search'), 'experience');
});

test('CV steps do not overwrite the entry screen', () => {
  for (const page of ['cv-upload', 'cv-progress', 'cv-result', 'cv-skills']) {
    assert.equal(cvEntryOrigin(page, 'jobs-search'), 'jobs-search');
  }
});
