import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jobDetailOrigin } from '../jobNavigation.ts';

test('job detail returns to the list that opened the selected job', () => {
  for (const page of ['jobs-home', 'jobs-results', 'company-detail', 'jobs-recommended', 'jobs-saved']) {
    assert.equal(jobDetailOrigin(page, 'jobs-results'), page);
  }
});

test('nested screens do not replace the original list context', () => {
  for (const page of ['job-detail', 'save-confirmation', 'apply-step', 'compare-skills']) {
    assert.equal(jobDetailOrigin(page, 'jobs-saved'), 'jobs-saved');
  }
});
