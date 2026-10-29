import { createContext, useContext, useLayoutEffect, useState } from 'react';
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
  // Match prerendered HTML, then restore before paint. The head bootstrap keeps
  // non-Russian preferences behind a localized status until this commit is ready.
  const [language, updateLanguage] = useState<Language>('ru');
  const [theme, updateTheme] = useState<Theme>('light');
  const [restored, setRestored] = useState(false);
  useLayoutEffect(() => {
    const restore = () => {
      const value = readStorage('siteLanguage');
      updateLanguage(isLanguage(value) ? value : 'ru');
      const savedTheme = readStorage('siteTheme') === 'dark' ? 'dark' : 'light';
      updateTheme(savedTheme);
      document.documentElement.dataset.theme = savedTheme;
      setRestored(true);
    };
    restore();
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === 'siteLanguage' || event.key === 'siteTheme') restore();
    };
    window.addEventListener('storage', storage);
    window.addEventListener('pageshow', restore);
    return () => { window.removeEventListener('storage', storage); window.removeEventListener('pageshow', restore); };
  }, []);
  useLayoutEffect(() => {
    document.documentElement.lang = language === 'jp' ? 'ja' : language;
    if (restored) window.dispatchEvent(new window.CustomEvent('jsg:language-ready', { detail: { language } }));
  }, [language, restored]);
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
