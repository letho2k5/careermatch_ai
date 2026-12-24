import { api } from './client';
import { createAuthApi } from './auth';
import { createSession } from './session';
import { secureTokenStorage } from './secureTokenStorage';

export const authApi = createAuthApi(api);
export const session = createSession(authApi, secureTokenStorage);
