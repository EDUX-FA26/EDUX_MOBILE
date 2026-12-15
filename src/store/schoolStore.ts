import { create } from 'zustand';
import {
  SchoolContextService,
  SchoolMembershipItem,
  TenantContext,
} from '../services/api/auth.service';
import { PlatformApi } from '../services/api/platform.service';
import { prefsStorage } from '../services/storage/prefsStorage';
import { clearActiveSchoolId, getSessionRevision, setActiveSchoolId } from './tenantSession';
import { clearAllTenantQueries } from '../config/queryClient';
import { disconnectSocket } from '../config/socket';
import { extractApiErrorMessage } from '../config/api';
import { clearDownloadedFileCache } from '../utils/fileHelper';

export type SchoolResolutionStatus =
  | 'idle'
  | 'loading'
  | 'platform_only'
  | 'selection_required'
  | 'no_school'
  | 'ready'
  | 'error';

export type EffectiveAppRole =
  | 'student'
  | 'lecturer'
  | 'school_admin'
  | 'manager'
  | 'superadmin';

let workspaceRequest = 0;

interface SchoolStoreState {
  status: SchoolResolutionStatus;
  schools: SchoolMembershipItem[];
  currentTenant: TenantContext | null;
  platformRole: 'manager' | 'superadmin' | null;
  error: string | null;
  resolveWorkspace: (params: {
    userId: string;
    globalRole?: string;
    isAuthenticated: boolean;
  }) => Promise<void>;
  selectSchool: (schoolId: string, userId: string) => Promise<boolean>;
  refreshTenant: () => Promise<TenantContext | null>;
  clearSchool: (userId?: string) => Promise<void>;
  getEffectiveRole: () => EffectiveAppRole | null;
}

export const useSchoolStore = create<SchoolStoreState>((set, get) => ({
  status: 'idle',
  schools: [],
  currentTenant: null,
  platformRole: null,
  error: null,

  async resolveWorkspace({ userId, globalRole, isAuthenticated }) {
    const version = ++workspaceRequest;
    const session = getSessionRevision();
    const current = () => version === workspaceRequest && session === getSessionRevision();
    clearActiveSchoolId();
    set({
      status: 'loading',
      schools: [],
      currentTenant: null,
      platformRole: null,
      error: null,
    });

    if (!isAuthenticated || !userId) {
      set({ status: 'idle' });
      return;
    }

    try {
      const normalizedGlobal = (globalRole || '').toLowerCase();
      if (normalizedGlobal === 'superadmin' || normalizedGlobal === 'manager') {
        try {
          const meRes = await PlatformApi.verifyMe();
          const verifiedRole = String(
            meRes?.data?.role || ''
          ).toLowerCase();
          if (!current()) return;
          if (meRes?.data?.userId === userId && (verifiedRole === 'superadmin' || verifiedRole === 'manager')) {
            set({
              platformRole: verifiedRole,
              status: 'platform_only',
              currentTenant: null,
            });
            return;
          }
        } catch {
          // Fall through to school memberships check if /platform/me fails
        }
      }

      const result = await SchoolContextService.getMySchools();
      if (!current()) return;
      const list = Array.isArray(result?.schools) ? result.schools : [];
      set({ schools: list });

      if (list.length === 0) {
        // Double-check platform admin role in case user.role wasn't populated
        try {
          const meRes = await PlatformApi.verifyMe();
          const verifiedRole = String(meRes?.data?.role || '').toLowerCase();
          if (!current()) return;
          if (meRes?.data?.userId === userId && (verifiedRole === 'superadmin' || verifiedRole === 'manager')) {
            set({
              platformRole: verifiedRole,
              status: 'platform_only',
            });
            return;
          }
        } catch {
          // Not a platform admin
        }
        if (!current()) return;
        set({ status: 'no_school' });
        return;
      }

      const savedId = await prefsStorage.getSelectedSchoolId(userId);
      if (!current()) return;
      let chosen = list.find((s) => s.id === savedId);
      if (!chosen && list.length === 1) {
        chosen = list[0];
      }

      if (!chosen) {
        set({ status: 'selection_required' });
        return;
      }

      const ctxRes = await SchoolContextService.verifySchoolContext(chosen.id);
      const tenant = ctxRes?.tenant;
      if (!current()) return;
      if (!tenant || tenant.schoolId !== chosen.id || tenant.userId !== userId) {
        throw new Error('Phản hồi xác minh ngữ cảnh trường học không hợp lệ.');
      }

      await prefsStorage.setSelectedSchoolId(userId, tenant.schoolId);
      if (!current()) return;
      setActiveSchoolId(tenant.schoolId);
      set({
        currentTenant: tenant,
        status: 'ready',
      });
    } catch (err) {
      if (!current()) return;
      clearActiveSchoolId();
      set({
        currentTenant: null,
        status: 'error',
        error: extractApiErrorMessage(err, 'Không thể tải không gian trường học.'),
      });
    }
  },

  async selectSchool(schoolId, userId) {
    if (!get().schools.some(school => school.id === schoolId)) return false;
    const version = ++workspaceRequest;
    const session = getSessionRevision();
    const current = () => version === workspaceRequest && session === getSessionRevision();
    set({ status: 'loading', currentTenant: null, error: null });
    disconnectSocket();
    clearActiveSchoolId();
    clearAllTenantQueries();
    clearDownloadedFileCache();

    try {
      const ctxRes = await SchoolContextService.verifySchoolContext(schoolId);
      const tenant = ctxRes?.tenant;
      if (!current()) return false;
      if (!tenant || tenant.schoolId !== schoolId || tenant.userId !== userId) {
        throw new Error('Không thể xác minh quyền truy cập trường học.');
      }
      await prefsStorage.setSelectedSchoolId(userId, tenant.schoolId);
      if (!current()) return false;
      setActiveSchoolId(tenant.schoolId);
      set({
        currentTenant: tenant,
        status: 'ready',
        error: null,
      });
      return true;
    } catch (err) {
      if (!current()) return false;
      clearActiveSchoolId();
      set({
        currentTenant: null,
        status: 'selection_required',
        error: extractApiErrorMessage(err, 'Không thể chuyển trường học.'),
      });
      return false;
    }
  },

  async refreshTenant() {
    const before = get().currentTenant;
    if (!before) return null;
    const version = workspaceRequest;
    const session = getSessionRevision();
    const { tenant } = await SchoolContextService.verifySchoolContext(before.schoolId);
    if (version !== workspaceRequest || session !== getSessionRevision() ||
        tenant?.schoolId !== before.schoolId || tenant?.userId !== before.userId) return null;
    set({ currentTenant: tenant });
    return tenant;
  },

  async clearSchool(userId) {
    workspaceRequest += 1;
    disconnectSocket();
    clearActiveSchoolId();
    clearAllTenantQueries();
    clearDownloadedFileCache();
    if (userId) {
      await prefsStorage.clearSelectedSchoolId(userId).catch(() => {});
    }
    set({
      currentTenant: null,
      schools: [],
      platformRole: null,
      status: 'idle',
      error: null,
    });
  },

  getEffectiveRole() {
    const state = get();
    if (state.platformRole) return state.platformRole;
    const role = (state.currentTenant?.role || '').toLowerCase();
    if (role === 'student' || role === 'lecturer' || role === 'school_admin') {
      return role;
    }
    if (role === 'admin') return 'school_admin';
    return null;
  },
}));
