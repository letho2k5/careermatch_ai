import type { CareerPage } from './Career';

/** Privacy returns to the screen from which it was opened. */
export function privacyOrigin(previous: CareerPage, currentOrigin: CareerPage): CareerPage {
  return previous === 'career-privacy' ? currentOrigin : previous;
}

export function assessmentOrigin(previous: CareerPage, currentOrigin: CareerPage): CareerPage {
  return ['career-home', 'career-skills', 'career-missing', 'career-progress', 'career-milestones'].includes(previous)
    ? previous : currentOrigin;
}

export function interviewOrigin(previous: CareerPage, currentOrigin: CareerPage): CareerPage {
  return previous === 'career-home' || previous === 'assessment-result' ? previous : currentOrigin;
}

export function learningOrigin(previous: CareerPage, currentOrigin: CareerPage, allowed: readonly CareerPage[]): CareerPage {
  return allowed.includes(previous) ? previous : currentOrigin;
}
