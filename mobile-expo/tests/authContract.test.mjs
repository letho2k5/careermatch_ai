import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthApi } from '../api/auth.ts';

test('mobile auth uses the Web native token contract', async () => {
  const calls = [];
  const api = createAuthApi({ request: async (path, options) => { calls.push({ path, options }); return {}; } });
  await api.login(' Student@Example.com ', 'sample-password');
  await api.refresh('refresh-token');
  await api.me('access-token');
  await api.logout('refresh-token');
  await api.resendVerification(' STUDENT@Example.com ');
  await api.requestPasswordReset(' STUDENT@Example.com ');
  await api.verifyEmail('opaque-verify-token');
  await api.resetPassword('opaque-reset-token', 'NewPassword123');
  assert.deepEqual(calls, [
    { path: '/auth/mobile/login', options: { method: 'POST', body: { email: 'student@example.com', password: 'sample-password' } } },
    { path: '/auth/mobile/refresh', options: { method: 'POST', body: { refreshToken: 'refresh-token' } } },
    { path: '/auth/me', options: { accessToken: 'access-token' } },
    { path: '/auth/mobile/logout', options: { method: 'POST', body: { refreshToken: 'refresh-token' } } },
    { path: '/auth/resend-verification', options: { method: 'POST', body: { email: 'student@example.com' } } },
    { path: '/auth/forgot-password', options: { method: 'POST', body: { email: 'student@example.com' } } },
    { path: '/auth/verify-email', options: { method: 'POST', body: { token: 'opaque-verify-token' } } },
    { path: '/auth/reset-password', options: { method: 'POST', body: { token: 'opaque-reset-token', newPassword: 'NewPassword123' } } },
  ]);
});

test('registration passes only Web registration fields', async () => {
  let call;
  const api = createAuthApi({ request: async (path, options) => { call = { path, options }; return {}; } });
  await api.register(' Student ', ' STUDENT@example.com ', 'sample-password', 'STUDENT');
  assert.deepEqual(call, { path: '/auth/register', options: { method: 'POST', body: { fullName: 'Student', email: 'student@example.com', password: 'sample-password', role: 'STUDENT' } } });
});
