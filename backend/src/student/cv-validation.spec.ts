import { validateCv } from './cv-validation.js';
import { passwordProtectedPdf, validPdf } from '../../test/pdf-fixture.js';
import { Worker } from 'node:worker_threads';

describe('CV file structure', () => {
  it('rejects a PDF header and EOF marker with no PDF document structure', async () => {
    await expect(
      validateCv({
        originalname: 'fake.pdf',
        mimetype: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4\nnot a document\n%%EOF\n'),
      }),
    ).rejects.toThrow();
  });
  it('accepts an actual one-page PDF', async () => {
    await expect(
      validateCv({
        originalname: 'valid.pdf',
        mimetype: 'application/pdf',
        buffer: validPdf(),
      }),
    ).resolves.toBeUndefined();
  });
  it('rejects a truncated PDF', async () => {
    await expect(
      validateCv({
        originalname: 'broken.pdf',
        mimetype: 'application/pdf',
        buffer: validPdf().subarray(0, 40),
      }),
    ).rejects.toThrow();
  });
  it('rejects documents declaring more than 100 pages', async () => {
    await expect(
      validateCv({
        originalname: 'many.pdf',
        mimetype: 'application/pdf',
        buffer: validPdf(101),
      }),
    ).rejects.toThrow();
  });
  it('rejects a password-protected PDF', async () => {
    const data = passwordProtectedPdf();
    const opened = await new Promise<boolean>((resolve, reject) => {
      const worker = new Worker(
        `const {parentPort,workerData}=require('node:worker_threads'); (async()=>{try {const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs'); const task=pdf.getDocument({data:new Uint8Array(workerData),password:'secret',verbosity:0}); const doc=await task.promise; parentPort.postMessage(doc.numPages===1); await task.destroy();}catch(e){parentPort.postMessage(false);}})()`,
        { eval: true, workerData: data },
      );
      worker.once('message', (result: boolean) => resolve(result));
      worker.once('error', reject);
    });
    expect(opened).toBe(true);
    await expect(
      validateCv({
        originalname: 'locked.pdf',
        mimetype: 'application/pdf',
        buffer: data,
      }),
    ).rejects.toThrow();
  });
});
