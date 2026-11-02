import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { createVideoApi } from './api';
import { createVideoController, initialVideoState } from './controller';
import type { VideoController } from './controller';
import { videoText } from './copy';

export function useVideoPage() {
  const { language } = usePreferences(), languageRef = useRef(language);
  languageRef.current = language;
  const [state, setState] = useState(initialVideoState);
  const controller = useRef<VideoController | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const api = createVideoApi((...args) => window.fetch(...args), abort.signal);
    const current = createVideoController({ api, language: () => languageRef.current,
      href: () => window.location.href, replaceHref: href => window.history.replaceState(null, '', href),
      mobile: () => window.matchMedia('(max-width: 820px)').matches,
      copy: value => window.navigator.clipboard.writeText(value),
      confirmDiscard: () => window.confirm(videoText(languageRef.current, 'confirmLeave')),
      newId: () => `video-${window.crypto.randomUUID()}`,
    });
    controller.current = current;
    const unsubscribe = current.subscribe(() => setState(current.snapshot()));
    setState(current.snapshot()); current.start();
    const hash = () => current.hashChanged();
    const leave = (event: BeforeUnloadEvent) => { if (current.snapshot().editor?.dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('hashchange', hash); window.addEventListener('beforeunload', leave);
    return () => { unsubscribe(); current.retire(); abort.abort(); window.removeEventListener('hashchange', hash); window.removeEventListener('beforeunload', leave); if (controller.current === current) controller.current = null; };
  }, []);
  useEffect(() => { controller.current?.languageChanged(); }, [language]);
  return { state, controller, language };
}
