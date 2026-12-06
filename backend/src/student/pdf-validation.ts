import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Worker } from 'node:worker_threads';

const MAX_WORKERS = 2;
const TIMEOUT_MS = 10000;
let running = 0;

// The worker is isolated, bounded, and receives bytes only. No PDF script is executed.
const workerSource = `
const { parentPort, workerData } = require('node:worker_threads');
(async () => {
  let task;
  try {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    task = pdfjs.getDocument({
      data: new Uint8Array(workerData),
      isEvalSupported: false,
      disableAutoFetch: true,
      disableStream: true,
      disableFontFace: true,
      useSystemFonts: false,
      useWorkerFetch: false,
      stopAtErrors: true,
      verbosity: 0,
    });
    const doc = await task.promise;
    if (!Number.isInteger(doc.numPages) || doc.numPages < 1 || doc.numPages > 100) throw new Error('Invalid page count');
    const page = await doc.getPage(1);
    if (!page || !Array.isArray(page.view) || page.view.length !== 4 || !page.view.every(Number.isFinite)) throw new Error('Invalid page');
    page.cleanup();
    await task.destroy();
    parentPort.postMessage(true);
  } catch {
    try { if (task) await task.destroy(); } catch {}
    parentPort.postMessage(false);
  }
})();`;

export async function validatePdf(data: Buffer): Promise<void> {
  if (running >= MAX_WORKERS)
    throw new ServiceUnavailableException(
      'PDF validation is busy; retry later.',
    );
  running++;
  try {
    const valid = await new Promise<boolean>((resolve) => {
      const worker = new Worker(workerSource, {
        eval: true,
        workerData: data,
        resourceLimits: {
          maxOldGenerationSizeMb: 128,
          maxYoungGenerationSizeMb: 32,
          stackSizeMb: 4,
        },
      });
      let settled = false;
      const finish = (result: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        void worker.terminate().then(
          () => resolve(result),
          () => resolve(false),
        );
      };
      const timer = setTimeout(() => finish(false), TIMEOUT_MS);
      worker.once('message', (result: unknown) => finish(result === true));
      worker.once('error', () => finish(false));
      worker.once('exit', () => finish(false));
    });
    if (!valid)
      throw new BadRequestException(
        'Invalid, unsupported or password-protected PDF.',
      );
  } finally {
    running--;
  }
}
