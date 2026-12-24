import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from '../api/session.ts';

test('rotated tokens are serialized and logout revokes the latest token', async () => {
  let stored = null;
  const seen = [];
  const user = { id: '1', email: 's@example.com', role: 'STUDENT', status: 'ACTIVE', emailVerified: null };
  const storage = { get: async () => stored, set: async token => { stored = token; }, clear: async () => { stored = null; } };
  const auth = {
    login: async () => ({ user, accessToken: 'a1', refreshToken: 'r1' }),
    refresh: async token => { seen.push(token); return { accessToken: 'a2', refreshToken: 'r2' }; },
    me: async () => user,
    logout: async token => { seen.push(token); },
  };
  const session = createSession(auth, storage);
  await session.login('s@example.com', 'password');
  await Promise.all([session.restore(), session.logout()]);
  assert.deepEqual(seen, ['r1', 'r2']);
  assert.equal(stored, null);
  assert.equal(session.current(), null);
});

test('a failed logout clears local tokens but propagates the server error', async () => {
  let stored = 'r';
  const session = createSession({ logout: async () => { throw new Error('offline'); } }, {
    get: async () => stored, set: async token => { stored = token; }, clear: async () => { stored = null; },
  });
  await assert.rejects(session.logout(), /offline/);
  assert.equal(stored, null);
});

test('login without remember keeps refresh token only in memory', async () => {
  let stored = 'old-token';
  let revoked;
  const user = { id: '1', email: 's@example.com', role: 'STUDENT', status: 'ACTIVE', emailVerified: null };
  const session = createSession({
    login: async () => ({ user, accessToken: 'a', refreshToken: 'r' }),
    logout: async token => { revoked = token; },
  }, { get: async () => stored, set: async token => { stored = token; }, clear: async () => { stored = null; } });
  await session.login('s@example.com', 'password', false);
  assert.equal(stored, null);
  await session.logout();
  assert.equal(revoked, 'r');
});

test('revoked refresh token clears local session while temporary failures preserve it', async () => {
  let stored = null;
  const user = { id: '1', email: 's@example.com', role: 'STUDENT', status: 'ACTIVE', emailVerified: null };
  const storage = { get: async () => stored, set: async token => { stored = token; }, clear: async () => { stored = null; } };
  let refreshError = null;
  const session = createSession({
    login: async () => ({ user, accessToken: 'a1', refreshToken: 'r1' }),
    refresh: async () => {
      if (refreshError) throw refreshError;
      return { accessToken: 'a2', refreshToken: 'r2' };
    },
    me: async () => user,
  }, storage);

  await session.login('s@example.com', 'password');
  refreshError = Object.assign(new Error('temporarily unavailable'), { status: 503 });
  await assert.rejects(session.restore(), /temporarily unavailable/);
  assert.equal(stored, 'r1');
  assert.equal(session.current().accessToken, 'a1');

  refreshError = Object.assign(new Error('refresh token expired'), { status: 401 });
  await assert.rejects(session.restore(), /refresh token expired/);
  assert.equal(stored, null);
  assert.equal(session.current(), null);
});
