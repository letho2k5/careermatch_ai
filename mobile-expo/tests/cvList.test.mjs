import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCvListLoader } from '../api/cvList.ts';

test('CV list loads subsequent pages without duplicating records', async () => {
  const calls = [];
  let state;
  const loader = createCvListLoader(async page => {
    calls.push(page);
    return page === 1
      ? { data: [{ id: 'a' }, { id: 'b' }], page: 1, pageSize: 2, total: 3 }
      : { data: [{ id: 'b', name: 'new' }, { id: 'c' }], page: 2, pageSize: 2, total: 3 };
  }, next => { state = next; });
  await loader.refresh();
  await loader.more();
  await loader.more();
  assert.deepEqual(calls, [1, 2]);
  assert.deepEqual(state.data, [{ id: 'a' }, { id: 'b', name: 'new' }, { id: 'c' }]);
  assert.equal(state.loading, false);
  assert.equal(state.total, 3);
});

test('a failed next page keeps prior items and retry requests the same page', async () => {
  const calls = [];
  let state;
  let fail = true;
  const loader = createCvListLoader(async page => {
    calls.push(page);
    if (page === 2 && fail) { fail = false; throw new Error('Offline'); }
    return { data: [{ id: String(page) }], page, pageSize: 1, total: 2 };
  }, next => { state = next; });
  await loader.refresh();
  await loader.more();
  assert.equal(state.error, 'Offline');
  assert.deepEqual(state.data, [{ id: '1' }]);
  await loader.retry();
  assert.equal(state.error, '');
  assert.deepEqual(state.data, [{ id: '1' }, { id: '2' }]);
  assert.deepEqual(calls, [1, 2, 2]);
});

test('initial failure remains an error until a successful retry', async () => {
  let attempts = 0;
  let state;
  const loader = createCvListLoader(async page => {
    attempts++;
    if (attempts === 1) throw new Error('Offline');
    return { data: [], page, pageSize: 20, total: 0 };
  }, next => { state = next; });
  await loader.refresh();
  assert.equal(state.error, 'Offline');
  assert.equal(state.page, 0);
  await loader.retry();
  assert.equal(state.error, '');
  assert.equal(state.page, 1);
  assert.equal(attempts, 2);
});

test('duplicate loads and responses after leaving do not update the list', async () => {
  let resolve;
  let calls = 0;
  const updates = [];
  const request = new Promise(done => { resolve = done; });
  const loader = createCvListLoader(() => { calls++; return request; }, state => updates.push(state));
  const loading = loader.refresh();
  await loader.refresh();
  assert.equal(calls, 1);
  loader.dispose();
  resolve({ data: [{ id: 'late' }], page: 1, pageSize: 20, total: 1 });
  await loading;
  assert.equal(updates.length, 1);
  assert.equal(updates[0].loading, true);
});
