import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEYS = {
  ACCESS_TOKEN: 'edux_access_token',
  REFRESH_TOKEN: 'edux_refresh_token',
  USER_JSON: 'edux_auth_user',
  REGISTRATION_TRACKING: 'edux_registration_tracking',
} as const;

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      // Ignore web storage restrictions
    }
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Ignore
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export interface StoredUser {
  id: string;
  email?: string;
  username?: string;
  full_name?: string;
  role?: string;
  platform_role?: 'manager' | 'superadmin' | null;
  is_first_login?: boolean;
  must_change_password?: boolean;
  [key: string]: unknown;
}

let sessionWrite = Promise.resolve();
function writeSession(job: () => Promise<void>) {
  const write = sessionWrite.then(job);
  sessionWrite = write.catch(() => {});
  return write;
}

export type RegistrationTracking = { id: string; token: string };

export const secureStorage = {
  async getRegistrationTracking(): Promise<RegistrationTracking | null> {
    const raw = await getItem(KEYS.REGISTRATION_TRACKING);
    if (!raw) return null;
    const value = JSON.parse(raw);
    return typeof value?.id === 'string' && typeof value?.token === 'string' ? value : null;
  },

  async setRegistrationTracking(value: RegistrationTracking): Promise<void> {
    await setItem(KEYS.REGISTRATION_TRACKING, JSON.stringify(value));
  },

  async clearRegistrationTracking(): Promise<void> {
    await deleteItem(KEYS.REGISTRATION_TRACKING);
  },
  async setSession(params: {
    accessToken: string;
    refreshToken?: string | null;
    user: StoredUser;
  }): Promise<void> {
    await writeSession(async () => {
      await setItem(KEYS.ACCESS_TOKEN, params.accessToken);
      if (params.refreshToken) await setItem(KEYS.REFRESH_TOKEN, params.refreshToken);
      else await deleteItem(KEYS.REFRESH_TOKEN);
      await setItem(KEYS.USER_JSON, JSON.stringify(params.user));
    });
  },

  async setTokens(accessToken: string, refreshToken?: string | null): Promise<void> {
    await writeSession(async () => {
      await setItem(KEYS.ACCESS_TOKEN, accessToken);
      if (refreshToken) await setItem(KEYS.REFRESH_TOKEN, refreshToken);
    });
  },

  async getAccessToken(): Promise<string | null> {
    return getItem(KEYS.ACCESS_TOKEN);
  },

  async getRefreshToken(): Promise<string | null> {
    return getItem(KEYS.REFRESH_TOKEN);
  },

  async setUser(user: StoredUser): Promise<void> {
    await writeSession(() => setItem(KEYS.USER_JSON, JSON.stringify(user)));
  },

  async getUser(): Promise<StoredUser | null> {
    const raw = await getItem(KEYS.USER_JSON);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredUser;
    } catch {
      return null;
    }
  },

  async clearSession(): Promise<void> {
    await writeSession(async () => {
      await Promise.all([deleteItem(KEYS.ACCESS_TOKEN), deleteItem(KEYS.REFRESH_TOKEN), deleteItem(KEYS.USER_JSON)]);
    });
  },
};
