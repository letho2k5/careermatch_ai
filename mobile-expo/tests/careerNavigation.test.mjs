import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessmentOrigin, interviewOrigin, privacyOrigin } from '../careerNavigation.ts';

test('privacy returns to the actual entry screen regardless of prior answers', () => {
  assert.equal(privacyOrigin('career-home', 'interview-feedback'), 'career-home');
  assert.equal(privacyOrigin('career-interview', 'career-home'), 'career-interview');
  assert.equal(privacyOrigin('interview-feedback', 'career-home'), 'interview-feedback');
});

test('reopening privacy preserves the prior entry screen', () => {
  assert.equal(privacyOrigin('career-privacy', 'career-home'), 'career-home');
});

test('assessment and interview return to their actual entry screens', () => {
  assert.equal(assessmentOrigin('career-home', 'career-progress'), 'career-home');
  assert.equal(assessmentOrigin('career-progress', 'career-home'), 'career-progress');
  assert.equal(assessmentOrigin('assessment-question', 'career-home'), 'career-home');
  assert.equal(interviewOrigin('assessment-result', 'career-home'), 'assessment-result');
  assert.equal(interviewOrigin('interview-feedback', 'assessment-result'), 'assessment-result');
});
