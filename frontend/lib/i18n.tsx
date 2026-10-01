import { createContext, useContext, useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { messages } from '../content/messages';
import { readStorage, writeStorage } from './storage';

export type Language = 'ru' | 'en' | 'jp';
export type MessageKey = keyof typeof messages.ru;
export type Translate = (key: MessageKey) => string;
type Theme = 'light' | 'dark';
interface Preferences {
  language: Language;
  theme: Theme;
  setLanguage: (language: Language) => void;
  toggleTheme: () => void;
  t: Translate;
}

export function isLanguage(value: unknown): value is Language {
  return value === 'ru' || value === 'en' || value === 'jp';
}

const Context = createContext<Preferences | null>(null);

export function PreferencesProvider({ children }: PropsWithChildren) {
  // First client render matches prerendered HTML. Restore preferences after hydration.
  const [language, updateLanguage] = useState<Language>('ru');
  const [theme, updateTheme] = useState<Theme>('light');
  useEffect(() => {
    const restore = () => {
      const value = readStorage('siteLanguage');
      updateLanguage(isLanguage(value) ? value : 'ru');
      const savedTheme = readStorage('siteTheme') === 'dark' ? 'dark' : 'light';
      updateTheme(savedTheme);
      document.documentElement.dataset.theme = savedTheme;
    };
    restore();
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === 'siteLanguage' || event.key === 'siteTheme') restore();
    };
    window.addEventListener('storage', storage);
    return () => window.removeEventListener('storage', storage);
  }, []);
  useEffect(() => { document.documentElement.lang = language === 'jp' ? 'ja' : language; }, [language]);
  const setLanguage = (next: Language) => {
    updateLanguage(next);
    writeStorage('siteLanguage', next);
  };
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    updateTheme(next);
    document.documentElement.dataset.theme = next;
    writeStorage('siteTheme', next);
  };
  const t: Translate = key => messages[language][key];
  return <Context value={{ language, theme, setLanguage, toggleTheme, t }}>{children}</Context>;
}

export function usePreferences(): Preferences {
  const value = useContext(Context);
  if (!value) throw new Error('PreferencesProvider is required');
  return value;
}
