type Education = { institution: string; qualification: string; fieldOfStudy?: string | null; startDate: string; endDate?: string | null; description?: string | null };
type Experience = { employer: string; title: string; startDate: string; endDate?: string | null; description?: string | null };
export type StudentProfile = {
  id: string; fullName: string; headline: string | null; biography: string | null;
  careerGoal: string | null; location: string | null; graduationYear: number | null;
  education: Education[]; experience: Experience[]; version: number;
  skills: { skillId: string; name: string; level: number | null; source: string }[];
};

/** Only map fields with a direct equivalent; do not invent missing profile data. */
export function profileToDraft(profile: StudentProfile, email: string) {
  const firstEducation = Array.isArray(profile.education) ? profile.education[0] : undefined;
  const values: Record<string, string> = { name: profile.fullName, email };
  if (firstEducation?.institution) values.school = firstEducation.institution;
  if (firstEducation?.fieldOfStudy) values.major = firstEducation.fieldOfStudy;
  if (profile.graduationYear != null) values.year = String(profile.graduationYear);
  if (profile.location) values.location = profile.location;
  return { values, skills: Array.isArray(profile.skills) ? profile.skills.map(skill => skill.name).filter(Boolean) : [] };
}
type ProfileChanges = Partial<Pick<StudentProfile, 'fullName' | 'headline' | 'biography' | 'careerGoal' | 'location' | 'graduationYear' | 'education' | 'experience'>>;
type Transport = { request<T>(path: string, options?: {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; accessToken?: string;
}): Promise<T> };

export function createStudentProfileApi(client: Transport) {
  return {
    get: (accessToken: string) => client.request<StudentProfile>('/students/me/profile', { accessToken }),
    update: (accessToken: string, expectedVersion: number, changes: ProfileChanges) =>
      client.request<StudentProfile>('/students/me/profile', { method: 'PATCH', accessToken, body: { ...changes, expectedVersion } }),
    replaceSkills: (accessToken: string, expectedVersion: number, skills: { skillId: string; level?: number | null }[]) =>
      client.request<StudentProfile>('/students/me/skills', { method: 'PUT', accessToken, body: { expectedVersion, skills } }),
  };
}
