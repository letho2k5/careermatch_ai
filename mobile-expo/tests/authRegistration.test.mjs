import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAuthApi, registerAndRequestVerification } from '../api/auth.ts';

const account = { id: 'user-1', email: 'student@example.test', role: 'STUDENT', status: 'PENDING_VERIFICATION', emailVerified: null };

test('registration requests the first verification email after creating the account', async () => {
  const calls = [];
  const auth = createAuthApi({ request: async (path, options) => {
    calls.push({ path, options });
    return path === '/auth/register' ? account : undefined;
  } });
  const result = await registerAndRequestVerification(auth, { fullName: 'Student', email: ' STUDENT@Example.Test ', password: 'safe', role: 'STUDENT' });
  assert.equal(result.account.id, 'user-1');
  assert.equal(result.verificationSent, true);
  assert.deepEqual(calls.map(call => call.path), ['/auth/register', '/auth/resend-verification']);
  assert.deepEqual(calls[1].options.body, { email: 'student@example.test' });
});

test('mail failure preserves successful registration and does not repeat account creation', async () => {
  const calls = [];
  const auth = createAuthApi({ request: async path => {
    calls.push(path);
    if (path === '/auth/resend-verification') throw new Error('SMTP unavailable');
    return account;
  } });
  const result = await registerAndRequestVerification(auth, { fullName: 'Student', email: account.email, password: 'safe', role: 'STUDENT' });
  assert.equal(result.account.id, 'user-1');
  assert.equal(result.verificationSent, false);
  assert.deepEqual(calls, ['/auth/register', '/auth/resend-verification']);
});

test('registration failure never requests a verification email', async () => {
  const calls = [];
  const auth = createAuthApi({ request: async path => {
    calls.push(path);
    throw new Error('Email already exists');
  } });
  await assert.rejects(registerAndRequestVerification(auth, { fullName: 'Student', email: account.email, password: 'safe', role: 'STUDENT' }));
  assert.deepEqual(calls, ['/auth/register']);
});
