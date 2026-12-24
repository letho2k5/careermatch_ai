export type EmployerJobStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'PUBLISHED' | 'CLOSED' | 'REJECTED';
export type EmployerJob = {
  id: string;
  title: string;
  description: string;
  employmentType: string | null;
  salary: string | null;
  requirements: string | null;
  location: string | null;
  workMode: 'ONSITE' | 'HYBRID' | 'REMOTE' | null;
  status: EmployerJobStatus;
  updatedAt?: string;
};
export type EmployerJobPage = { data: EmployerJob[]; meta: { page: number; pageSize: number; total: number; totalPages: number } };
export type EmployerJobInput = {
  title: string;
  description: string;
  employmentType: 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
  salary?: string;
  requirements?: string;
  location: string;
  workMode: 'ONSITE' | 'HYBRID' | 'REMOTE';
};
type Transport = { request<T>(path: string, options?: { method?: 'GET' | 'POST' | 'PATCH'; body?: unknown; accessToken?: string }): Promise<T> };

export function employerJobInput(draft: {
  title: string; description: string; type: string; model: string;
  location: string; minimum: string; maximum: string; skills: string; softSkills: string;
}): EmployerJobInput {
  const employmentType: EmployerJobInput['employmentType'] = draft.type.includes('Thực tập') ? 'Internship'
    : draft.type.includes('Bán thời gian') ? 'Part-time' : draft.type.includes('Toàn thời gian') ? 'Full-time' : 'Internship';
  const salaryValues = [draft.minimum.trim(), draft.maximum.trim()].filter(Boolean);
  const salary = salaryValues.length ? `${salaryValues[0]}${salaryValues.length > 1 ? ` - ${salaryValues[1]}` : ''} VND/tháng` : undefined;
  const requirements = [draft.skills.trim(), draft.softSkills.trim() ? `Kỹ năng mềm: ${draft.softSkills.trim()}` : ''].filter(Boolean).join('\n');
  return {
    title: draft.title.trim(), description: draft.description.trim(), employmentType,
    ...(salary ? { salary } : {}), ...(requirements ? { requirements } : {}),
    location: draft.location.trim(),
    workMode: draft.model === 'Remote' ? 'REMOTE' : draft.model === 'On-site' ? 'ONSITE' : 'HYBRID',
  };
}

export function employerJobToDraft(job: EmployerJob) {
  const amounts = (job.salary ?? '').match(/\d[\d,]*/g)?.map(value => value.replaceAll(',', '')) ?? [];
  const requirements = job.requirements ?? '';
  const softSkillMarker = 'Kỹ năng mềm:';
  const softIndex = requirements.indexOf(softSkillMarker);
  return {
    title: job.title,
    department: '',
    location: job.location ?? '',
    minimum: amounts[0] ?? '',
    maximum: amounts[1] ?? '',
    openings: '',
    deadline: '',
    description: job.description,
    type: job.employmentType === 'Full-time' ? 'Toàn thời gian' : job.employmentType === 'Part-time' ? 'Bán thời gian' : 'Thực tập',
    model: job.workMode === 'REMOTE' ? 'Remote' : job.workMode === 'ONSITE' ? 'On-site' : 'Hybrid',
    skills: softIndex < 0 ? requirements : requirements.slice(0, softIndex).trim(),
    softSkills: softIndex < 0 ? '' : requirements.slice(softIndex + softSkillMarker.length).trim(),
  };
}

export function createEmployerJobsApi(client: Transport) {
  return {
    list: (token: string, page = 1, pageSize = 20) => client.request<EmployerJobPage>(`/jobs/my?page=${page}&pageSize=${pageSize}`, { accessToken: token }),
    detail: (token: string, id: string) => client.request<EmployerJob>(`/jobs/my/${encodeURIComponent(id)}`, { accessToken: token }),
    createDraft: (token: string, input: EmployerJobInput) => client.request<EmployerJob>('/jobs', { method: 'POST', accessToken: token, body: input }),
    updateDraft: (token: string, id: string, input: EmployerJobInput) => client.request<EmployerJob>(`/jobs/${encodeURIComponent(id)}`, { method: 'PATCH', accessToken: token, body: input }),
    submitForApproval: (token: string, id: string) => client.request<EmployerJob>(`/jobs/${encodeURIComponent(id)}/submit-approval`, { method: 'POST', accessToken: token }),
  };
}

export function employerJobError(code?: string): string {
  if (code === 'COMPANY_PROFILE_REQUIRED') return 'Tài khoản chưa có hồ sơ doanh nghiệp trên Web. Hãy hoàn tất hồ sơ công ty trước.';
  if (code === 'COMPANY_NOT_VERIFIED') return 'Công ty chưa được Admin xác minh. Tin vẫn được lưu ở bản nháp cho tới khi công ty được xác minh.';
  if (code === 'JOB_NOT_FOUND') return 'Không tìm thấy tin tuyển dụng này trong tài khoản doanh nghiệp.';
  if (code === 'INVALID_STATE_TRANSITION') return 'Trạng thái tin đã thay đổi trên Web. Hãy tải lại danh sách tin.';
  return 'Không thể lưu hoặc gửi duyệt tin. Hãy kiểm tra kết nối và trạng thái tài khoản.';
}
