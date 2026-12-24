import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEmailAuthLink } from '../api/authDeepLink.ts';

test('parses an Expo Go email verification link without exposing token fields', () => {
  assert.deepEqual(
    parseEmailAuthLink('exp://172.26.77.30:8081/--/auth/verify-email?token=opaque%2Fverify'),
    { action: 'verify', token: 'opaque/verify' },
  );
});

test('parses custom app reset links and URL-fragment token links', () => {
  assert.deepEqual(
    parseEmailAuthLink('careermatchai://auth/reset-password?token=reset-token'),
    { action: 'reset', token: 'reset-token' },
  );
  assert.deepEqual(
    parseEmailAuthLink('https://example.test/auth/verify-email#/?token=fragment-token'),
    { action: 'verify', token: 'fragment-token' },
  );
});

test('parses the verification and recovery fragments sent by the Web backend', () => {
  assert.deepEqual(
    parseEmailAuthLink('https://careermatch.example/verify-email#token=verify_opaque-123'),
    { action: 'verify', token: 'verify_opaque-123' },
  );
  assert.deepEqual(
    parseEmailAuthLink('https://careermatch.example/reset-password?workspace=student#token=reset_opaque-123'),
    { action: 'reset', token: 'reset_opaque-123' },
  );
});

test('ignores unrelated, incomplete, and oversized links', () => {
  assert.equal(parseEmailAuthLink('https://example.test/jobs?token=not-auth'), null);
  assert.equal(parseEmailAuthLink('careermatchai://auth/reset-password'), null);
  assert.equal(parseEmailAuthLink(`https://example.test/auth/verify?token=${'x'.repeat(2049)}`), null);
});
