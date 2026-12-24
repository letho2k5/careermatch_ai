type Education = { institution: string; qualification: string; fieldOfStudy?: string | null; startDate: string; endDate?: string | null; description?: string | null };
export type StudentExperience = { employer: string; title: string; startDate: string; endDate?: string | null; description?: string | null };
export type StudentProfile = {
  id: string; fullName: string; headline: string | null; biography: string | null;
  careerGoal: string | null; location: string | null; graduationYear: number | null;
  education: Education[]; experience: StudentExperience[]; version: number;
  skills: { skillId: string; name: string; level: number | null; source: string }[];
};

/** Only map fields with a direct equivalent; do not invent missing profile data. */
export function profileToDraft(profile: StudentProfile, email: string) {
  const firstEducation = Array.isArray(profile.education) ? profile.education[0] : undefined;
  const values: Record<string, string> = { name: profile.fullName, email };
  if (firstEducation?.institution) values.school = firstEducation.institution;
  if (firstEducation?.qualification) values.degree = firstEducation.qualification;
  if (firstEducation?.fieldOfStudy) values.major = firstEducation.fieldOfStudy;
  if (firstEducation?.startDate) values.eduStart = firstEducation.startDate.slice(0, 7);
  if (firstEducation?.endDate) values.eduEnd = firstEducation.endDate.slice(0, 7);
  if (profile.graduationYear != null) values.year = String(profile.graduationYear);
  if (profile.location) values.location = profile.location;
  values.expItems = JSON.stringify(experienceToDrafts(profile.experience));
  if (profile.careerGoal) {
    const roles = profile.careerGoal.split(' · ').map(value => value.trim()).filter(Boolean);
    values.role = roles[0] ?? profile.careerGoal;
    values.roles = roles.join('|');
  }
  return { values, skills: Array.isArray(profile.skills) ? profile.skills.map(skill => skill.name).filter(Boolean) : [] };
}
export type ExperienceDraft = { id: string; title: string; role: string; org: string; time: string; description: string; original?: StudentExperience };

function monthLabel(value: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  return match ? `${match[2]}/${match[1]}` : value;
}

const activityPrefix = 'Hoạt động: ';

export function experienceToDrafts(experience: StudentExperience[] = []): ExperienceDraft[] {
  return experience.map((item, index) => {
    const description = item.description ?? '';
    const newline = description.indexOf('\n');
    const firstLine = newline < 0 ? description : description.slice(0, newline);
    const activity = firstLine.startsWith(activityPrefix) ? firstLine.slice(activityPrefix.length) : item.title;
    const remaining = firstLine.startsWith(activityPrefix) && newline >= 0 ? description.slice(newline + 1) : (firstLine.startsWith(activityPrefix) ? '' : description);
    const end = item.endDate ? monthLabel(item.endDate) : 'Hiện tại';
    return {
      id: `experience-${index}`,
      title: activity,
      role: item.title,
      org: item.employer,
      time: `${monthLabel(item.startDate)} - ${end}`,
      description: remaining,
      original: item,
    };
  });
}

export function experienceDraftsToProfile(drafts: ExperienceDraft[]): StudentExperience[] {
  return drafts.map((draft, index) => {
    // Existing entries are displayed but cannot be edited in this form. Sending
    // their original values avoids truncating dates or rewriting Web descriptions.
    if (draft.original) return draft.original;
    const title = draft.title.trim();
    const role = draft.role.trim();
    const employer = draft.org.trim();
    const period = draft.time.trim();
    if (!title || !role || !employer || !period) {
      throw new Error(`Hoạt động ${index + 1}: cần có tên hoạt động, vai trò, đơn vị và thời gian để đồng bộ với hồ sơ Web.`);
    }
    const parts = period.split(/\s+(?:-|–|—|đến|to)\s+/i);
    if (parts.length !== 2) {
      throw new Error(`Hoạt động ${index + 1}: nhập thời gian theo dạng MM/YYYY - MM/YYYY hoặc MM/YYYY - Hiện tại.`);
    }
    const startDate = parseEducationDate(parts[0]);
    const ongoing = /^(hiện tại|nay|present|current)$/i.test(parts[1].trim());
    const endDate = ongoing ? null : parseEducationDate(parts[1]);
    if (!startDate || (!ongoing && !endDate)) {
      throw new Error(`Hoạt động ${index + 1}: tháng/năm chưa hợp lệ.`);
    }
    if (endDate && endDate < startDate) {
      throw new Error(`Hoạt động ${index + 1}: thời gian kết thúc phải sau thời gian bắt đầu.`);
    }
    const description = [`${activityPrefix}${title}`, draft.description.trim()].filter(Boolean).join('\n');
    return { employer, title: role, startDate, endDate, description };
  });
}
export type ProfileChanges = Partial<Pick<StudentProfile, 'fullName' | 'headline' | 'biography' | 'careerGoal' | 'location' | 'graduationYear' | 'education' | 'experience'>>;
export type WebSkill = { id: string; name: string; normalizedName: string };
export function selectedProfileSkill(skill: StudentProfile['skills'][number]): { skillId: string; level: number | null } {
  return { skillId: skill.skillId, level: skill.level };
}

/** A Web replacement recreates selected skills and changes their source to MANUAL. */
export async function prepareSkillReplacement(
  names: string[],
  currentSkills: StudentProfile['skills'],
  catalog: (name: string) => Promise<WebSkill[]>,
) {
  const normalize = (name: string) => name.trim().toLocaleLowerCase();
  const selectedNames = names.map(normalize);
  const existingNames = currentSkills.map(item => normalize(item.name));
  if (selectedNames.length === existingNames.length &&
      new Set(selectedNames).size === selectedNames.length &&
      selectedNames.every(name => existingNames.includes(name))) {
    return { unchanged: true, skills: [], changedSources: [] };
  }
  const currentByName = new Map(currentSkills.map(item => [normalize(item.name), item]));
  const resolved = await Promise.all(names.map(async name => {
    const current = currentByName.get(normalize(name));
    if (current) return selectedProfileSkill(current);
    const matches = await catalog(name.trim());
    const match = matches.find(item => normalize(item.name) === normalize(name));
    return match ? { skillId: match.id } : null;
  }));
  const missing = names.filter((_, index) => !resolved[index]);
  if (missing.length) throw new Error(`Không tìm thấy trong danh mục kỹ năng của Web: ${missing.join(', ')}. Các kỹ năng này vẫn còn trong form.`);
  const changedSources = currentSkills.filter(item => item.source !== 'MANUAL' && selectedNames.includes(normalize(item.name)));
  return { unchanged: false, skills: resolved as { skillId: string; level?: number | null }[], changedSources };
}

export async function saveSkillSelection(
  names: string[],
  profile: StudentProfile,
  catalog: (name: string) => Promise<WebSkill[]>,
  confirmSources: (skills: StudentProfile['skills']) => Promise<boolean>,
  replace: (version: number, skills: { skillId: string; level?: number | null }[]) => Promise<StudentProfile>,
) {
  const selection = await prepareSkillReplacement(names, profile.skills, catalog);
  if (selection.unchanged) return profile;
  if (selection.changedSources.length && !(await confirmSources(selection.changedSources))) {
    throw new Error('Đã hủy lưu; các thay đổi kỹ năng vẫn còn trong biểu mẫu.');
  }
  return replace(profile.version, selection.skills);
}
type Transport = { request<T>(path: string, options?: {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; accessToken?: string;
}): Promise<T> };

export function createStudentProfileApi(client: Transport) {
  return {
    get: (accessToken: string) => client.request<StudentProfile>('/students/me/profile', { accessToken }),
    create: (accessToken: string, changes: ProfileChanges & { fullName: string }) =>
      client.request<StudentProfile>('/students/me/profile', { method: 'POST', accessToken, body: changes }),
    update: (accessToken: string, expectedVersion: number, changes: ProfileChanges) =>
      client.request<StudentProfile>('/students/me/profile', { method: 'PATCH', accessToken, body: { ...changes, expectedVersion } }),
    replaceSkills: (accessToken: string, expectedVersion: number, skills: { skillId: string; level?: number | null }[]) =>
      client.request<StudentProfile>('/students/me/skills', { method: 'PUT', accessToken, body: { expectedVersion, skills } }),
    catalog: (search: string) => client.request<WebSkill[]>(`/skills?search=${encodeURIComponent(search)}&page=1&limit=100`),
  };
}

export function parseGraduationYear(value: string): number | null {
  const years = value.match(/(?:19|20|21)\d{2}/g);
  if (!years?.length) return null;
  const year = Number(years[years.length - 1]);
  return year >= 1900 && year <= 2100 ? year : null;
}

export function parseEducationDate(value: string): string | null {
  const text = value.trim();
  const monthFirst = /^(\d{1,2})\/(\d{4})$/.exec(text);
  if (monthFirst) {
    const month = Number(monthFirst[1]);
    if (month < 1 || month > 12) return null;
    return `${monthFirst[2]}-${String(month).padStart(2, '0')}-01`;
  }
  const yearFirst = /^(\d{4})-(\d{1,2})$/.exec(text);
  if (yearFirst) {
    const month = Number(yearFirst[2]);
    if (month < 1 || month > 12) return null;
    return `${yearFirst[1]}-${String(month).padStart(2, '0')}-01`;
  }
  if (/^(19|20|21)\d{2}$/.test(text)) return `${text}-01-01`;
  return null;
}
