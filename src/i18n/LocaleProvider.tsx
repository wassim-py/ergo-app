'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { en, type Dictionary } from './dictionaries/en';
import { ar } from './dictionaries/ar';

export type Locale = 'en' | 'ar';
export type ThemeMode = 'light' | 'dark';

interface AppContextValue {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  t: Dictionary;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const AppSettingsContext = createContext<AppContextValue | null>(null);

function applyLocaleToDom(loc: Locale) {
  if (typeof document === 'undefined') return;
  const dir = loc === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = loc;
  document.documentElement.dir = dir;
  try {
    window.localStorage.setItem('qawam_locale', loc);
  } catch {}
}

function applyThemeToDom(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', mode);
  document.documentElement.classList.toggle('dark', mode === 'dark');
  try {
    window.localStorage.setItem('qawam_theme', mode);
  } catch {}
}

export function LocaleThemeProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');
  const [theme, setThemeState] = useState<ThemeMode>('light');

  useEffect(() => {
    try {
      const savedLocale = (window.localStorage.getItem('qawam_locale') ??
        window.localStorage.getItem('atelier_locale')) as Locale | null;
      const savedTheme = (window.localStorage.getItem('qawam_theme') ??
        window.localStorage.getItem('atelier_theme')) as ThemeMode | null;
      if (savedLocale === 'ar' || savedLocale === 'en') {
        setLocaleState(savedLocale);
        applyLocaleToDom(savedLocale);
      }
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setThemeState(savedTheme);
        applyThemeToDom(savedTheme);
      }
    } catch {}
  }, []);

  useEffect(() => {
    applyLocaleToDom(locale);
  }, [locale]);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    applyLocaleToDom(loc);
  };

  const toggleLocale = () => {
    setLocaleState((prev) => {
      const next: Locale = prev === 'en' ? 'ar' : 'en';
      applyLocaleToDom(next);
      return next;
    });
  };

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    applyThemeToDom(mode);
  };

  const toggleTheme = () => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      applyThemeToDom(next);
      return next;
    });
  };

  const dict: Dictionary = (locale === 'ar' ? ar : en) as unknown as Dictionary;

  return (
    <AppSettingsContext.Provider
      value={{
        locale,
        dir: locale === 'ar' ? 'rtl' : 'ltr',
        t: dict,
        setLocale,
        toggleLocale,
        theme,
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings() {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings must be used inside LocaleThemeProvider');
  }
  return ctx;
}
