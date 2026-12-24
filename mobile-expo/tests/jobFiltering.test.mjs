import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesDemoFilters } from '../jobFiltering.ts';

const job = { skills: ['Python', 'Docker'], salary: '8,5 - 12 triệu/tháng', location: 'Quận 7, TP.HCM' };
const defaults = { minimumMatch: 0, minimumSalary: 0, location: 'Tất cả' };

test('matches skill names, sample salary range, and location together', () => {
  assert.equal(matchesDemoFilters(job, ['python'], { minimumMatch: 50, minimumSalary: 10, location: 'Quan 7' }), true);
  assert.equal(matchesDemoFilters(job, ['python'], { ...defaults, minimumMatch: 75 }), false);
  assert.equal(matchesDemoFilters(job, ['python'], { ...defaults, minimumSalary: 15 }), false);
  assert.equal(matchesDemoFilters(job, ['python'], { ...defaults, location: 'Quận 1' }), false);
});

test('missing salary or skills never become a positive result', () => {
  assert.equal(matchesDemoFilters({ ...job, skills: [] }, [], { ...defaults, minimumMatch: 60 }), false);
  assert.equal(matchesDemoFilters({ ...job, salary: 'Thỏa thuận' }, [], { ...defaults, minimumSalary: 5 }), false);
  assert.equal(matchesDemoFilters(job, [], defaults), true);
});
