import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, createApiClient } from '../api/client.ts';

test('sends JSON and bearer tokens only to the configured API', async () => {
  let call;
  const client = createApiClient('https://example.invalid/api/v1/', async (...args) => {
    call = args;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  });
  assert.deepEqual(await client.request('/auth/me', { accessToken: 'test-token' }), { ok: true });
  assert.equal(call[0], 'https://example.invalid/api/v1/auth/me');
  assert.equal(call[1].headers.Authorization, 'Bearer test-token');
});

test('handles missing configuration and preserves only safe server error codes', async () => {
  await assert.rejects(createApiClient(undefined).request('/health'), error => error instanceof ApiError && error.kind === 'configuration');
  await assert.rejects(createApiClient('http://example.invalid/api/v1').request('/health'), error => error instanceof ApiError && error.kind === 'configuration');
  const client = createApiClient('https://example.invalid/api/v1', async () => new Response('{"code":"FORBIDDEN"}', { status: 403 }));
  await assert.rejects(client.request('/auth/me'), error => error.kind === 'http' && error.status === 403 && error.code === 'FORBIDDEN');
  await assert.rejects(client.request('//other-host'), error => error.kind === 'configuration');
});

test('handles empty responses and timeouts', async () => {
  const empty = createApiClient('https://example.invalid/api/v1', async () => new Response(null, { status: 204 }));
  assert.equal(await empty.request('/auth/mobile/logout', { method: 'POST' }), undefined);
  const delayed = createApiClient('https://example.invalid/api/v1', async (_, options) => new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted')))));
  await assert.rejects(delayed.request('/health', { timeoutMs: 1 }), error => error.kind === 'timeout');
});
