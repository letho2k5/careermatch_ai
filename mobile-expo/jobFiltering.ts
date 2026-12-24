export type DemoFilter = { minimumMatch: number; minimumSalary: number; location: string };
export type DemoJob = { skills: string[]; salary: string; location: string };

const normalize = (value: string) => value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Compare only the sample fields available on-device; this is not an AI score. */
export function matchesDemoFilters(job: DemoJob, profileSkills: string[], filter: DemoFilter): boolean {
  const matched = job.skills.filter(skill => profileSkills.some(value => normalize(value) === normalize(skill))).length;
  const matchPercent = job.skills.length ? matched / job.skills.length * 100 : 0;
  const amounts = job.salary.match(/\d+(?:[.,]\d+)?/g)?.map(value => Number(value.replace(',', '.'))) ?? [];
  const upperSalary = amounts.length ? Math.max(...amounts) : null;
  return (!filter.minimumMatch || matchPercent >= filter.minimumMatch)
    && (!filter.minimumSalary || (upperSalary !== null && upperSalary >= filter.minimumSalary))
    && (filter.location === 'Tất cả' || normalize(job.location).includes(normalize(filter.location)));
}
