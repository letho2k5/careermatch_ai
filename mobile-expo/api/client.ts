/** HTTP transport for the shared Web API. Configure the full /api/v1 URL in Expo. */
export class ApiError extends Error {
  readonly kind: 'configuration' | 'network' | 'timeout' | 'http' | 'response';
  readonly status?: number;
  readonly code?: string;
  constructor(
    kind: 'configuration' | 'network' | 'timeout' | 'http' | 'response',
    message: string,
    status?: number,
    code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  accessToken?: string;
  timeoutMs?: number;
};

export function createApiClient(baseUrl: string | undefined, transport: typeof fetch = fetch) {
  const base = baseUrl?.trim().replace(/\/+$/, '') ?? '';
  return {
    async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
      const match = /^http:\/\/(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?::\d{1,5})?\/api\/v1$/i.exec(base);
      const parts = match?.slice(1).map(Number);
      const privateLan = !!parts && parts.every(part => part <= 255) &&
        (parts[0] === 10 || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) || (parts[0] === 192 && parts[1] === 168));
      const allowLanHttp = typeof __DEV__ !== 'undefined' && __DEV__ &&
        process.env.EXPO_PUBLIC_ALLOW_INSECURE_HTTP === 'true' && privateLan;
      if (!/^https:\/\/[^/?#@\s]+\/api\/v1$/i.test(base) && !allowLanHttp) {
        throw new ApiError('configuration', 'API URL must use HTTPS, except explicitly enabled private LAN HTTP in development.');
      }
      if (!path.startsWith('/') || path.startsWith('//') || path.includes('..')) {
        throw new ApiError('configuration', 'Invalid API path.');
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 15000);
      try {
        const multipart = options.body !== undefined && typeof FormData !== 'undefined' && options.body instanceof FormData;
        const headers: Record<string, string> = { Accept: 'application/json' };
        if (options.body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
        if (options.accessToken) headers.Authorization = `Bearer ${options.accessToken}`;
        const response = await transport(base + path, {
          method: options.method ?? 'GET', headers,
          body: options.body === undefined ? undefined : multipart ? options.body as FormData : JSON.stringify(options.body),
          signal: controller.signal,
        });
        const text = await response.text();
        let result: unknown;
        if (text) {
          try { result = JSON.parse(text); }
          catch { if (response.ok) throw new ApiError('response', 'Invalid JSON response.', response.status); }
        }
        if (!response.ok) {
          const code = typeof result === 'object' && result !== null && 'code' in result && typeof result.code === 'string' ? result.code : undefined;
          throw new ApiError('http', 'The API request failed.', response.status, code);
        }
        return result as T;
      } catch (error) {
        if (error instanceof ApiError) throw error;
        if (controller.signal.aborted) throw new ApiError('timeout', 'The API request timed out.');
        throw new ApiError('network', 'The API could not be reached.');
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export const api = createApiClient(process.env.EXPO_PUBLIC_API_URL);
