/** Public job fields selected by the shared Web backend. */
export type WebJob = {
  id: string;
  title: string;
  description: string;
  salary: string | null;
  employmentType: string | null;
  location: string | null;
  workMode: string | null;
  company: { id: string; name: string; location: string | null; logoUrl: string | null };
  skills: { required: boolean; skill: { id: string; name: string } }[];
};
export type JobPage = { data: WebJob[]; meta: { total: number; page: number; pageSize: number; totalPages: number } };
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
    save: (id: string, accessToken: string) => client.request<unknown>(`/jobs/${encodeURIComponent(id)}/save`, { method: 'POST', accessToken }),
    unsave: (id: string, accessToken: string) => client.request<unknown>(`/jobs/${encodeURIComponent(id)}/save`, { method: 'DELETE', accessToken }),
  };
}
