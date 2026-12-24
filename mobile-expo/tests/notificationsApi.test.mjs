import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNotificationsApi, notificationDestination } from '../api/notifications.ts';

test('notifications use authenticated Web list, unread and read endpoints', async () => {
  const calls = [];
  const api = createNotificationsApi({ request: async (path, options) => { calls.push({ path, options }); return {}; } });
  await api.list('token', 2, 10);
  await api.unreadCount('token');
  await api.markRead('token', 'notice/id');
  await api.markAllRead('token');
  assert.deepEqual(calls, [
    { path: '/notifications?page=2&limit=10', options: { accessToken: 'token' } },
    { path: '/notifications/unread-count', options: { accessToken: 'token' } },
    { path: '/notifications/notice%2Fid/read', options: { method: 'PATCH', accessToken: 'token' } },
    { path: '/notifications/read-all', options: { method: 'PATCH', accessToken: 'token' } },
  ]);
});

test('notification destinations only accept supported existing job or application IDs', () => {
  assert.deepEqual(notificationDestination({ jobId: 'job' }), { kind: 'job', id: 'job' });
  assert.deepEqual(notificationDestination({ applicationId: 'app', jobId: 'job' }), { kind: 'application', id: 'app' });
  assert.equal(notificationDestination({ url: '/unexpected' }), null);
  assert.equal(notificationDestination(null), null);
});
