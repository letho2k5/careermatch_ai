export type CvAnalysis = {
  id: string; cvId: string; status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  provider: 'mock' | 'gemini' | 'groq'; model: string; errorCode: string | null;
  result: null | {
    skills: Array<{ name: string; confidence: number; evidence: string }>;
    education: string[]; experience: string[]; projects: string[]; certificates: string[]; careerGoal: string | null;
  };
  catalogSkills: Array<{ skillId: string; name: string; confidence: number; evidence: string }>;
  createdAt: string; completedAt: string | null;
};
export type CvRecord = {
  id: string; originalName: string; mimeType: string; sizeBytes: number; createdAt: string;
  latestAnalysis: null | { id: string; status: CvAnalysis['status']; provider: CvAnalysis['provider']; errorCode: string | null; completedAt: string | null };
};
export type CvList = { data: CvRecord[]; total: number; page: number; pageSize: number };
type Transport = {
  request<T>(path: string, options?: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; accessToken?: string }): Promise<T>;
};

export function createCvsApi(client: Transport) {
  return {
    list: async (accessToken: string, page = 1): Promise<CvList> => {
      const response = await client.request<{ items: CvRecord[]; total: number; page: number; pageSize: number }>(`/students/me/cvs?page=${page}&pageSize=20`, { accessToken });
      if (!response || !Array.isArray(response.items) || !Number.isFinite(response.total) || !Number.isFinite(response.page) || !Number.isFinite(response.pageSize) || response.total < 0 || response.page < 1 || response.pageSize < 1) {
        throw new Error('Không thể đọc danh sách CV từ CareerMatch Web.');
      }
      return { data: response.items, total: response.total, page: response.page, pageSize: response.pageSize };
    },
    upload: (accessToken: string, uri: string, name: string, mimeType: string) => {
      const body = new FormData();
      body.append('file', { uri, name, type: mimeType } as unknown as Blob);
      return client.request<Omit<CvRecord, 'latestAnalysis'>>('/students/me/cvs', { method: 'POST', accessToken, body });
    },
    startAnalysis: (accessToken: string, cvId: string, consentToExternalProcessing: boolean) =>
      client.request<CvAnalysis>(`/students/me/cvs/${encodeURIComponent(cvId)}/analyses`, { method: 'POST', accessToken, body: { consentToExternalProcessing } }),
    analysis: (accessToken: string, cvId: string, analysisId: string) =>
      client.request<CvAnalysis>(`/students/me/cvs/${encodeURIComponent(cvId)}/analyses/${encodeURIComponent(analysisId)}`, { accessToken }),
  };
}

export function isCvPending(analysis: CvAnalysis): boolean {
  return analysis.status === 'QUEUED' || analysis.status === 'PROCESSING';
}
