import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loginErrorMessage } from '../api/loginErrors.ts';

test('login failures provide actionable categories without echoing input', () => {
  assert.match(loginErrorMessage({ kind: 'network' }), /không kết nối/);
  assert.match(loginErrorMessage({ kind: 'configuration' }), /cấu hình/);
  assert.match(loginErrorMessage({ code: 'EMAIL_NOT_VERIFIED' }), /chưa được xác minh/);
  assert.match(loginErrorMessage({ code: 'INVALID_CREDENTIALS' }), /không đúng/);
  assert.match(loginErrorMessage({ code: 'VALIDATION_ERROR' }), /12 đến 128/);
  assert.doesNotMatch(loginErrorMessage({ message: 'secret-password' }), /secret-password/);
});
