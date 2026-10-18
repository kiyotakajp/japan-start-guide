import { isPracticalId, type PracticalId } from './practical-model';
import { snapshotValues, validDate } from './practical-calculations';
import { validJlptScope } from './jlpt-calendar';

export type ToolResult = 'saved' | 'login' | 'failed' | 'limit' | 'empty';
export interface PlannedTask { key: string; title: string; dueDate: string }
export async function session(signal?: AbortSignal) {
  const r = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, ...(signal ? { signal } : {}) });
  if (r.status === 401) return null;
  if (!r.ok) throw new Error('Session unavailable');
  const data = await r.json();
  return data?.user && typeof data.csrfToken === 'string' && data.csrfToken ? data.csrfToken as string : null;
}
export async function write(path: string, body: unknown, signal?: AbortSignal): Promise<ToolResult> {
  try {
    const token = await session(signal); if (!token) return 'login';
    const r = await fetch(path, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-Token': token }, body: JSON.stringify(body), ...(signal ? { signal } : {}) });
    if (r.status === 401) return 'login';
    if (r.ok) return 'saved';
    const data = await r.json().catch(() => null);
    return data?.error?.code === 'SAVED_LIMIT_REACHED' ? 'limit' : 'failed';
  } catch { return 'failed'; }
}
export function saveTasks(id: PracticalId, tasks: PlannedTask[]): Promise<ToolResult> {
  if (!isPracticalId(id) || !tasks.length || tasks.length > 12 || tasks.some(t => !/^[a-z0-9-]{1,40}$/.test(t.key) || !t.title.trim() || t.title.length > 200 || (t.dueDate && !validDate(t.dueDate)))) return Promise.resolve('failed');
  // Stable identity, independent of language/date: repeat clicks never reset completion or overwrite edited dates.
  return write('/api/checklist-items/import', { items: tasks.map(t => ({ category: 'guide-tools', itemKey: `${id}:${t.key}`, title: t.title, completed: false, dueDate: t.dueDate || null })) });
}

// Import is intentionally insert-only: it preserves completed tasks and user-edited dates.
export function savePlannerTasks(scope: string, tasks: (PlannedTask & { completed: boolean })[]): Promise<ToolResult> {
  if ((!validJlptScope(scope) && !/^(documents-(admission|student-coe|student-visa|renewal|work-coe|family-coe)|calendar-(study|renewal)-\d{4}-\d{2}-\d{2}|after-school-(college|university|work|home)|work-problems-(wages|overtime|job-loss)|scholarships-(mext|jasso|prearrival|exchange|institution|private)|study-funding-(self|sponsor|mixed)|rental-help-(rent-increase|deposit|repair|early-exit)|family-life-(spouse|child|overseas))$/.test(scope))
    || (scope.startsWith('calendar-') && !validDate(scope.slice(-10)))
    || !tasks.length || tasks.length > 12 || new Set(tasks.map(t => t.key)).size !== tasks.length
    || tasks.some(t => !/^[a-z0-9-]{1,40}$/.test(t.key) || !t.title.trim() || t.title.length > 200 || typeof t.completed !== 'boolean' || (t.dueDate && !validDate(t.dueDate)))) return Promise.resolve('failed');
  return write('/api/checklist-items/import', { items: tasks.map(t => ({ category: 'guide-tools', itemKey: `${scope}:${t.key}`, title: t.title, completed: t.completed, dueDate: t.dueDate || null })) });
}
export function saveSnapshot(kind: 'salary' | 'attendance', values: unknown, title: string, note: string): Promise<ToolResult> {
  const valid = snapshotValues(values, kind);
  if (!valid || !title.trim() || title.length > 180 || note.length > 1000) return Promise.resolve('failed');
  return write('/api/saved-items', { itemType: 'study', itemKey: `tool:${kind}`, title, metadata: { kind: 'guide-tool', guideId: kind, version: 1, values: valid, note, savedAt: new Date().toISOString() } });
}
export async function loadSnapshot(kind: 'salary' | 'attendance'): Promise<{ status: ToolResult | 'loaded'; values?: ReturnType<typeof snapshotValues> }> {
  try {
    const token = await session(); if (!token) return { status: 'login' };
    const r = await fetch('/api/saved-items', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    if (r.status === 401) return { status: 'login' };
    if (!r.ok) return { status: 'failed' };
    const data = await r.json();
    if (!Array.isArray(data.savedItems)) return { status: 'failed' };
    const item = data.savedItems.find((x: { itemType?: unknown; itemKey?: unknown }) => x?.itemType === 'study' && x.itemKey === `tool:${kind}`);
    if (!item) return { status: 'empty' };
    const values = item.metadata?.version === 1 ? snapshotValues(item.metadata.values, kind) : null;
    return values ? { status: 'loaded', values } : { status: 'failed' };
  } catch { return { status: 'failed' }; }
}
