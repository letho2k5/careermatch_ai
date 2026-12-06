import { CvService } from './cv.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { CvStorageService } from './cv-storage.service.js';
import { validPdf } from '../../test/pdf-fixture.js';

describe('CV upload failures', () => {
  const file = {
    originalname: 'cv.pdf',
    mimetype: 'application/pdf',
    buffer: validPdf(),
  };
  it('cleans up the newly written file when database creation fails', async () => {
    const files = new Map<string, Buffer>();
    const db = {
      studentProfile: { findUnique: async () => ({ id: 'profile' }) },
      cv: {
        create: async () => {
          throw new Error('database unavailable');
        },
      },
    } as unknown as PrismaService;
    const storage = {
      put: async (data: Buffer) => {
        files.set('key', data);
        return 'key';
      },
      remove: async (key: string) => {
        files.delete(key);
      },
    } as unknown as CvStorageService;
    await expect(
      new CvService(db, storage).upload('user', file),
    ).rejects.toThrow('database unavailable');
    expect(files.size).toBe(0);
  });
  it('does not create metadata when writing the file fails', async () => {
    let created = false;
    const db = {
      studentProfile: { findUnique: async () => ({ id: 'profile' }) },
      cv: {
        create: async () => {
          created = true;
        },
      },
    } as unknown as PrismaService;
    const storage = {
      put: async () => {
        throw new Error('storage unavailable');
      },
    } as unknown as CvStorageService;
    await expect(
      new CvService(db, storage).upload('user', file),
    ).rejects.toThrow('storage unavailable');
    expect(created).toBe(false);
  });
});
