import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('dashboard notification control is wired to the admin notification page', () => {
  const source = readFileSync(new URL('../Admin.tsx', import.meta.url), 'utf8');
  assert.match(source, /accessibilityLabel="Thông báo quản trị" onPress=\{onNotifications\}/);
  assert.match(source, /onNotifications=\{\(\) => navigate\('admin-notifications'\)\}/);
});

test('report, notification, and settings state lives above the AdminMore screen switch', () => {
  const source = readFileSync(new URL('../Admin.tsx', import.meta.url), 'utf8');
  assert.match(source, /reportStates=\{demoReportStates\} setReportStates=\{setDemoReportStates\}/);
  assert.match(source, /read=\{readNotifications\} setRead=\{setReadNotifications\}/);
  assert.match(source, /settings=\{demoSettings\} setSettings=\{setDemoSettings\}/);
});
