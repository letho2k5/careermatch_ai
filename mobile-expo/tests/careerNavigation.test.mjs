import { test } from 'node:test';
import assert from 'node:assert/strict';
import { privacyOrigin } from '../careerNavigation.ts';

test('privacy returns to the actual entry screen regardless of prior answers', () => {
  assert.equal(privacyOrigin('career-home', 'interview-feedback'), 'career-home');
  assert.equal(privacyOrigin('career-interview', 'career-home'), 'career-interview');
  assert.equal(privacyOrigin('interview-feedback', 'career-home'), 'interview-feedback');
});

test('reopening privacy preserves the prior entry screen', () => {
  assert.equal(privacyOrigin('career-privacy', 'career-home'), 'career-home');
});
