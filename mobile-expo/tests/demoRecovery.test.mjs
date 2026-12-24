import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validRecoveryEmail } from '../recoveryValidation.ts';

test('demo recovery checks email syntax without claiming account verification', () => {
  assert.equal(validRecoveryEmail(' test@example.com '), true);
  for (const value of ['', 'bad', 'name@', 'name@example', 'a b@example.com']) {
    assert.equal(validRecoveryEmail(value), false);
  }
});
