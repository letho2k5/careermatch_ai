import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidAccountPassword } from '../api/passwordPolicy.ts';

test('registration and recovery accept the Web API password length boundaries', () => {
  assert.equal(isValidAccountPassword('a'.repeat(11)), false);
  assert.equal(isValidAccountPassword('a'.repeat(12)), true);
  assert.equal(isValidAccountPassword('a'.repeat(128)), true);
  assert.equal(isValidAccountPassword('a'.repeat(129)), false);
});
