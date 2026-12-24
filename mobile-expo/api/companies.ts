export type CompanyProfile = {
  id: string;
  name: string;
  address: string | null;
  location: string | null;
  website: string | null;
  description: string | null;
  verificationStatus: string;
};
export type CompanyInput = {
  name: string;
  address?: string;
  location?: string;
  website?: string;
  description?: string;
  companySize?: string;
  contactEmail?: string;
  contactPhone?: string;
  taxCode?: string;
};
type Transport = { request<T>(path: string, options?: { method?: 'GET' | 'POST' | 'PATCH'; body?: unknown; accessToken?: string }): Promise<T> };

export function createCompaniesApi(client: Transport) {
  return {
    mine: (token: string) => client.request<CompanyProfile>('/companies/my', { accessToken: token }),
    create: (token: string, input: CompanyInput) => client.request<CompanyProfile>('/companies', { method: 'POST', accessToken: token, body: input }),
    update: (token: string, input: CompanyInput) => client.request<CompanyProfile>('/companies/my', { method: 'PATCH', accessToken: token, body: input }),
  };
}
