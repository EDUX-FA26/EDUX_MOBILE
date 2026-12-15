import axios, { AxiosError, CanceledError, isAxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { env } from './env';
import { secureStorage } from '../services/storage/secureStorage';
import { getActiveSchoolId, getInMemoryAccessToken, getSessionRevision, getTenantRevision, setInMemoryAccessToken } from '../store/tenantSession';

export const DEFAULT_TIMEOUT_MS = 60_000;
export const AI_TIMEOUT_MS = 120_000;

declare module 'axios' {
  export interface AxiosRequestConfig {
    schoolScoped?: boolean;
    skipAuthRefresh?: boolean;
    _retry?: boolean;
    authSessionToken?: string;
    sessionRevision?: number;
    tenantRevision?: number;
    anonymous?: boolean;
  }
}

type UnauthorizedHandler = () => Promise<void> | void;
let onUnauthorizedHandler: UnauthorizedHandler | null = null;
let onTokenRefreshed: ((token: string) => void) | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorizedHandler = handler;
}

export function registerTokenRefreshHandler(handler: (token: string) => void): void {
  onTokenRefreshed = handler;
}

export const api: AxiosInstance = axios.create({
  baseURL: env.API_URL,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refresh: { token: string; revision: number; promise: Promise<string | null> } | null = null;

async function attemptTokenRefresh(expiredToken: string, revision: number): Promise<string | null> {
  if (refresh?.token === expiredToken && refresh.revision === revision) return refresh.promise;
  const isCurrent = () => revision === getSessionRevision() && expiredToken === getInMemoryAccessToken();
  const promise = (async () => {
    try {
      const refreshToken = await secureStorage.getRefreshToken();
      if (!refreshToken || !isCurrent()) return null;
      const response = await axios.post(
        `${env.API_URL}/auth/refresh-token`,
        { refreshToken },
        { timeout: DEFAULT_TIMEOUT_MS }
      );
      const nextAccess = response.data?.data?.accessToken || response.data?.accessToken;
      const nextRefresh = response.data?.data?.refreshToken || response.data?.refreshToken || refreshToken;
      if (!nextAccess || !isCurrent()) return null;
      await secureStorage.setTokens(nextAccess, nextRefresh);
      if (!isCurrent()) return null;
      setInMemoryAccessToken(nextAccess);
      onTokenRefreshed?.(nextAccess);
      return nextAccess;
    } catch (error) {
      if (isAxiosError(error) && [400, 401, 403].includes(error.response?.status ?? 0)) return null;
      throw error;
    }
  })();
  refresh = { token: expiredToken, revision, promise };
  try {
    return await promise;
  } finally {
    if (refresh?.promise === promise) refresh = null;
  }
}

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (config.sessionRevision !== undefined && config.sessionRevision !== getSessionRevision()) throw new CanceledError('Session changed');
    if (config.tenantRevision !== undefined && config.tenantRevision !== getTenantRevision()) {
      throw Object.assign(new Error('School context changed'), { code: 'SCHOOL_CONTEXT_REQUIRED' });
    }
    config.sessionRevision = getSessionRevision();
    if (config.schoolScoped) config.tenantRevision = getTenantRevision();
    if (!env.API_URL) throw new Error('EXPO_PUBLIC_API_URL is missing. Set the backend API URL in EDUX-MOBILE/.env.');
    const schoolId = config.schoolScoped ? getActiveSchoolId() : null;
    const previousSchoolId = config.headers.get('X-School-Id');
    if (config.schoolScoped && (!schoolId || (previousSchoolId && previousSchoolId !== schoolId))) {
      throw Object.assign(new Error('School context changed or is unavailable'), { code: 'SCHOOL_CONTEXT_REQUIRED' });
    }
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      if (config.headers && typeof config.headers.delete === 'function') {
        config.headers.delete('Content-Type');
      } else if (config.headers) {
        delete config.headers['Content-Type'];
      }
    }

    const anonymous = config.anonymous || config.url?.startsWith('/public/');
    if (anonymous) config.headers.delete('Authorization');
    const token = anonymous ? null : getInMemoryAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      config.authSessionToken = token;
    }

    if (schoolId) {
      if (schoolId !== getActiveSchoolId()) throw new Error('School context changed');
      config.headers.set('X-School-Id', schoolId);
    }

    return config;
  },
  (error: unknown) => { throw error; },
  { synchronous: true }
);

api.interceptors.response.use(
  (response) => {
    if (response.config.sessionRevision !== getSessionRevision() ||
        (response.config.tenantRevision !== undefined && response.config.tenantRevision !== getTenantRevision())) {
      throw new CanceledError('Workspace changed');
    }
    const contentType = String(response.headers['content-type'] ?? '');
    if (/^text\/html\b/i.test(contentType)) {
      throw Object.assign(new Error('Expected an EDUX API response'), { code: 'UNEXPECTED_API_RESPONSE' });
    }
    return response;
  },
  async (error: AxiosError<{ message?: string; code?: string }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
      skipAuthRefresh?: boolean;
    };

    if (originalRequest && (originalRequest.sessionRevision !== getSessionRevision() ||
      (originalRequest.tenantRevision !== undefined && originalRequest.tenantRevision !== getTenantRevision()))) {
      throw new CanceledError('Workspace changed');
    }
    const status = error.response?.status;
    const isAuthRoute =
      originalRequest?.url?.startsWith('/public/') ||
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/google') ||
      originalRequest?.url?.includes('/auth/refresh-token');

    const expiredToken = originalRequest?.authSessionToken;
    const currentToken = getInMemoryAccessToken();
    if (status === 401 && expiredToken && currentToken && !originalRequest._retry && !originalRequest.skipAuthRefresh && !isAuthRoute) {
      originalRequest._retry = true;
      const nextToken = currentToken === expiredToken
        ? await attemptTokenRefresh(expiredToken, originalRequest.sessionRevision ?? -1)
        : currentToken;
      if (nextToken && nextToken === getInMemoryAccessToken() && ['get', 'head', 'options'].includes(originalRequest.method ?? 'get')) {
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return api(originalRequest);
      }
      if (!nextToken && originalRequest.sessionRevision === getSessionRevision() && expiredToken === getInMemoryAccessToken() && onUnauthorizedHandler) {
        await onUnauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.'): string {
  if (!err) return fallback;
  const axiosErr = err as AxiosError<{ message?: string; error?: string; errors?: Array<{ message?: string }> }>;
  const data = axiosErr.response?.data;
  if (['ERR_NETWORK', 'ECONNABORTED', 'ETIMEDOUT'].includes(axiosErr.code ?? '')) return 'Không kết nối được với EDUX. Kiểm tra mạng và địa chỉ API rồi thử lại.';
  if (axiosErr.code === 'UNEXPECTED_API_RESPONSE') return 'Địa chỉ đang cấu hình trả về trang web. Hãy kiểm tra địa chỉ Backend EDUX.';
  if ((axiosErr.response?.status ?? 0) >= 500) return fallback;
  if (Array.isArray(data?.errors) && data.errors[0]?.message) return data.errors[0].message;
  if (typeof data?.message === 'string' && data.message) return data.message;
  if (typeof data?.error === 'string' && data.error) return data.error;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default api;
