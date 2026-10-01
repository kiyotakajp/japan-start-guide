import { normalizePreferences, regions } from './regions';
import type { WorkPreferences, WorkRegion } from './regions';
const key = 'jsg.work-region-choice.v1';
export interface PendingChoice { region: WorkRegion; preferences: WorkPreferences }
export function readPending(): PendingChoice | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!value || typeof value !== 'object') return null;
    const record = value as Record<string,unknown>;
    if (typeof record.savedAt !== 'number' || record.savedAt > Date.now() || Date.now()-record.savedAt > 7*86400000) return null;
    const region = regions.find(region => region.id === record.region);
    return region ? {region, preferences:normalizePreferences(record.preferences)} : null;
  } catch { return null; }
}
export function savePending(region: WorkRegion, preferences: WorkPreferences): boolean {
  try { localStorage.setItem(key,JSON.stringify({region:region.id,preferences:normalizePreferences(preferences),savedAt:Date.now()})); return true; } catch { return false; }
}
export function clearPending() { try { localStorage.removeItem(key); } catch { /* A blocked browser store must not break the current route. */ } }
