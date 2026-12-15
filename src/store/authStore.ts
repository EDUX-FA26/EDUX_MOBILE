import { create } from 'zustand';
import { AuthService } from '../services/api/auth.service';
import { secureStorage, StoredUser } from '../services/storage/secureStorage';
import { prefsStorage } from '../services/storage/prefsStorage';
import {
  getSessionRevision,
  invalidateSession,
  setInMemoryAccessToken,
} from './tenantSession';
import { clearAllTenantQueries } from '../config/queryClient';
import { disconnectSocket } from '../config/socket';
import { extractApiErrorMessage, registerTokenRefreshHandler, registerUnauthorizedHandler } from '../config/api';
import { clearDownloadedFileCache } from '../utils/fileHelper';

interface AuthState {
  user: StoredUser | null;
  accessToken: string | null;
  bootstrapped: boolean;
  isLoading: boolean;
  error: string | null;
  bootstrap: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string; user?: StoredUser }>;
  googleLogin: (credential: string) => Promise<{ ok: boolean; error?: string; user?: StoredUser }>;
  updateUser: (user: StoredUser) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => {
  const clearSessionState = async () => {
    const prevUserId = get().user?.id;
    disconnectSocket();
    invalidateSession();
    clearAllTenantQueries();
    clearDownloadedFileCache();
    set({ user: null, accessToken: null, error: null, isLoading: false });
    await secureStorage.clearSession();
    if (prevUserId) {
      await prefsStorage.clearSelectedSchoolId(prevUserId).catch(() => {});
    }
  };

  registerUnauthorizedHandler(clearSessionState);
  registerTokenRefreshHandler(accessToken => set({ accessToken }));

  return {
    user: null,
    accessToken: null,
    bootstrapped: false,
    isLoading: false,
    error: null,

    async bootstrap() {
      const revision = getSessionRevision();
      try {
        const [token, user] = await Promise.all([
          secureStorage.getAccessToken(),
          secureStorage.getUser(),
        ]);
        if (revision !== getSessionRevision()) return;
        if (token && user) {
          setInMemoryAccessToken(token);
          set({ accessToken: token, user, bootstrapped: true });
        } else {
          await clearSessionState();
          set({ bootstrapped: true });
        }
      } catch {
        set({ bootstrapped: true });
      }
    },

    async login(identifier, password) {
      const revision = invalidateSession();
      disconnectSocket();
      clearAllTenantQueries();
      clearDownloadedFileCache();
      set({ user: null, accessToken: null, isLoading: true, error: null });
      try {
        await secureStorage.clearSession();
        if (revision !== getSessionRevision()) return { ok: false };
        const res = await AuthService.login(identifier.trim(), password);
        const session = res?.data;
        if (!session?.accessToken || !session?.user) {
          throw new Error('Phản hồi đăng nhập không hợp lệ.');
        }
        if (revision !== getSessionRevision()) return { ok: false };
        await secureStorage.setSession({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          user: session.user,
        });
        if (revision !== getSessionRevision()) return { ok: false };
        setInMemoryAccessToken(session.accessToken);
        set({
          user: session.user,
          accessToken: session.accessToken,
          isLoading: false,
          error: null,
        });
        return { ok: true, user: session.user };
      } catch (err) {
        if (revision !== getSessionRevision()) return { ok: false };
        const msg = extractApiErrorMessage(err, 'Đăng nhập thất bại. Vui lòng kiểm tra thông tin.');
        set({ isLoading: false, error: msg });
        return { ok: false, error: msg };
      }
    },

    async googleLogin(credential) {
      const revision = invalidateSession();
      disconnectSocket();
      clearAllTenantQueries();
      clearDownloadedFileCache();
      set({ user: null, accessToken: null, isLoading: true, error: null });
      try {
        await secureStorage.clearSession();
        if (revision !== getSessionRevision()) return { ok: false };
        const res = await AuthService.googleLogin(credential);
        const session = res?.data;
        if (!session?.accessToken || !session?.user) {
          throw new Error('Phản hồi Google Login không hợp lệ.');
        }
        if (revision !== getSessionRevision()) return { ok: false };
        await secureStorage.setSession({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          user: session.user,
        });
        if (revision !== getSessionRevision()) return { ok: false };
        setInMemoryAccessToken(session.accessToken);
        set({
          user: session.user,
          accessToken: session.accessToken,
          isLoading: false,
          error: null,
        });
        return { ok: true, user: session.user };
      } catch (err) {
        if (revision !== getSessionRevision()) return { ok: false };
        const msg = extractApiErrorMessage(err, 'Đăng nhập Google thất bại.');
        set({ isLoading: false, error: msg });
        return { ok: false, error: msg };
      }
    },

    async updateUser(user) {
      const revision = getSessionRevision();
      if (get().user?.id !== user.id) return;
      await secureStorage.setUser(user);
      if (revision === getSessionRevision()) set({ user });
    },

    async logout() {
      const revision = getSessionRevision();
      try {
        if (get().accessToken) {
          await AuthService.logout();
        }
      } catch {
        // Clear local session regardless of server response
      } finally {
        if (revision === getSessionRevision()) await clearSessionState();
      }
    },

    clearError() {
      set({ error: null });
    },
  };
});
