import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecommendationsApi } from '../api/recommendations.ts';

test('recommendations use the authenticated Web ranking contract', async () => {
  const calls = [];
  const page = { data: [], meta: { page: 2, pageSize: 7, total: 0, totalPages: 0 }, profileStatus: 'SKILLS_MISSING' };
  const api = createRecommendationsApi({ request: async (...args) => { calls.push(args); return page; } });
  assert.equal(await api.list('access-token', 2, 7), page);
  assert.deepEqual(calls, [['/students/me/recommendations?page=2&pageSize=7', { accessToken: 'access-token' }]]);
});

test('recommendation contract preserves score provenance and unavailable status', async () => {
  const item = { id: 'job-id', rank: 1, match: { calculationStatus: 'UNAVAILABLE', requirementsSource: 'NONE', errorCode: 'NO_REQUIREMENTS', score: null, skillScore: null, semanticScore: null, matchedSkills: [], missingSkills: [], explanation: 'No score', engineVersion: 'v1', advisoryOnly: true } };
  const api = createRecommendationsApi({ request: async () => ({ data: [item], meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 }, profileStatus: 'READY' }) });
  const result = await api.list('access-token');
  assert.equal(result.data[0].match.score, null);
  assert.equal(result.data[0].match.calculationStatus, 'UNAVAILABLE');
  assert.equal(result.data[0].match.advisoryOnly, true);
});
