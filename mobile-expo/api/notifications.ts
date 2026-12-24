export type WebNotification = {
  id: string; type: string; title: string; body: string; data: unknown;
  readAt: string | null; createdAt: string;
};
export type NotificationPage = {
  items: WebNotification[]; total: number; page: number; limit: number;
  totalPages: number; unreadCount: number;
};
type Transport = { request<T>(path: string, options?: { method?: 'GET' | 'POST' | 'PATCH'; body?: unknown; accessToken?: string }): Promise<T> };

export function createNotificationsApi(client: Transport) {
  return {
    list: (token: string, page = 1, limit = 20) =>
      client.request<NotificationPage>(`/notifications?page=${page}&limit=${limit}`, { accessToken: token }),
    unreadCount: (token: string) => client.request<{ unreadCount: number }>('/notifications/unread-count', { accessToken: token }),
    markRead: (token: string, id: string) => client.request<WebNotification>(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH', accessToken: token }),
    markAllRead: (token: string) => client.request<{ updatedCount: number }>('/notifications/read-all', { method: 'PATCH', accessToken: token }),
  };
}

export function notificationDestination(data: unknown): { kind: 'job'; id: string } | { kind: 'application'; id: string } | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const value = data as Record<string, unknown>;
  if (typeof value.applicationId === 'string' && value.applicationId) return { kind: 'application', id: value.applicationId };
  if (typeof value.jobId === 'string' && value.jobId) return { kind: 'job', id: value.jobId };
  return null;
}
