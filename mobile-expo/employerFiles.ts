export type EmployerFileKind = 'logo' | 'document';
export type EmployerFile = { name: string; size: number };

/** Returns only safe display metadata; no file is uploaded or persisted. */
export function validateEmployerFile(name: string | undefined, size: number | undefined, kind: EmployerFileKind): EmployerFile | null {
  const clean = name?.trim() ?? '';
  const allowed = kind === 'logo' ? /\.(png|svg)$/i : /\.(pdf|doc|docx)$/i;
  if (!clean || !allowed.test(clean) || size == null || !Number.isFinite(size) || size <= 0 || size > 5 * 1024 * 1024) return null;
  return { name: clean, size };
}
