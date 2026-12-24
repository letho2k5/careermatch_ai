export type AccountRole = 'STUDENT' | 'EMPLOYER' | 'ADMIN';
export type Account = {
  id: string;
  email: string;
  role: AccountRole;
  status: string;
  emailVerified: string | null;
};
export type MobileTokens = {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: string;
  tokenType: 'Bearer';
  expiresIn: number;
};
export type LoginResponse = MobileTokens & { user: Account };

type Transport = { request<T>(path: string, options?: {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  accessToken?: string;
}): Promise<T> };

/** Contract adapter only. It does not store tokens or create a session itself. */
export function createAuthApi(client: Transport) {
  return {
    login: (email: string, password: string) => client.request<LoginResponse>('/auth/mobile/login', {
      method: 'POST', body: { email: email.trim().toLowerCase(), password },
    }),
    refresh: (refreshToken: string) => client.request<MobileTokens>('/auth/mobile/refresh', {
      method: 'POST', body: { refreshToken },
    }),
    logout: (refreshToken: string) => client.request<void>('/auth/mobile/logout', {
      method: 'POST', body: { refreshToken },
    }),
    me: (accessToken: string) => client.request<Account>('/auth/me', { accessToken }),
    register: (fullName: string, email: string, password: string, role: 'STUDENT' | 'EMPLOYER') =>
      client.request<Account>('/auth/register', {
        method: 'POST', body: { fullName: fullName.trim(), email: email.trim().toLowerCase(), password, role },
      }),
    resendVerification: (email: string) => client.request<void>('/auth/resend-verification', {
      method: 'POST', body: { email: email.trim().toLowerCase() },
    }),
    requestPasswordReset: (email: string) => client.request<void>('/auth/forgot-password', {
      method: 'POST', body: { email: email.trim().toLowerCase() },
    }),
    verifyEmail: (token: string) => client.request<void>('/auth/verify-email', {
      method: 'POST', body: { token },
    }),
    resetPassword: (token: string, newPassword: string) => client.request<void>('/auth/reset-password', {
      method: 'POST', body: { token, newPassword },
    }),
  };
}

/** Creates an account, then requests its first email verification link. */
export async function registerAndRequestVerification(
  auth: Pick<ReturnType<typeof createAuthApi>, 'register' | 'resendVerification'>,
  input: { fullName: string; email: string; password: string; role: 'STUDENT' | 'EMPLOYER' },
): Promise<{ account: Account; verificationSent: boolean }> {
  const account = await auth.register(input.fullName, input.email, input.password, input.role);
  try {
    await auth.resendVerification(input.email);
    return { account, verificationSent: true };
  } catch {
    // Account creation already succeeded. Keep that fact distinct from mail delivery
    // so the UI can offer the resend action without submitting registration twice.
    return { account, verificationSent: false };
  }
}
