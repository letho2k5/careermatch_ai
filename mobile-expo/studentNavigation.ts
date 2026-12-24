import type { StudentPage } from './Student';

/** Keep the entry screen when moving among the CV steps. */
export function cvEntryOrigin(current: StudentPage, existing: StudentPage): StudentPage {
  return current === 'cv-upload' || current === 'cv-progress' || current === 'cv-result' || current === 'cv-skills'
    ? existing
    : current;
}
