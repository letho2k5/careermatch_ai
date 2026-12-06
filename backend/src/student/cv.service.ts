import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CvStorageService } from './cv-storage.service.js';
import { validateCv, type CvUpload } from './cv-validation.js';

const select = {
  id: true,
  name: true,
  mimeType: true,
  size: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
} as const;
@Injectable()
export class CvService {
  constructor(
    private readonly db: PrismaService,
    private readonly storage: CvStorageService,
  ) {}
  private async profile(userId: string) {
    const profile = await this.db.studentProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) throw new NotFoundException('Student profile unavailable.');
    return profile.id;
  }
  async list(userId: string) {
    return this.db.cv.findMany({
      where: { studentProfileId: await this.profile(userId) },
      select,
      orderBy: { createdAt: 'desc' },
    });
  }
  async get(userId: string, id: string) {
    const cv = await this.db.cv.findFirst({
      where: { id, studentProfileId: await this.profile(userId) },
      select,
    });
    if (!cv) throw new NotFoundException('CV unavailable.');
    return cv;
  }
  async upload(userId: string, file: CvUpload | undefined) {
    await validateCv(file);
    const studentProfileId = await this.profile(userId);
    const key = await this.storage.put(file!.buffer);
    try {
      return await this.db.cv.create({
        data: {
          studentProfileId,
          name: file!.originalname,
          mimeType: file!.mimetype,
          size: file!.buffer.length,
          storageKey: key,
        },
        select,
      });
    } catch (error) {
      try {
        await this.storage.remove(key);
      } catch {
        /* Preserve original error; orphan cleanup may be required. */
      }
      throw error;
    }
  }
  async rename(userId: string, id: string, name: string) {
    const result = await this.db.cv.updateMany({
      where: { id, studentProfileId: await this.profile(userId) },
      data: { name },
    });
    if (!result.count) throw new NotFoundException('CV unavailable.');
    return this.get(userId, id);
  }
  async setDefault(userId: string, id: string) {
    const studentProfileId = await this.profile(userId);
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "student_profiles" WHERE "id" = ${studentProfileId}::uuid FOR UPDATE`;
      const item = await tx.cv.findFirst({
        where: { id, studentProfileId },
        select: { id: true },
      });
      if (!item) throw new NotFoundException('CV unavailable.');
      await tx.cv.updateMany({
        where: { studentProfileId, isDefault: true },
        data: { isDefault: false },
      });
      return tx.cv.update({ where: { id }, data: { isDefault: true }, select });
    });
  }
  async download(userId: string, id: string) {
    const item = await this.db.cv.findFirst({
      where: { id, studentProfileId: await this.profile(userId) },
    });
    if (!item) throw new NotFoundException('CV unavailable.');
    return {
      data: await this.storage.get(item.storageKey),
      mimeType: item.mimeType,
      name: item.name,
    };
  }
  async remove(userId: string, id: string) {
    const studentProfileId = await this.profile(userId);
    const key = await this.db.$transaction(async (tx) => {
      const items = await tx.$queryRaw<
        { storageKey: string }[]
      >`SELECT "storageKey" FROM "cvs" WHERE "id" = ${id}::uuid AND "studentProfileId" = ${studentProfileId}::uuid FOR UPDATE`;
      if (!items.length) throw new NotFoundException('CV unavailable.');
      if (await tx.application.count({ where: { cvId: id } }))
        throw new ConflictException('CV is used by an application.');
      await tx.cv.delete({ where: { id } });
      return items[0].storageKey;
    });
    await this.storage.remove(key);
  }
}
