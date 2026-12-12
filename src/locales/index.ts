import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { vi, TranslationDict } from './vi';
import { en } from './en';
import { AppLanguage, prefsStorage } from '../services/storage/prefsStorage';

export const DICTIONARIES: Record<AppLanguage, TranslationDict> = { vi, en };

interface LanguageContextValue {
  language: AppLanguage;
  t: TranslationDict;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  toggleLanguage: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<AppLanguage>('vi');

  useEffect(() => {
    prefsStorage.getLanguage().then((saved) => setLangState(saved));
  }, []);

  const setLanguage = useCallback(async (lang: AppLanguage) => {
    setLangState(lang);
    await prefsStorage.setLanguage(lang);
  }, []);

  const toggleLanguage = useCallback(async () => {
    const next: AppLanguage = language === 'vi' ? 'en' : 'vi';
    await setLanguage(next);
  }, [language, setLanguage]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      t: DICTIONARIES[language],
      setLanguage,
      toggleLanguage,
    }),
    [language, setLanguage, toggleLanguage]
  );

  return React.createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
