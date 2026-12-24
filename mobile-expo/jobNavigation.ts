import type { JobsPage } from './Jobs';

export type DetailOrigin = 'jobs-home' | 'jobs-results' | 'company-detail' | 'jobs-recommended' | 'jobs-saved';

/** Keep the list context when opening or saving a specific job. */
export function jobDetailOrigin(page: JobsPage, previous: DetailOrigin): DetailOrigin {
  switch (page) {
    case 'jobs-home':
    case 'jobs-results':
    case 'company-detail':
    case 'jobs-recommended':
    case 'jobs-saved':
      return page;
    default:
      return previous;
  }
}
