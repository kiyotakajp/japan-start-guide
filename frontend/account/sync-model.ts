export interface SyncedRoute {
  itemType: string; itemKey: string; metadata?: { answers?: unknown }; [key: string]: unknown;
}
interface AccountReply {
  csrfToken?: string; savedItems?: SyncedRoute[]; nextCursor?: string | null; error?: { code?: string };
}
export type SyncFetch = (path: string, options: RequestInit) => Promise<{ ok: boolean; json: () => Promise<AccountReply> }>;
/** One session/CSRF owner. JSON payloads and the reviewed-trip conflict contract
 * stay at the existing endpoints; this module does not clone an account store. */
export function createAccountSync(fetch: SyncFetch, showLimitNotice: () => void) {
  let csrfToken = '';
  const ready = fetch('/api/auth/me', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
    .then(async response => {
      if (!response.ok) return false;
      const payload = await response.json(); csrfToken = payload.csrfToken || ''; return Boolean(csrfToken);
    }).catch(() => false);
  async function request(path: string, options: RequestInit) {
    if (!(await ready)) return false;
    const response = await fetch(path, { ...options, credentials: 'same-origin', headers: {
      Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken, ...(options.headers || {}),
    } });
    if (!response.ok) {
      const payload = await response.json().catch((): AccountReply => ({}));
      if (payload.error?.code === 'SAVED_LIMIT_REACHED') showLimitNotice();
    }
    return response.ok;
  }
  async function findPersonalRoute(goal: string) {
    if (!(await ready)) return null;
    let cursor: string | null = null;
    const visited = new Set<string | null>();
    do {
      const response = await fetch(`/api/saved-items${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Saved route unavailable');
      const payload = await response.json();
      const route = payload.savedItems?.find(item => item.itemType === 'route' && item.itemKey === `personal:${goal}`);
      if (route) return route;
      cursor = payload.nextCursor || null;
      if (visited.has(cursor)) break;
      visited.add(cursor);
    } while (cursor);
    return null;
  }
  return Object.freeze({
    ready, findPersonalRoute,
    async loadPersonalRoute(goal: string) { return (await findPersonalRoute(goal))?.metadata?.answers || null; },
    async saveConfirmedTrip(item: Record<string, unknown>, expectedRoute: unknown) {
      if (!(await ready)) return { ok: false, code: 'AUTH_REQUIRED' };
      const response = await fetch('/api/saved-items', { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken }, body: JSON.stringify({ ...item, expectedRoute }) });
      const payload = await response.json().catch((): AccountReply => ({}));
      return { ok: response.ok, code: payload.error?.code || '' };
    },
    saveItem(item: unknown) { return request('/api/saved-items', { method: 'POST', body: JSON.stringify(item) }); },
    saveChecklistItems(items: unknown) { return request('/api/checklist-items/import', { method: 'POST', body: JSON.stringify({ items }) }); },
    removeItem(itemType: string, itemKey: string) { return request(`/api/saved-items?${new URLSearchParams({ itemType, itemKey })}`, { method: 'DELETE' }); },
  });
}
export type AccountSync = ReturnType<typeof createAccountSync>;
