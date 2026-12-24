/** Public job fields selected by the shared Web backend. */
export type WebJob = {
  id: string;
  title: string;
  description: string;
  requirements?: string | null;
  benefits?: string | null;
  salary: string | null;
  employmentType: string | null;
  location: string | null;
  workMode: string | null;
  company: { id: string; name: string; location: string | null; logoUrl: string | null; description?: string | null; tagline?: string | null; industry?: string | null; companySize?: string | null; foundedYear?: number | null; website?: string | null };
  skills: { required: boolean; skill: { id: string; name: string } }[];
};
export type JobPage = { data: WebJob[]; meta: { total: number; page: number; pageSize: number; totalPages: number } };
export type WebCompany = {
  id: string; name: string; tagline: string | null; description: string | null;
  website: string | null; location: string | null; address: string | null;
  industry: string | null; companySize: string | null; foundedYear: number | null;
  verificationStatus: string; verifiedAt: string | null;
  jobs: Array<{
    id: string; title: string; description: string; location: string | null;
    workMode: string | null;
    skills: Array<{ required: boolean; skill: { id: string; name: string } }>;
  }>;
  _count: { jobs: number };
};
export type JobQuery = { search?: string; location?: string; workMode?: 'ONSITE' | 'HYBRID' | 'REMOTE'; categoryId?: string; skillIds?: string[]; page?: number; pageSize?: number };
type Transport = { request<T>(path: string, options?: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; accessToken?: string }): Promise<T> };

export function createJobsApi(client: Transport) {
  return {
    search: (query: JobQuery = {}) => {
      const params = new URLSearchParams();
      if (query.search?.trim()) params.set('search', query.search.trim());
      if (query.location?.trim()) params.set('location', query.location.trim());
      if (query.workMode) params.set('workMode', query.workMode);
      if (query.categoryId) params.set('categoryId', query.categoryId);
      if (query.skillIds?.length) params.set('skillIds', query.skillIds.join(','));
      if (query.page !== undefined) params.set('page', String(query.page));
      if (query.pageSize !== undefined) params.set('pageSize', String(query.pageSize));
      const suffix = params.toString();
      return client.request<JobPage>(`/jobs${suffix ? `?${suffix}` : ''}`);
    },
    detail: (id: string) => client.request<WebJob>(`/jobs/${encodeURIComponent(id)}`),
    company: (id: string) => client.request<WebCompany>(`/companies/${encodeURIComponent(id)}`),
    saved: (accessToken: string, page = 1) => client.request<JobPage>(`/jobs/saved?page=${page}&pageSize=20`, { accessToken }),
    savedStatus: (id: string, accessToken: string) => client.request<{ isSaved: boolean }>(`/jobs/${encodeURIComponent(id)}/save-status`, { accessToken }),
    save: (id: string, accessToken: string) => client.request<unknown>(`/jobs/${encodeURIComponent(id)}/save`, { method: 'POST', accessToken }),
    unsave: (id: string, accessToken: string) => client.request<unknown>(`/jobs/${encodeURIComponent(id)}/save`, { method: 'DELETE', accessToken }),
  };
}

export function jobToCard(job: WebJob) {
  return {
    id: job.id, title: job.title, company: job.company?.name || 'Chưa cập nhật',
    location: job.location || job.company?.location || 'Chưa cập nhật',
    salary: job.salary || 'Chưa cập nhật',
    skills: Array.isArray(job.skills) ? job.skills.map(item => item.skill?.name).filter(Boolean) : [],
    mode: job.workMode === 'ONSITE' ? 'On-site' : job.workMode === 'HYBRID' ? 'Hybrid' : job.workMode === 'REMOTE' ? 'Remote' : (job.workMode || 'Chưa cập nhật'),
    kind: job.employmentType || 'Chưa cập nhật',
  };
}

/** Keep the Apply screen's existing shape while sourcing fields from a live Web job. */
export function jobToApplicationRef(job: WebJob) {
  return { id: job.id, title: job.title, company: job.company?.name || 'Chưa cập nhật', salary: job.salary || 'Chưa cập nhật' };
}

/** Never pass a stale job or a local sample to the real application API. */
export function applicationJobForSelection(selectedId: string | null, liveJob: WebJob | null) {
  return selectedId && liveJob?.id === selectedId ? jobToApplicationRef(liveJob) : undefined;
}

export function companyJobToJob(job: WebCompany['jobs'][number], company: WebCompany): WebJob {
  return {
    id: job.id, title: job.title, description: job.description, requirements: null,
    benefits: null, salary: null, employmentType: null, location: job.location,
    workMode: job.workMode,
    company: {
      id: company.id, name: company.name, location: company.location, logoUrl: null,
      description: company.description, tagline: company.tagline, industry: company.industry,
      companySize: company.companySize, foundedYear: company.foundedYear, website: company.website,
    },
    skills: job.skills,
  };
}
