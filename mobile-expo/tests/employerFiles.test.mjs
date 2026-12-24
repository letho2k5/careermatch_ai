import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateEmployerFile } from '../employerFiles.ts';

test('accepts valid logo and document metadata without retaining file contents', () => {
  assert.deepEqual(validateEmployerFile(' Logo.PNG ', 500, 'logo'), { name: 'Logo.PNG', size: 500 });
  assert.deepEqual(validateEmployerFile('profile.docx', 5 * 1024 * 1024, 'document'), { name: 'profile.docx', size: 5 * 1024 * 1024 });
});

test('rejects invalid name, format, unknown, empty and oversized files', () => {
  assert.equal(validateEmployerFile('', 5, 'logo'), null);
  assert.equal(validateEmployerFile('photo.jpg', 5, 'logo'), null);
  assert.equal(validateEmployerFile('profile.pdf', undefined, 'document'), null);
  assert.equal(validateEmployerFile('profile.pdf', 0, 'document'), null);
  assert.equal(validateEmployerFile('profile.pdf', 5 * 1024 * 1024 + 1, 'document'), null);
});
