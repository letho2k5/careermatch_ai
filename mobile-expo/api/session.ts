type User = { id: string; email: string; role: 'STUDENT' | 'EMPLOYER' | 'ADMIN'; status: string; emailVerified: string | null };
type Tokens = { accessToken: string; refreshToken: string };
type Auth = {
  login(email: string, password: string): Promise<Tokens & { user: User }>;
  refresh(refreshToken: string): Promise<Tokens>;
  me(accessToken: string): Promise<User>;
  logout(refreshToken: string): Promise<void>;
};
type SecureStorage = { get(): Promise<string | null>; set(token: string): Promise<void>; clear(): Promise<void> };

/** All token rotations and logout are serialized to prevent reuse of rotated tokens. */
export function createSession(auth: Auth, storage: SecureStorage) {
  let current: { user: User; accessToken: string } | null = null;
  let refreshInMemory: string | null = null;
  let persistRefresh = false;
  let tail: Promise<unknown> = Promise.resolve();
  const serial = <T>(work: () => Promise<T>): Promise<T> => {
    const result = tail.then(work, work);
    tail = result.then(() => undefined, () => undefined);
    return result;
  };
  const saveRotatedToken = async (token: string) => {
    try { if (persistRefresh) await storage.set(token); refreshInMemory = token; }
    catch (error) { current = null; refreshInMemory = null; await storage.clear(); throw error; }
  };
  return {
    current: () => current,
    login: (email: string, password: string, remember = true) => serial(async () => {
      const result = await auth.login(email, password);
      persistRefresh = remember;
      if (!remember) await storage.clear();
      await saveRotatedToken(result.refreshToken);
      current = { user: result.user, accessToken: result.accessToken };
      return current;
    }),
    restore: () => serial(async () => {
      const token = refreshInMemory ?? await storage.get();
      if (!token) { current = null; return null; }
      if (!refreshInMemory) persistRefresh = true;
      try {
        const result = await auth.refresh(token);
        await saveRotatedToken(result.refreshToken);
        const user = await auth.me(result.accessToken);
        current = { user, accessToken: result.accessToken };
        return current;
      } catch (error) {
        const status = typeof error === 'object' && error !== null && 'status' in error
          ? (error as { status?: unknown }).status
          : undefined;
        if (status === 401 || status === 403) {
          current = null;
          refreshInMemory = null;
          persistRefresh = false;
          await storage.clear();
        }
        throw error;
      }
    }),
    logout: () => serial(async () => {
      const token = refreshInMemory ?? await storage.get();
      try { if (token) await auth.logout(token); }
      finally { current = null; refreshInMemory = null; persistRefresh = false; await storage.clear(); }
    }),
  };
}
