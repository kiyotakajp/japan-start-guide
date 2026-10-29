// Shared account transport for React tools. Sessions stay in HttpOnly cookies;
// CSRF tokens live only for the request, never in browser storage.
export type ToolResult = 'saved' | 'login' | 'failed' | 'limit' | 'empty';
export const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

export async function session(signal?: AbortSignal): Promise<string | null> {
  const response = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, ...(signal ? { signal } : {}) });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Session unavailable');
  const data: unknown = await response.json();
  return isRecord(data) && isRecord(data.user) && typeof data.csrfToken === 'string' && data.csrfToken ? data.csrfToken : null;
}

export async function write(path: string, body: unknown, signal?: AbortSignal): Promise<ToolResult> {
  try {
    const token = await session(signal); if (!token) return 'login';
    const response = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-Token': token }, body: JSON.stringify(body), ...(signal ? { signal } : {}) });
    if (response.status === 401) return 'login';
    if (response.ok) return 'saved';
    const data: unknown = await response.json().catch(() => null);
    return isRecord(data) && isRecord(data.error) && data.error.code === 'SAVED_LIMIT_REACHED' ? 'limit' : 'failed';
  } catch { return 'failed'; }
}

type FoundItem = { status: 'found'; metadata: unknown };
type FindResult = FoundItem | { status: 'empty' | 'login' | 'failed' };

/** Read every server page, retaining the caller's form on malformed/offline responses. */
export async function findSavedItem(itemType: string, itemKey: string, signal?: AbortSignal): Promise<FindResult> {
  try {
    if (!await session(signal)) return { status: 'login' };
    let cursor = '';
    const seen = new Set<string>();
    do {
      if (signal?.aborted) return { status: 'failed' };
      const response = await fetch(`/api/saved-items${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, ...(signal ? { signal } : {}) });
      if (response.status === 401) return { status: 'login' };
      if (!response.ok) return { status: 'failed' };
      const data: unknown = await response.json();
      if (signal?.aborted) return { status: 'failed' };
      if (!isRecord(data) || !Array.isArray(data.savedItems)) return { status: 'failed' };
      const item = data.savedItems.find((value: unknown) => isRecord(value) && value.itemType === itemType && value.itemKey === itemKey);
      if (isRecord(item)) return { status: 'found', metadata: item.metadata };
      if (data.nextCursor == null) return { status: 'empty' };
      if (typeof data.nextCursor !== 'string' || !/^[A-Za-z0-9_-]{1,240}$/.test(data.nextCursor) || seen.has(data.nextCursor) || seen.size >= 20) return { status: 'failed' };
      cursor = data.nextCursor; seen.add(cursor);
    } while (cursor);
  } catch { /* Never clear a form or saved record on read failure. */ }
  return { status: 'failed' };
}
