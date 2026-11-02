import { isRecord } from '../lib/account-api';
import { videoCatalogue } from './model';
import type { VideoItem, VideoWrite } from './model';

export class VideoApiError extends Error {
  constructor(readonly status: number, readonly code: string | null = null) { super('Video request failed'); }
}

/** Same existing endpoints/cookies. Tokens never enter view state or storage. */
export function createVideoApi(fetcher: typeof fetch, signal: AbortSignal) {
  let csrf = '', signedIn = false, pendingSession: Promise<boolean> | null = null;
  async function request(path: string, method: 'GET'|'POST'|'PUT' = 'GET', body?: unknown): Promise<unknown> {
    if (signal.aborted) throw new Error('Retired video request');
    const response = await fetcher(path, { method, credentials:'same-origin', cache:'no-store', redirect:'error', signal,
      headers:{Accept:'application/json',...(body === undefined ? {} : {'Content-Type':'application/json','X-CSRF-Token':csrf})},
      ...(body === undefined ? {} : {body:JSON.stringify(body)}) });
    if (!response.ok) {
      const data: unknown = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403 && method !== 'GET') { csrf = ''; signedIn = false; }
      throw new VideoApiError(response.status,isRecord(data) && isRecord(data.error) && typeof data.error.code === 'string' ? data.error.code : null);
    }
    return response.json();
  }
  async function refreshSession(): Promise<boolean> {
    try {
      const data = await request('/api/auth/me');
      if (signal.aborted) return false;
      signedIn = isRecord(data) && isRecord(data.user) && typeof data.csrfToken === 'string' && Boolean(data.csrfToken);
      csrf = signedIn && isRecord(data) ? String(data.csrfToken) : '';
      return signedIn;
    } catch (error) { if (error instanceof VideoApiError && error.status === 401) return false; throw error; }
  }
  const session = () => {
    if (!pendingSession) pendingSession = refreshSession().finally(() => { pendingSession = null; });
    return pendingSession;
  };
  async function savedIds(): Promise<Set<string>> {
    const saved = new Set<string>(), seen = new Set<string>(); let cursor = '';
    do {
      const data = await request(`/api/saved-items${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`);
      if (!isRecord(data) || !Array.isArray(data.savedItems)) throw new Error('Invalid saved-video response');
      for (const item of data.savedItems) if (isRecord(item) && item.itemType === 'video' && typeof item.itemKey === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(item.itemKey)) saved.add(item.itemKey);
      if (data.nextCursor == null) return saved;
      if (typeof data.nextCursor !== 'string' || !/^[A-Za-z0-9_-]{1,240}$/.test(data.nextCursor) || seen.has(data.nextCursor) || seen.size >= 20) throw new Error('Invalid saved-video cursor');
      cursor = data.nextCursor; seen.add(cursor);
    } while (!signal.aborted);
    throw new Error('Retired saved-video request');
  }
  async function save(item: VideoItem, title: string, note: string, url: string): Promise<'saved'|'login'> {
    if (!await session()) return 'login';
    await request('/api/saved-items','POST',{itemType:'video',itemKey:item.id,title,metadata:{url,videoId:item.videoId,note}});
    return 'saved';
  }
  async function publish(id: string, value: VideoWrite): Promise<'saved'|'login'> {
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)) throw new Error('Invalid video identity');
    if (!await session()) return 'login';
    await request(`/api/video-editor/${id}`,'PUT',value);
    return 'saved';
  }
  return { session, signedIn:()=>signedIn, savedIds, save, publish,
    catalogue: async () => videoCatalogue(await request('/api/videos')),
    editor: async () => videoCatalogue(await request('/api/video-editor'),false),
  };
}
export type VideoApi = ReturnType<typeof createVideoApi>;
