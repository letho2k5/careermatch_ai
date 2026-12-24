import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roleDestination } from '../roleNavigation.ts';

test('ST-05 role choices lead to their prototype destinations', () => {
  assert.equal(roleDestination(0), 'signup');
  assert.equal(roleDestination(1), 'employer-login');
  assert.equal(roleDestination(2), 'admin-login');
});

test('unknown role does not navigate to an unrelated screen', () => {
  assert.equal(roleDestination(-1), null);
  assert.equal(roleDestination(3), null);
});
