import type { Language } from '../lib/i18n';

export const placeStatuses = ['visited', 'want', 'favorite'] as const;
export type PlaceStatus = typeof placeStatuses[number];
export const customCopyKeys = ['heading', 'add', 'name', 'note', 'save', 'focus', 'delete', 'visited', 'want', 'favorite', 'none', 'buttonVisited', 'buttonWant', 'buttonFavorite'] as const;
export interface CustomPlaceView { id: string; name: string; note: string; status: PlaceStatus | 'none' }
export interface CustomPlacesView { language: Language; copy: Record<typeof customCopyKeys[number], string>; items: CustomPlaceView[] }
export interface PlaceCoordinates { lat: number; lng: number }
export interface CustomPlaceDraft { name: string; note: string; status: PlaceStatus }
export function isPlaceStatus(value: unknown): value is PlaceStatus { return placeStatuses.some(status => status === value); }
export function isPlaceCoordinates(value: PlaceCoordinates): boolean {
  return Number.isFinite(value.lat) && Math.abs(value.lat) <= 90 && Number.isFinite(value.lng) && Math.abs(value.lng) <= 180;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected place record');
  return value as Record<string, unknown>;
}
function text(value: unknown, limit: number): string {
  if (typeof value !== 'string' || value.length > limit) throw Error('Expected place text');
  return value;
}
// Detached presentation only. The existing host remains the sole saved-place store.
export function readCustomPlaces(raw: unknown): CustomPlacesView | null {
  try {
    const source = record(raw), copy = record(source.copy);
    if (source.language !== 'ru' && source.language !== 'en' && source.language !== 'jp') return null;
    if (!Array.isArray(source.items) || source.items.length > 2000) return null;
    const items = source.items.map((value): CustomPlaceView => {
      const item = record(value), id = text(item.id, 1000);
      if (!id || (!isPlaceStatus(item.status) && item.status !== 'none')) throw Error('Invalid place identity/status');
      return { id, name: text(item.name, 16000), note: text(item.note, 65536), status: item.status };
    });
    if (new Set(items.map(item => item.id)).size !== items.length) return null;
    return { language: source.language, items, copy: Object.fromEntries(customCopyKeys.map(key => [key, text(copy[key], 16000)])) as CustomPlacesView['copy'] };
  } catch { return null; }
}
