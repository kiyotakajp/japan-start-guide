import { createContext, useContext, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import type { PropsWithChildren } from 'react';
import { messages } from '../content/messages';
import {sitePreferences,serverPreferences} from './preferences';
import type {Language,Theme} from './preferences';
export {isLanguage} from './preferences';
export type {Language} from './preferences';

export type MessageKey = keyof typeof messages.ru;
export type Translate = (key: MessageKey) => string;
interface Preferences {
  language: Language;
  theme: Theme;
  setLanguage: (language: Language) => void;
  toggleTheme: () => void;
  t: Translate;
}

const Context = createContext<Preferences | null>(null);
const emptySubscribe=()=>()=>{},serverSnapshot=()=>serverPreferences;

export function PreferencesProvider({ children }: PropsWithChildren) {
  // Match prerendered HTML, then restore before paint. The head bootstrap keeps
  // non-Russian preferences behind a localized status until this commit is ready.
  const [store]=useState(()=>typeof window==='undefined'?null:sitePreferences(window));
  const {language,theme}=useSyncExternalStore(store?.subscribe??emptySubscribe,store?.snapshot??serverSnapshot,serverSnapshot);
  const [restored, setRestored] = useState(false);
  useLayoutEffect(() => {
    store?.restore();setRestored(true);
  }, [store]);
  useLayoutEffect(() => {
    if (restored) window.dispatchEvent(new window.CustomEvent('jsg:language-ready', { detail: { language } }));
  }, [language, restored]);
  const setLanguage = (next: Language) => {
    store?.setLanguage(next);
  };
  const toggleTheme = () => {
    store?.toggleTheme();
  };
  const t: Translate = key => messages[language][key];
  return <Context value={{ language, theme, setLanguage, toggleTheme, t }}>{children}</Context>;
}

export function usePreferences(): Preferences {
  const value = useContext(Context);
  if (!value) throw new Error('PreferencesProvider is required');
  return value;
}
