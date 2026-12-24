import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCvActionGate, createCvConfirmation, openExistingCvAnalysis, runCvSubmission } from '../api/cvFlow.ts';

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

test('duplicate callbacks from a confirmation dialog submit only once', () => {
  const effects = [];
  const dialog = createCvConfirmation(value => effects.push(value), () => effects.push('cancel'));
  dialog.confirm(true);
  dialog.confirm(true);
  dialog.cancel();
  assert.deepEqual(effects, [true]);
  const cancelled = createCvConfirmation(value => effects.push(value), () => effects.push('cancel'));
  cancelled.cancel();
  cancelled.confirm(false);
  assert.deepEqual(effects, [true, 'cancel']);
});

test('one CV operation holds the gate until it finishes', async () => {
  const gate = createCvActionGate();
  const pendingUpload = deferred();
  let uploads = 0;
  let analyses = 0;
  assert.equal(gate.begin(), true);
  assert.equal(gate.isBusy(), true);
  const submission = runCvSubmission({
    selectedCv: null, consent: true, isActive: gate.isActive,
    upload: () => { uploads++; return pendingUpload.promise; },
    startAnalysis: async id => { analyses++; return { id: `analysis-${id}` }; },
    onUploaded: () => {}, onStored: () => {}, onAnalysis: () => {},
  }).finally(gate.release);
  assert.equal(gate.begin(), false);
  pendingUpload.resolve({ id: 'cv-1', originalName: 'cv.pdf' });
  await submission;
  assert.equal(uploads, 1);
  assert.equal(analyses, 1);
  assert.equal(gate.isBusy(), false);
  assert.equal(gate.begin(), true);
});

test('leaving while upload is pending does not update UI or start analysis', async () => {
  const gate = createCvActionGate();
  const pendingUpload = deferred();
  const effects = [];
  assert.equal(gate.begin(), true);
  const submission = runCvSubmission({
    selectedCv: null, consent: true, isActive: gate.isActive,
    upload: () => pendingUpload.promise,
    startAnalysis: async () => { effects.push('analysis'); return {}; },
    onUploaded: () => effects.push('selection'),
    onStored: () => effects.push('stored'),
    onAnalysis: () => effects.push('navigation'),
  }).finally(gate.release);
  gate.dispose();
  pendingUpload.resolve({ id: 'cv-1' });
  await submission;
  assert.deepEqual(effects, []);
  assert.equal(gate.begin(), false);
});

test('leaving while analysis is pending prevents stale navigation', async () => {
  const gate = createCvActionGate();
  const pendingAnalysis = deferred();
  const effects = [];
  assert.equal(gate.begin(), true);
  const submission = runCvSubmission({
    selectedCv: { id: 'cv-1' }, consent: true, isActive: gate.isActive,
    upload: async () => { throw new Error('existing CV must not upload'); },
    startAnalysis: () => pendingAnalysis.promise,
    onUploaded: () => effects.push('selection'),
    onStored: () => effects.push('stored'),
    onAnalysis: () => effects.push('navigation'),
  }).finally(gate.release);
  gate.dispose();
  pendingAnalysis.resolve({ id: 'analysis-1' });
  await submission;
  assert.deepEqual(effects, []);
});

test('opening existing CV analysis reads its latest ID and routes by server status', async () => {
  const calls = [];
  const cv = { id: 'cv-1', latestAnalysis: { id: 'analysis-1' } };
  for (const [status, target] of [['COMPLETED', 'cv-result'], ['FAILED', 'cv-result'], ['QUEUED', 'cv-progress'], ['PROCESSING', 'cv-progress']]) {
    await openExistingCvAnalysis({
      cv, isActive: () => true,
      getAnalysis: async (cvId, analysisId) => { calls.push([cvId, analysisId]); return { id: analysisId, status }; },
      onLoaded: (analysis, actualTarget) => { assert.equal(analysis.status, status); assert.equal(actualTarget, target); },
    });
  }
  assert.deepEqual(calls, Array(4).fill(['cv-1', 'analysis-1']));
});

test('opening existing analysis does not navigate after leaving or if none exists', async () => {
  const pending = deferred();
  const gate = createCvActionGate();
  let loaded = false;
  const opening = openExistingCvAnalysis({
    cv: { id: 'cv-1', latestAnalysis: { id: 'analysis-1' } }, isActive: gate.isActive,
    getAnalysis: () => pending.promise, onLoaded: () => { loaded = true; },
  });
  gate.dispose();
  pending.resolve({ status: 'COMPLETED' });
  await opening;
  assert.equal(loaded, false);
  await assert.rejects(openExistingCvAnalysis({
    cv: { id: 'cv-2', latestAnalysis: null }, isActive: () => true,
    getAnalysis: async () => { throw new Error('unexpected request'); }, onLoaded: () => {},
  }), /chưa có kết quả/);
});
