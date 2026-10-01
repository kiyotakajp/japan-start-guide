import { useEffect, useState } from 'react';
import { catalogSchema } from './catalog';
import type { Catalog } from './catalog';

type Resource = { status: 'loading' | 'error' | 'locked'; catalog: null } | { status: 'ready'; catalog: Catalog };
const denied = (status: number) => status === 401 || status === 403 || status === 503;
export function useCatalog() {
  const [resource, setResource] = useState<Resource>({ status: 'loading', catalog: null });
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let locked = false, checking = false;
    const lock = () => { locked = true; controller.abort(); setResource({ status: 'locked', catalog: null }); };
    const options = { signal: controller.signal, cache: 'no-store' as const, credentials: 'same-origin' as const };
    async function checkAccess() {
      if (checking || locked || controller.signal.aborted) return;
      checking = true;
      try {
        const response = await fetch('/api/map-access', options);
        if (!controller.signal.aborted && denied(response.status)) lock();
        else if (response.ok) {
          const body: unknown = await response.json();
          if (!controller.signal.aborted && (!body || typeof body !== 'object' || !('available' in body) || body.available !== true)) lock();
        }
      } catch { /* An offline check is not a session revocation. */ }
      finally { checking = false; }
    }
    setResource({ status: 'loading', catalog: null });
    void checkAccess();
    void (async () => {
      try {
        const response = await fetch('/react-assets/map-catalog.json', options);
        if (controller.signal.aborted) return;
        // Maintenance responses can be HTML. Check status before parsing JSON.
        if (denied(response.status)) { lock(); return; }
        if (!response.ok) throw new Error('Catalogue unavailable');
        const catalog = catalogSchema.parse(await response.json());
        if (!controller.signal.aborted && !locked) setResource({ status: 'ready', catalog });
      } catch { if (!controller.signal.aborted && !locked) setResource({ status: 'error', catalog: null }); }
    })();
    const visible = () => { if (document.visibilityState === 'visible') void checkAccess(); };
    const pageshow = () => { void checkAccess(); };
    const interval = window.setInterval(() => void checkAccess(), 60_000);
    document.addEventListener('visibilitychange', visible); window.addEventListener('pageshow', pageshow);
    return () => { controller.abort(); window.clearInterval(interval); document.removeEventListener('visibilitychange', visible); window.removeEventListener('pageshow', pageshow); };
  }, [attempt]);
  return { ...resource, retry: () => retry(value => value + 1) };
}
