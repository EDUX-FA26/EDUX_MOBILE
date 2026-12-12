import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { api } from './api';
import { getInMemoryAccessToken, setActiveSchoolId, setInMemoryAccessToken } from '../store/tenantSession';
import { resolveHomeRouteByRole, isRoleAllowed } from '../utils/navigationGuard';

jest.mock('./env', () => ({ env: { API_URL: 'https://backend.example.test/api' } }));
jest.mock('../services/storage/secureStorage', () => ({
  secureStorage: {
    getAccessToken: async () => null,
    getRefreshToken: async () => 'refresh-token',
    setTokens: async () => undefined,
  },
}));

function unauthorized(config: InternalAxiosRequestConfig) {
  return new AxiosError('Expired', 'ERR_BAD_REQUEST', config, undefined, {
    status: 401, statusText: 'Unauthorized', headers: {}, config, data: {},
  });
}

function success(config: InternalAxiosRequestConfig) {
  return { status: 200, statusText: 'OK', headers: {}, config, data: { success: true } };
}

describe('Mobile API tenant and session boundaries', () => {
  beforeEach(() => {
    setInMemoryAccessToken('access-token');
    setActiveSchoolId('school-a');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    setInMemoryAccessToken(null);
    setActiveSchoolId(null);
  });

  it('adds the active school only to school endpoints', async () => {
    const adapter = jest.fn<AxiosAdapter>(async config => success(config));
    await api.get('/admin/users', { schoolScoped: true, adapter });
    await api.get('/platform/transactions', { adapter });
    expect(adapter.mock.calls[0][0].headers.get('X-School-Id')).toBe('school-a');
    expect(adapter.mock.calls[1][0].headers.has('X-School-Id')).toBe(false);
    expect(adapter.mock.calls[0][0].headers.get('Authorization')).toBe('Bearer access-token');
  });

  it('rejects a school request before dispatch when no school is selected', async () => {
    setActiveSchoolId(null);
    const adapter = jest.fn<AxiosAdapter>(async config => success(config));
    await expect(api.get('/admin/users', { schoolScoped: true, adapter })).rejects.toMatchObject({ code: 'SCHOOL_CONTEXT_REQUIRED' });
    expect(adapter).not.toHaveBeenCalled();
  });

  it('refreshes and retries a read in the same school', async () => {
    jest.spyOn(axios, 'post').mockResolvedValue({ data: { data: { accessToken: 'renewed' } } });
    const adapter = jest.fn<AxiosAdapter>(async config => {
      if (config.headers.get('Authorization') === 'Bearer access-token') throw unauthorized(config);
      return success(config);
    });
    await api.get('/admin/classes', { schoolScoped: true, adapter });
    expect(adapter).toHaveBeenCalledTimes(2);
    expect(adapter.mock.calls[1][0].headers.get('X-School-Id')).toBe('school-a');
    expect(adapter.mock.calls[1][0].headers.get('Authorization')).toBe('Bearer renewed');
  });

  it('rejects a retry after the user switches schools', async () => {
    jest.spyOn(axios, 'post').mockImplementation(async () => {
      setActiveSchoolId('school-b');
      return { data: { data: { accessToken: 'renewed' } } };
    });
    const adapter = jest.fn<AxiosAdapter>(async config => { throw unauthorized(config); });
    await expect(api.get('/admin/classes', { schoolScoped: true, adapter })).rejects.toMatchObject({ code: 'SCHOOL_CONTEXT_REQUIRED' });
    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it('does not replay an import after an expired session', async () => {
    jest.spyOn(axios, 'post').mockResolvedValue({ data: { data: { accessToken: 'renewed' } } });
    const adapter = jest.fn<AxiosAdapter>(async config => { throw unauthorized(config); });
    await expect(api.post('/admin/classes/import', {}, { schoolScoped: true, adapter })).rejects.toMatchObject({ response: { status: 401 } });
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(getInMemoryAccessToken()).toBe('renewed');
  });

  it('routes each administrator to their own screens', () => {
    expect(resolveHomeRouteByRole('school_admin')).toBe('/(school-admin)/school-admin');
    expect(resolveHomeRouteByRole('manager')).toBe('/(manager)/manager');
    expect(resolveHomeRouteByRole('superadmin')).toBe('/(superadmin)/superadmin');
    expect(isRoleAllowed('manager', ['school_admin'])).toBe(false);
    expect(isRoleAllowed('student', ['superadmin'])).toBe(false);
  });
});
