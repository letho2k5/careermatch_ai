import { BadRequestException } from '@nestjs/common';
import { extname } from 'node:path';
import * as yauzl from 'yauzl';
import { validatePdf } from './pdf-validation.js';

export const MAX_CV_SIZE = 10 * 1024 * 1024;
const MAX_EXPANDED = 40 * 1024 * 1024;
const MAX_ENTRIES = 1000;
const DOCX =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export interface CvUpload {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
}

export async function validateCv(file: CvUpload | undefined): Promise<void> {
  if (
    !file ||
    !file.buffer ||
    file.buffer.length === 0 ||
    file.buffer.length > MAX_CV_SIZE
  )
    throw new BadRequestException('Invalid CV size.');
  if (
    !file.originalname ||
    !isSafeCvName(file.originalname) ||
    file.originalname.length > 180
  )
    throw new BadRequestException('Invalid filename.');
  const extension = extname(file.originalname).toLowerCase();
  if (extension === '.pdf' && file.mimetype === 'application/pdf') {
    if (
      !file.buffer.subarray(0, 5).equals(Buffer.from('%PDF-')) ||
      !file.buffer.subarray(-1024).includes(Buffer.from('%%EOF'))
    )
      throw new BadRequestException('Invalid PDF.');
    await validatePdf(file.buffer);
    return;
  }
  if (extension !== '.docx' || file.mimetype !== DOCX)
    throw new BadRequestException('Only PDF and DOCX are supported.');
  await validateDocx(file.buffer);
}

export function isSafeCvName(name: string): boolean {
  return (
    name.length > 0 &&
    !Array.from(name).some(
      (char) => char === '/' || char === '\\' || char.charCodeAt(0) < 32,
    )
  );
}

async function validateDocx(buffer: Buffer): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true, validateEntrySizes: true, strictFileNames: true },
      (error, zip) => {
        if (error || !zip)
          return reject(new BadRequestException('Invalid DOCX archive.'));
        let count = 0;
        let expanded = 0;
        const seen = new Set<string>();
        const fail = () => {
          zip.close();
          reject(new BadRequestException('Invalid DOCX archive.'));
        };
        zip.on('error', fail);
        zip.on('end', () => {
          if (
            !['[Content_Types].xml', '_rels/.rels', 'word/document.xml'].every(
              (name) => seen.has(name),
            )
          )
            return fail();
          resolve();
        });
        zip.on('entry', (entry: yauzl.Entry) => {
          const name = entry.fileName;
          if (
            ++count > MAX_ENTRIES ||
            name.startsWith('/') ||
            /^[a-z]:/i.test(name) ||
            name.includes('\\') ||
            name.split('/').includes('..') ||
            ((entry.externalFileAttributes >>> 16) & 0o170000) === 0o120000 ||
            /\.(exe|dll|com|bat|cmd|ps1|js|vbs|scr|jar|bin)$/i.test(name) ||
            seen.has(name) ||
            (entry.generalPurposeBitFlag & 1) !== 0 ||
            entry.uncompressedSize > MAX_EXPANDED ||
            expanded + entry.uncompressedSize > MAX_EXPANDED ||
            (entry.uncompressedSize > 1024 * 1024 &&
              entry.uncompressedSize > entry.compressedSize * 100)
          )
            return fail();
          seen.add(name);
          expanded += entry.uncompressedSize;
          if (name.endsWith('/')) return zip.readEntry();
          zip.openReadStream(entry, (streamError, stream) => {
            if (streamError || !stream) return fail();
            let bytes = 0;
            stream.on('data', (chunk: Buffer) => {
              bytes += chunk.length;
              if (bytes > entry.uncompressedSize || bytes > MAX_EXPANDED) {
                stream.destroy();
                fail();
              }
            });
            stream.on('error', fail);
            stream.on('end', () => {
              if (bytes !== entry.uncompressedSize) return fail();
              zip.readEntry();
            });
          });
        });
        zip.readEntry();
      },
    );
  });
}
