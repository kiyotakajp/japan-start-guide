import { useEffect, useRef, useState } from 'react';
import type { Language } from '../lib/i18n';
import type { Guide, GuideId } from './content';
import { saveGuide } from './save';
import type { SaveResult } from './save';

export type GuideSaveStatus = SaveResult | 'saving' | undefined;

// One save state per article, retained while filtering or opening its detail view.
// No session or saved-item requests until the visitor explicitly presses Save.
export function useGuideSaves(language: Language) {
  const [statuses, setStatuses] = useState<Partial<Record<GuideId, GuideSaveStatus>>>({});
  const requests = useRef(new Map<GuideId, AbortController>());
  const confirmed = useRef(new Set<GuideId>());
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; for (const request of requests.current.values()) request.abort(); requests.current.clear(); };
  }, []);
  async function save(guide: Guide) {
    if (requests.current.has(guide.id) || confirmed.current.has(guide.id)) return;
    const request = new AbortController(); requests.current.set(guide.id, request);
    const timeout = setTimeout(() => request.abort(), 15000);
    setStatuses(current => ({ ...current, [guide.id]: 'saving' }));
    try {
      const result = await saveGuide(guide, language, request.signal);
      if (mounted.current && requests.current.get(guide.id) === request) {
        if (result === 'saved') confirmed.current.add(guide.id);
        setStatuses(current => ({ ...current, [guide.id]: result }));
      }
    } finally {
      clearTimeout(timeout);
      if (requests.current.get(guide.id) === request) requests.current.delete(guide.id);
    }
  }
  return { statuses, save };
}
