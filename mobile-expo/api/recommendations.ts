export type RecommendationMatch = {
  calculationStatus: 'COMPLETED' | 'UNAVAILABLE';
  requirementsSource: 'STRUCTURED' | 'DESCRIPTION_INFERRED' | 'NONE';
  errorCode: string | null;
  score: number | null;
  skillScore: number | null;
  semanticScore: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  explanation: string;
  engineVersion: string;
  advisoryOnly: true;
};

export type RankedRecommendation = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  workMode: string | null;
  publishedAt: string | null;
  company: { id?: string; name: string; location: string | null; industry?: string | null; logoUrl?: string | null; verificationStatus?: string };
  category: { id: string; name: string } | null;
  skills: { skill: { id: string; name: string }; required: boolean }[];
  rank: number;
  match: RecommendationMatch;
};

export type RecommendationsPage = {
  data: RankedRecommendation[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
  profileStatus: 'PROFILE_MISSING' | 'SKILLS_MISSING' | 'READY';
};

type Transport = { request<T>(path: string, options?: { accessToken?: string }): Promise<T> };

export function createRecommendationsApi(client: Transport) {
  return {
    list: (accessToken: string, page = 1, pageSize = 20) =>
      client.request<RecommendationsPage>(`/students/me/recommendations?page=${page}&pageSize=${pageSize}`, { accessToken }),
  };
}
