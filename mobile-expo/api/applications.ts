export type ApplicationStatus = 'SUBMITTED' | 'REVIEWING' | 'SHORTLISTED' | 'INTERVIEW' | 'ACCEPTED' | 'REJECTED' | 'DECLINED' | 'WITHDRAWN';
export type InterviewRecord = { id: string; status: string; scheduledAt: string | null; title?: string | null };
export type ApplicationRecord = {
  id: string;
  status: ApplicationStatus;
  submittedAt: string;
  updatedAt: string;
  coverLetter: string | null;
  job: { id: string; title: string; salary: string | null; company: { name: string } };
  cv: { id: string; originalName: string; mimeType: string; sizeBytes: number } | null;
  history: Array<{ fromStatus: ApplicationStatus | null; toStatus: ApplicationStatus; reason: string | null; createdAt: string }>;
  interviews: InterviewRecord[];
};
export type ApplicationPage = { data: ApplicationRecord[]; meta: { total: number; page: number; pageSize: number; totalPages: number } };
export type CreatedApplication = { id: string; status: ApplicationStatus; submittedAt: string };
// Withdraw returns a partial application; it does not include CV or interviews.
export type WithdrawnApplication = { id: string; status: ApplicationStatus };
type Transport = { request<T>(path: string, options?: { method?: 'GET' | 'POST'; body?: unknown; accessToken?: string }): Promise<T> };

export function createApplicationsApi(client: Transport) {
  return {
    list: (token: string, page = 1) => client.request<ApplicationPage>(`/applications/my?page=${page}&pageSize=20`, { accessToken: token }),
    detail: (token: string, id: string) => client.request<ApplicationRecord>(`/applications/${encodeURIComponent(id)}`, { accessToken: token }),
    apply: (token: string, input: { jobId: string; cvId: string; coverLetter?: string }) =>
      client.request<CreatedApplication>(`/applications/jobs/${encodeURIComponent(input.jobId)}/apply`, {
        method: 'POST', accessToken: token,
        body: { cvId: input.cvId, ...(input.coverLetter?.trim() ? { coverLetter: input.coverLetter.trim() } : {}) },
      }),
    withdraw: (token: string, id: string, reason?: string) =>
      client.request<WithdrawnApplication>(`/applications/${encodeURIComponent(id)}/withdraw`, {
        method: 'POST', accessToken: token, body: reason?.trim() ? { reason: reason.trim() } : {},
      }),
    acceptInterview: (token: string, interviewId: string) => client.request<InterviewRecord>(`/interviews/${encodeURIComponent(interviewId)}/accept`, { method: 'POST', accessToken: token }),
    declineInterview: (token: string, interviewId: string, reason?: string) => client.request<InterviewRecord>(`/interviews/${encodeURIComponent(interviewId)}/decline`, { method: 'POST', accessToken: token, body: reason?.trim() ? { reason: reason.trim() } : {} }),
  };
}

export function applicationErrorMessage(code: string | undefined): string {
  if (code === 'APPLICATION_ALREADY_EXISTS') return 'Bạn đã nộp hồ sơ cho công việc này rồi.';
  if (code === 'JOB_NOT_ACCEPTING_APPLICATIONS') return 'Tin tuyển dụng hiện không nhận hồ sơ.';
  if (code === 'INVALID_CV_ATTACHMENT') return 'CV không thuộc tài khoản của bạn hoặc không còn khả dụng.';
  if (code === 'STUDENT_PROFILE_NOT_FOUND') return 'Tài khoản chưa có hồ sơ sinh viên trên Web.';
  if (code === 'CANNOT_WITHDRAW_ACTIVE_INTERVIEW') return 'Không thể rút hồ sơ khi đã có lịch phỏng vấn.';
  return 'Không thể hoàn tất yêu cầu. Kiểm tra kết nối và trạng thái hồ sơ.';
}
