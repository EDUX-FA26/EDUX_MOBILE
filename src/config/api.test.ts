import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { api } from './api';
import { getInMemoryAccessToken, invalidateSession, setActiveSchoolId, setInMemoryAccessToken } from '../store/tenantSession';
import { SchoolContextService } from '../services/api/auth.service';
import { PlatformApi, PublicRegistrationApi } from '../services/api/platform.service';
import { GradingApi } from '../services/api/grading.service';
import { ClassApi } from '../services/api/studentAcademic.service';
import { FlashcardApi, FocusApi, ProjectsApi, type FocusActivity } from '../services/api/learning.service';
import { resolveHomeRouteByRole, isRoleAllowed } from '../utils/navigationGuard';
import { readFocusPhase } from '../utils/focusClock';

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
    invalidateSession();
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

  it('shares one token refresh between concurrent unauthorized reads', async () => {
    const refresh = jest.spyOn(axios, 'post').mockResolvedValue({ data: { data: { accessToken: 'renewed' } } });
    const adapter = jest.fn<AxiosAdapter>(async config => {
      if (config.headers.get('Authorization') === 'Bearer access-token') throw unauthorized(config);
      return success(config);
    });
    await Promise.all([
      api.get('/admin/classes', { schoolScoped: true, adapter }),
      api.get('/admin/users', { schoolScoped: true, adapter }),
    ]);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(adapter).toHaveBeenCalledTimes(4);
  });

  it('keeps a school permission denial and does not try an alternative route', async () => {
    const refresh = jest.spyOn(axios, 'post');
    const adapter = jest.fn<AxiosAdapter>(async config => {
      throw new AxiosError('Forbidden', 'ERR_BAD_REQUEST', config, undefined, {
        status: 403, statusText: 'Forbidden', headers: {}, config, data: { code: 'SCHOOL_ACCESS_DENIED' },
      });
    });
    await expect(api.get('/admin/users', { schoolScoped: true, adapter })).rejects.toMatchObject({
      response: { status: 403, data: { code: 'SCHOOL_ACCESS_DENIED' } },
    });
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('does not replay an import after an expired session', async () => {
    jest.spyOn(axios, 'post').mockResolvedValue({ data: { data: { accessToken: 'renewed' } } });
    const adapter = jest.fn<AxiosAdapter>(async config => { throw unauthorized(config); });
    await expect(api.post('/admin/classes/import', {}, { schoolScoped: true, adapter })).rejects.toMatchObject({ response: { status: 401 } });
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(getInMemoryAccessToken()).toBe('renewed');
  });

  it('discards a successful response across a school A → B → A switch', async () => {
    const adapter = jest.fn<AxiosAdapter>(async config => {
      setActiveSchoolId('school-b');
      setActiveSchoolId('school-a');
      return success(config);
    });
    await expect(api.get('/admin/classes', { schoolScoped: true, adapter })).rejects.toMatchObject({ code: 'ERR_CANCELED' });
  });

  it('discards a platform response when the signed-in identity changes', async () => {
    const adapter = jest.fn<AxiosAdapter>(async config => {
      invalidateSession();
      setInMemoryAccessToken('another-access-token');
      return success(config);
    });
    await expect(api.get('/platform/transactions', { adapter })).rejects.toMatchObject({ code: 'ERR_CANCELED' });
  });

  it('sends the versioned billing offer in the selected school', async () => {
    const post = jest.spyOn(api, 'post').mockResolvedValue({ data: { success: true } });
    const offer = { plan_id: 'plan', billing_cycle: 'monthly' as const, terms_id: 'terms', accepted: true as const,
      reviewed_price: 7000, reviewed_student_limit: 2000 };
    await SchoolContextService.createBillingCheckout(offer);
    expect(post).toHaveBeenCalledWith('/schools/billing/checkout', offer, { schoolScoped: true });
  });

  it('uses a tenant-free request for campus verification', async () => {
    const adapter = jest.fn<AxiosAdapter>(async config => success(config));
    const original = api.defaults.adapter;
    api.defaults.adapter = adapter;
    try {
      await PublicRegistrationApi.previewCampusVerification('test-token');
      const request = adapter.mock.calls[0][0];
      expect(request.url).toBe('/public/campus-verification/preview');
      expect(request.headers.has('Authorization')).toBe(false);
      expect(request.headers.has('X-School-Id')).toBe(false);
    } finally {
      api.defaults.adapter = original;
    }
  });

  it('targets a single campus when assigning a Manager', async () => {
    const put = jest.spyOn(api, 'put').mockResolvedValue({ data: { success: true } });
    await PlatformApi.assignCampusManager('campus', 'manager', true);
    expect(put).toHaveBeenCalledWith('/platform/schools/campus/manager', {
      managerId: 'manager', approveExisting: true,
    });
  });

  it('requests the server-generated gradebook as XLSX in the active school', async () => {
    const get = jest.spyOn(api, 'get').mockResolvedValue({ data: new Uint8Array([80, 75]).buffer });
    await expect(GradingApi.exportGradebook('class')).resolves.toEqual(new Uint8Array([80, 75]));
    expect(get).toHaveBeenCalledWith('/gradebooks/class/export', {
      schoolScoped: true, params: { format: 'xlsx' }, responseType: 'arraybuffer',
    });
  });

  it('routes each administrator to their own screens', () => {
    expect(resolveHomeRouteByRole('school_admin')).toBe('/(school-admin)/school-admin');
    expect(resolveHomeRouteByRole('manager')).toBe('/(manager)/manager');
    expect(resolveHomeRouteByRole('superadmin')).toBe('/(superadmin)/superadmin');
    expect(isRoleAllowed('manager', ['school_admin'])).toBe(false);
    expect(isRoleAllowed('student', ['superadmin'])).toBe(false);
  });

  it('loads Excel downloads as binary from their school-scoped endpoints', async () => {
    const bytes = new Uint8Array([80, 75]);
    const get = jest.spyOn(api, 'get').mockResolvedValue({ data: bytes.buffer });
    await expect(ClassApi.exportClassMembers('class')).resolves.toEqual(bytes);
    await expect(FlashcardApi.downloadImportTemplate('deck')).resolves.toEqual(bytes);
    expect(get).toHaveBeenNthCalledWith(1, '/classes/class/members/export', { schoolScoped: true, responseType: 'arraybuffer' });
    expect(get).toHaveBeenNthCalledWith(2, '/flashcards/decks/deck/import/template', { schoolScoped: true, responseType: 'arraybuffer' });
  });

  it('sends the lower-case Kanban status and column position to the project endpoint', async () => {
    const patch = jest.spyOn(api, 'patch').mockResolvedValue({ data: { success: true } });
    await ProjectsApi.moveTask('project', 'task', 'IN_REVIEW', 2);
    expect(patch).toHaveBeenCalledWith('/projects/project/tasks/task/move',
      { status: 'in_review', targetIndex: 2 }, { schoolScoped: true });
  });

  it('fetches personal Focus history without the active school header', async () => {
    const body = { success: true, data: { items: [], pagination: { page: 2, limit: 10, total: 13, totalPages: 2 } } };
    const adapter = jest.fn<AxiosAdapter>(async config => ({ ...success(config), data: body }));
    const original = api.defaults.adapter;
    api.defaults.adapter = adapter;
    try {
      await expect(FocusApi.getHistory({ page: 2, limit: 10 })).resolves.toEqual(body);
      const request = adapter.mock.calls[0][0];
      expect(request.url).toBe('/focus/sessions/history');
      expect(request.params).toEqual({ page: 2, limit: 10 });
      expect(request.headers.has('X-School-Id')).toBe(false);
    } finally {
      api.defaults.adapter = original;
    }
  });
});

describe('Focus phase clock', () => {
  const session: FocusActivity = {
    id: 'session', timerMode: 'pomodoro', status: 'IN_PROGRESS', phase: 'SHORT_BREAK',
    phaseElapsedMs: 295_000, phaseRemainingMs: 5_000, focusSeconds: 1500,
    startedAt: '2026-12-16T00:00:00Z', endedAt: null, note: '',
  };

  it('counts down the returned break phase and requests a refresh at the boundary', () => {
    expect(readFocusPhase(session, 10_000, 13_400)).toEqual({ seconds: 2, waitingForNextPhase: false });
    expect(readFocusPhase(session, 10_000, 17_000)).toEqual({ seconds: 0, waitingForNextPhase: true });
  });

  it('keeps a paused phase fixed and counts only time since the last stopwatch snapshot', () => {
    expect(readFocusPhase({ ...session, status: 'PAUSED' }, 10_000, 17_000).seconds).toBe(5);
    expect(readFocusPhase({ ...session, timerMode: 'stopwatch' }, 10_000, 17_000).seconds).toBe(302);
  });
});
