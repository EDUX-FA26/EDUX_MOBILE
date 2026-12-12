import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppLanguage = 'vi' | 'en';
export type ThemePreference = 'light' | 'dark' | 'system';

const PREF_KEYS = {
  LANGUAGE: 'edux_pref_language',
  THEME: 'edux_pref_theme',
  SELECTED_SCHOOL_PREFIX: 'edux_selected_school_',
  LOCAL_AI_CHAT_PREFIX: 'edux_local_ai_chat_',
} as const;

export const prefsStorage = {
  async getLanguage(): Promise<AppLanguage> {
    try {
      const value = await AsyncStorage.getItem(PREF_KEYS.LANGUAGE);
      return value === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  },

  async setLanguage(lang: AppLanguage): Promise<void> {
    await AsyncStorage.setItem(PREF_KEYS.LANGUAGE, lang);
  },

  async getTheme(): Promise<ThemePreference> {
    try {
      const value = await AsyncStorage.getItem(PREF_KEYS.THEME);
      if (value === 'dark' || value === 'light' || value === 'system') return value;
      return 'system';
    } catch {
      return 'system';
    }
  },

  async setTheme(mode: ThemePreference): Promise<void> {
    await AsyncStorage.setItem(PREF_KEYS.THEME, mode);
  },

  async getSelectedSchoolId(userId: string): Promise<string | null> {
    if (!userId) return null;
    try {
      return await AsyncStorage.getItem(`${PREF_KEYS.SELECTED_SCHOOL_PREFIX}${userId}`);
    } catch {
      return null;
    }
  },

  async setSelectedSchoolId(userId: string, schoolId: string): Promise<void> {
    if (!userId || !schoolId) return;
    await AsyncStorage.setItem(`${PREF_KEYS.SELECTED_SCHOOL_PREFIX}${userId}`, schoolId);
  },

  async clearSelectedSchoolId(userId: string): Promise<void> {
    if (!userId) return;
    await AsyncStorage.removeItem(`${PREF_KEYS.SELECTED_SCHOOL_PREFIX}${userId}`);
  },

  async getLocalAiChatHistory<T>(userId: string, schoolId: string): Promise<T[]> {
    if (!userId || !schoolId) return [];
    try {
      const raw = await AsyncStorage.getItem(`${PREF_KEYS.LOCAL_AI_CHAT_PREFIX}${userId}_${schoolId}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  },

  async saveLocalAiChatHistory<T>(userId: string, schoolId: string, messages: T[]): Promise<void> {
    if (!userId || !schoolId) return;
    await AsyncStorage.setItem(
      `${PREF_KEYS.LOCAL_AI_CHAT_PREFIX}${userId}_${schoolId}`,
      JSON.stringify(messages.slice(-50))
    );
  },

  async clearLocalAiChatHistory(userId: string, schoolId?: string): Promise<void> {
    if (!userId) return;
    if (schoolId) {
      await AsyncStorage.removeItem(`${PREF_KEYS.LOCAL_AI_CHAT_PREFIX}${userId}_${schoolId}`);
      return;
    }
    const keys = await AsyncStorage.getAllKeys();
    const toRemove = keys.filter((k) => k.startsWith(`${PREF_KEYS.LOCAL_AI_CHAT_PREFIX}${userId}_`));
    if (toRemove.length > 0) {
      await AsyncStorage.multiRemove(toRemove);
    }
  },
};
