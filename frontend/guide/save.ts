import { isGuideId } from './content';
import type { Guide, Localized } from './content';

export type SaveResult = 'saved' | 'login' | 'failed' | 'limit';
// Explicit click only. Existing session + CSRF, no new endpoint or credentials in storage.
export async function saveGuide(guide: Guide, language: keyof Localized, signal?: AbortSignal): Promise<SaveResult> {
  if (!isGuideId(guide.id)) return 'failed';
  try {
    const session = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, signal: signal ?? null });
    if (session.status === 401) return 'login';
    if (!session.ok) return 'failed';
    const auth: unknown = await session.json();
    if (!auth || typeof auth !== 'object' || !('csrfToken' in auth) || typeof auth.csrfToken !== 'string' || !auth.csrfToken || !('user' in auth) || !auth.user) return 'login';
    const response = await fetch('/api/saved-items', {
      method: 'POST', credentials: 'same-origin', signal: signal ?? null,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-Token': auth.csrfToken },
      body: JSON.stringify({ itemType: 'study', itemKey: `guide:${guide.id}`, title: guide.title[language], metadata: { kind: 'guide', note: guide.summary[language], guideId: guide.id } }),
    });
    if (response.status === 401) return 'login';
    if (response.ok) return 'saved';
    const error = await response.json().catch(() => null);
    return error?.error?.code === 'SAVED_LIMIT_REACHED' ? 'limit' : 'failed';
  } catch { return 'failed'; }
}
