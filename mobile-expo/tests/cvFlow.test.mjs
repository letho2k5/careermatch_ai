import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCvActionGate, createCvConfirmation, runCvSubmission } from '../api/cvFlow.ts';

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
