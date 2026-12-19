import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { ColorPalette, DARK_COLORS, LIGHT_COLORS } from './tokens';
import { prefsStorage, ThemePreference } from '../services/storage/prefsStorage';

interface ThemeContextValue {
  studentUI?: boolean;
  preference: ThemePreference;
  resolvedMode: 'light' | 'dark';
  colors: ColorPalette;
  isDark: boolean;
  setThemePreference: (mode: ThemePreference) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('light');

  useEffect(() => {
    prefsStorage.getTheme().then((saved) => {
      if (saved) setPreference(saved);
    });
  }, []);

  const setThemePreference = useCallback(async (mode: ThemePreference) => {
    setPreference(mode);
    await prefsStorage.setTheme(mode);
  }, []);

  const resolvedMode: 'light' | 'dark' =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const toggleTheme = useCallback(async () => {
    const next: ThemePreference = resolvedMode === 'dark' ? 'light' : 'dark';
    await setThemePreference(next);
  }, [resolvedMode, setThemePreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedMode,
      colors: resolvedMode === 'dark' ? DARK_COLORS : LIGHT_COLORS,
      isDark: resolvedMode === 'dark',
      setThemePreference,
      toggleTheme,
    }),
    [preference, resolvedMode, setThemePreference, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Reuse the saved preference and toggle without changing other portals.
export function StudentTheme({ children }: { children: React.ReactNode }) {
  const parent = useAppTheme();
  const value = useMemo(() => ({
    ...parent, studentUI: true,
    colors: {
      ...parent.colors,
      ...(parent.isDark ? {
        background: '#0C1425', card: '#172338', surface: '#121E32', surfaceMuted: '#21314B',
        border: '#2C3D58', textMuted: '#ACBBD1', primarySoft: '#39271F', primaryDark: '#FFAF74',
        primary: '#CA500D', primaryBorder: '#874827', tabInactive: '#B4C1D7',
      } : {
        background: '#F4F6FB', text: '#142440', card: '#FFFFFF', surfaceMuted: '#EDF2FA',
        primary: '#C74809', primaryDark: '#AC3905', primarySoft: '#FFF0E5', border: '#DEE5EF',
        textMuted: '#566783', warning: '#975200', success: '#087957', tabInactive: '#546581',
      }),
    },
  }), [parent]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used inside AppThemeProvider');
  }
  return ctx;
}
