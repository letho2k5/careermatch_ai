import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${hash.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  encoded: string | undefined,
): Promise<boolean> {
  const [algorithm, salt, digest] = (encoded ?? '').split('$');
  const valid =
    algorithm === 'scrypt' &&
    /^[a-f0-9]{32}$/i.test(salt ?? '') &&
    /^[a-f0-9]{128}$/i.test(digest ?? '');
  const chosenSalt = valid ? salt : '00000000000000000000000000000000';
  const expected = valid ? Buffer.from(digest, 'hex') : Buffer.alloc(64);
  const actual = (await scrypt(password, chosenSalt, 64)) as Buffer;
  return timingSafeEqual(actual, expected) && valid;
}
