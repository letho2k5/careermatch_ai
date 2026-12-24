import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyDemoUserFlags, updateDemoUserFlags } from '../adminDemoUsers.ts';

test('demo user actions update only their own in-memory markers', () => {
  const tagged = updateDemoUserFlags(emptyDemoUserFlags, 'toggle-tag');
  const warned = updateDemoUserFlags(tagged, 'add-warning');
  const suspended = updateDemoUserFlags(warned, 'toggle-suspension');
  assert.deepEqual(suspended, { tagged: true, suspended: true, warnings: 1 });
  assert.equal(updateDemoUserFlags(suspended, 'toggle-suspension').suspended, false);
  assert.deepEqual(emptyDemoUserFlags, { tagged: false, suspended: false, warnings: 0 });
});
