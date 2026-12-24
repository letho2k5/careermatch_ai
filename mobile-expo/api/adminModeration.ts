export type AdminJob = { id: string; title: string; description?: string; status: string; location?: string | null; company?: { name?: string } };
export type AdminCompany = { id: string; name: string; verificationStatus: string; address?: string | null; location?: string | null };
export type AdminList<T> = { data: T[]; meta: { total: number; page: number; pageSize: number; totalPages: number } };
type Transport = { request<T>(path: string, options?: { method?: 'GET' | 'PATCH'; body?: unknown; accessToken?: string }): Promise<T> };
export function createAdminModerationApi(client: Transport) {
  return {
    summary: (token: string) => client.request<unknown>('/admin/dashboard/summary', { accessToken: token }),
    jobs: (token: string) => client.request<AdminList<AdminJob>>('/admin/jobs?page=1&pageSize=100&status=PENDING_APPROVAL', { accessToken: token }),
    companies: (token: string) => client.request<AdminList<AdminCompany>>('/admin/companies?page=1&pageSize=100&status=PENDING', { accessToken: token }),
    moderateJob: (token: string, id: string, status: 'PUBLISHED' | 'REJECTED', reason?: string) =>
      client.request<AdminJob>(`/admin/jobs/${encodeURIComponent(id)}/moderate`, { method: 'PATCH', accessToken: token, body: { status, ...(reason?.trim() ? { reason: reason.trim() } : {}) } }),
    verifyCompany: (token: string, id: string, status: 'VERIFIED' | 'REJECTED', reason?: string) =>
      client.request<AdminCompany>(`/admin/companies/${encodeURIComponent(id)}/verify`, { method: 'PATCH', accessToken: token, body: { status, ...(reason?.trim() ? { reason: reason.trim() } : {}) } }),
  };
}
