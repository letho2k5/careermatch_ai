export type EmployerApplication = {
  id: string;
  status: string;
  submittedAt: string;
  student?: { fullName?: string; user?: { email?: string }; skills?: Array<{ skill?: { name?: string } }> };
  job: { id: string; title: string; company?: { name: string } };
  cv?: { originalName?: string } | null;
  interviews?: Array<{ id: string; status: string; scheduledAt: string | null; location?: string | null; meetingUrl?: string | null }>;
};
export type EmployerApplicationPage = { data: EmployerApplication[]; meta: { total: number; page: number; pageSize: number; totalPages: number } };
type Transport = { request<T>(path: string, options?: { method?: 'GET' | 'POST'; body?: unknown; accessToken?: string }): Promise<T> };

export function createEmployerApplicationsApi(client: Transport) {
  return {
    list: (token: string) => client.request<EmployerApplicationPage>('/applications?page=1&pageSize=50', { accessToken: token }),
    review: (token: string, id: string) => client.request<EmployerApplication>(`/applications/${encodeURIComponent(id)}/review`, { method: 'POST', accessToken: token, body: {} }),
    shortlist: (token: string, id: string) => client.request<EmployerApplication>(`/applications/${encodeURIComponent(id)}/shortlist`, { method: 'POST', accessToken: token, body: {} }),
    schedule: (token: string, id: string, input: { scheduledAt: string; durationMin: number; location: string; notes?: string }) =>
      client.request<unknown>(`/applications/${encodeURIComponent(id)}/interviews`, { method: 'POST', accessToken: token, body: input }),
  };
}
