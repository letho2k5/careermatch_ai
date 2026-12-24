import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStudentProfileApi } from '../api/studentProfile.ts';

test('profile operations use Web paths, authorization and optimistic version', async () => {
  const calls = [];
  const api = createStudentProfileApi({ request: async (path, options) => { calls.push({ path, options }); return {}; } });
  await api.get('access');
  await api.update('access', 3, { fullName: 'Example' });
  await api.replaceSkills('access', 4, [{ skillId: 'skill-id', level: 2 }]);
  assert.deepEqual(calls, [
    { path: '/students/me/profile', options: { accessToken: 'access' } },
    { path: '/students/me/profile', options: { method: 'PATCH', accessToken: 'access', body: { fullName: 'Example', expectedVersion: 3 } } },
    { path: '/students/me/skills', options: { method: 'PUT', accessToken: 'access', body: { expectedVersion: 4, skills: [{ skillId: 'skill-id', level: 2 }] } } },
  ]);
});
