import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCvsApi, isCvPending } from '../api/cvs.ts';

test('CV operations use owned Web endpoints and explicit AI consent', async () => {
  const calls = [];
  const api = createCvsApi({ request: async (path, options) => { calls.push({ path, options }); return path.includes('?page=') ? { items: [], page: 2, pageSize: 20, total: 0 } : {}; } });
  await api.list('access', 2);
  await api.startAnalysis('access', 'cv-id', true);
  await api.analysis('access', 'cv-id', 'analysis-id');
  assert.deepEqual(calls, [
    { path: '/students/me/cvs?page=2&pageSize=20', options: { accessToken: 'access' } },
    { path: '/students/me/cvs/cv-id/analyses', options: { method: 'POST', accessToken: 'access', body: { consentToExternalProcessing: true } } },
    { path: '/students/me/cvs/cv-id/analyses/analysis-id', options: { accessToken: 'access' } },
  ]);
});

test('CV list maps the shared Web items envelope and rejects malformed responses', async () => {
  const cv = { id: 'cv-1', originalName: 'CV.pdf', sizeBytes: 100 };
  const api = createCvsApi({ request: async () => ({ items: [cv], page: 2, pageSize: 20, total: 21 }) });
  assert.deepEqual(await api.list('access', 2), { data: [cv], page: 2, pageSize: 20, total: 21 });
  const broken = createCvsApi({ request: async () => ({ page: 1, pageSize: 20, total: 0 }) });
  await assert.rejects(broken.list('access'), /Không thể đọc danh sách CV/);
});

test('CV upload sends a native file descriptor as multipart without a JSON wrapper', async () => {
  let call;
  const previous = globalThis.FormData;
  class NativeFormDataMock {
    values = new Map();
    append(name, value) { this.values.set(name, value); }
    get(name) { return this.values.get(name); }
  }
  globalThis.FormData = NativeFormDataMock;
  try {
    const api = createCvsApi({ request: async (path, options) => { call = { path, options }; return { id: 'cv-1' }; } });
    await api.upload('access', 'file:///cache/resume.pdf', 'resume.pdf', 'application/pdf');
    assert.equal(call.path, '/students/me/cvs');
    assert.equal(call.options.method, 'POST');
    assert.equal(call.options.accessToken, 'access');
    assert.ok(call.options.body instanceof NativeFormDataMock);
    assert.deepEqual(call.options.body.get('file'), {
      uri: 'file:///cache/resume.pdf', name: 'resume.pdf', type: 'application/pdf',
    });
  } finally {
    globalThis.FormData = previous;
  }
});

test('CV analysis polling stops only at terminal states', () => {
  assert.equal(isCvPending({ status: 'QUEUED' }), true);
  assert.equal(isCvPending({ status: 'PROCESSING' }), true);
  assert.equal(isCvPending({ status: 'COMPLETED' }), false);
  assert.equal(isCvPending({ status: 'FAILED' }), false);
});
