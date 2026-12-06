import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';

@Injectable()
export class CvStorageService {
  private readonly root: string;
  constructor(config: ConfigService) {
    this.root = resolve(
      config.get<string>('CV_STORAGE_DIR') || './uploads/cvs',
    );
  }
  async put(data: Buffer) {
    await mkdir(this.root, { recursive: true, mode: 0o700 });
    const key = randomUUID();
    await writeFile(join(this.root, key), data, { flag: 'wx', mode: 0o600 });
    return key;
  }
  async get(key: string) {
    return readFile(this.path(key));
  }
  async remove(key: string) {
    await unlink(this.path(key));
  }
  private path(key: string) {
    if (!/^[0-9a-f-]{36}$/.test(key)) throw new Error('Invalid storage key');
    return join(this.root, key);
  }
}
