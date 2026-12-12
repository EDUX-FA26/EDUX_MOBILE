import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { env } from './env';
import { secureStorage } from '../services/storage/secureStorage';
import { getActiveSchoolId, getInMemoryAccessToken, setInMemoryAccessToken } from '../store/tenantSession';

export const DEFAULT_TIMEOUT_MS = 60_000;
export const AI_TIMEOUT_MS = 120_000;

declare module 'axios' {
  export interface AxiosRequestConfig {
    schoolScoped?: boolean;
    skipAuthRefresh?: boolean;
    _retry?: boolean;
    authSessionToken?: string;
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

let refresh: { token: string; promise: Promise<string | null> } | null = null;

async function attemptTokenRefresh(expiredToken: string): Promise<string | null> {
  if (refresh?.token === expiredToken) return refresh.promise;
  const promise = (async () => {
    try {
      const refreshToken = await secureStorage.getRefreshToken();
      if (!refreshToken || expiredToken !== getInMemoryAccessToken()) return null;
      const response = await axios.post(
        `${env.API_URL}/auth/refresh-token`,
        { refreshToken },
        { timeout: DEFAULT_TIMEOUT_MS }
      );
      const nextAccess = response.data?.data?.accessToken || response.data?.accessToken;
      const nextRefresh = response.data?.data?.refreshToken || response.data?.refreshToken || refreshToken;
      if (!nextAccess || expiredToken !== getInMemoryAccessToken()) return null;
      await secureStorage.setTokens(nextAccess, nextRefresh);
      if (expiredToken !== getInMemoryAccessToken()) return null;
      setInMemoryAccessToken(nextAccess);
      onTokenRefreshed?.(nextAccess);
      return nextAccess;
    } catch {
      return null;
    }
  })();
  refresh = { token: expiredToken, promise };
  try {
    return await promise;
  } finally {
    if (refresh?.promise === promise) refresh = null;
  }
}

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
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

    const token = getInMemoryAccessToken() || (await secureStorage.getAccessToken());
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
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string; code?: string }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
      skipAuthRefresh?: boolean;
    };

    const status = error.response?.status;
    const isAuthRoute =
      originalRequest?.url?.startsWith('/public/') ||
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/google') ||
      originalRequest?.url?.includes('/auth/refresh-token');

    const expiredToken = originalRequest?.authSessionToken;
    if (status === 401 && expiredToken && expiredToken === getInMemoryAccessToken() &&
      !originalRequest._retry && !originalRequest.skipAuthRefresh && !isAuthRoute) {
      originalRequest._retry = true;
      const nextToken = await attemptTokenRefresh(expiredToken);
      if (nextToken && nextToken === getInMemoryAccessToken() && ['get', 'head', 'options'].includes(originalRequest.method ?? 'get')) {
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return api(originalRequest);
      }
      if (!nextToken && expiredToken === getInMemoryAccessToken() && onUnauthorizedHandler) {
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
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  if (Array.isArray(data?.errors) && data.errors[0]?.message) return data.errors[0].message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default api;
