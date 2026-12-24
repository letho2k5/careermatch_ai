import type { CareerPage } from './Career';

/** Privacy returns to the screen from which it was opened. */
export function privacyOrigin(previous: CareerPage, currentOrigin: CareerPage): CareerPage {
  return previous === 'career-privacy' ? currentOrigin : previous;
}
