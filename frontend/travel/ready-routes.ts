import type { Language } from '../lib/i18n';

export const routeFilters = ['all', 'classic', 'culture', 'food', 'shopping', 'nature'] as const;
export type RouteFilter = typeof routeFilters[number];
export type RouteSection = 'plan' | 'transport' | 'places' | 'advice';
export const routeCopyKeys = ['cost', 'cities', 'active', 'map', 'clear', 'plan', 'transport', 'places', 'advice', 'emptyTitle', 'emptyText', 'budget', 'budgetHint', 'flipOpen', 'tips', 'flipBack'] as const;
export interface ReadyRoute {
  id: string; icon: string; category: Exclude<RouteFilter, 'all'>; categoryLabel: string;
  title: string; summary: string; days: number; cover: string; cities: string[];
  budget: { amount: string; note: string }; plan: { day: string; text: string }[];
  transport: string; places: string[]; advice: string[];
}
export interface ReadyRoutesView {
  language: Language; filter: RouteFilter; activeRouteId: string | null;
  copy: Record<typeof routeCopyKeys[number], string>;
  filters: { id: RouteFilter; label: string }[]; items: ReadyRoute[];
}
export function isRouteFilter(value: unknown): value is RouteFilter {
  return routeFilters.some(filter => filter === value);
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected route record');
  return value as Record<string, unknown>;
}
function text(value: unknown, limit = 12000): string {
  if (typeof value !== 'string' || value.length > limit) throw Error('Expected route text');
  return value;
}
function list<T>(value: unknown, read: (value: unknown) => T, limit = 100): T[] {
  if (!Array.isArray(value) || value.length > limit) throw Error('Expected route list');
  return value.map(read);
}
// The catalogue, translations and yen estimate remain in the existing data/model.
// Copy a bounded, text-only projection: never accept HTML, remote assets or commands.
export function readReadyRoutes(value: unknown): ReadyRoutesView | null {
  try {
    const source = record(value), copy = record(source.copy);
    if ((source.language !== 'ru' && source.language !== 'en' && source.language !== 'jp') || !isRouteFilter(source.filter)) return null;
    const items = list(source.items, value => {
      const item = record(value), budget = record(item.budget), id = text(item.id, 64);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !isRouteFilter(item.category) || item.category === 'all') throw Error('Invalid route identity');
      if (typeof item.days !== 'number' || !Number.isInteger(item.days) || item.days < 1 || item.days > 60) throw Error('Invalid route duration');
      const cover = text(item.cover, 250);
      if (cover !== `assets/images/travel/ready-routes/portrait-v2/${id}.webp`) throw Error('Invalid route cover');
      return { id, icon: text(item.icon, 32), category: item.category, categoryLabel: text(item.categoryLabel, 500),
        title: text(item.title, 500), summary: text(item.summary), days: item.days, cover,
        cities: list(item.cities, value => text(value, 500), 30), budget: { amount: text(budget.amount, 500), note: text(budget.note) },
        plan: list(item.plan, value => { const day = record(value); return { day: text(day.day, 500), text: text(day.text) }; }, 60),
        transport: text(item.transport), places: list(item.places, value => text(value)), advice: list(item.advice, value => text(value)),
      } satisfies ReadyRoute;
    }, 50);
    if (new Set(items.map(item => item.id)).size !== items.length) return null;
    const activeRouteId = source.activeRouteId === null ? null : text(source.activeRouteId, 64);
    if (activeRouteId !== null && !items.some(item => item.id === activeRouteId)) return null;
    const filters = list(source.filters, value => {
      const filter = record(value); if (!isRouteFilter(filter.id)) throw Error('Invalid filter');
      return { id: filter.id, label: text(filter.label, 500) };
    }, routeFilters.length);
    if (filters.length !== routeFilters.length || routeFilters.some((id, index) => filters[index]?.id !== id)) return null;
    return { language: source.language, filter: source.filter, activeRouteId,
      copy: Object.fromEntries(routeCopyKeys.map(key => [key, text(copy[key])])) as ReadyRoutesView['copy'], filters, items };
  } catch { return null; }
}
export function routeDuration(days: number, language: Language): string {
  if (language === 'jp') return `${days}日間`;
  if (language === 'en') return `${days} ${days === 1 ? 'day' : 'days'}`;
  const unit = { one: 'день', few: 'дня', many: 'дней', other: 'дня', zero: 'дней', two: 'дня' }[new Intl.PluralRules('ru').select(days)];
  return `${days} ${unit}`;
}
export function routeYenShortcut(amount: string): number[] | null {
  if (!/^¥(?:\d+|\d{1,3}(?:,\d{3})+)(?:[–-]¥?(?:\d+|\d{1,3}(?:,\d{3})+))?$/.test(amount)) return null;
  const values = amount.replaceAll('¥', '').split(/[–-]/).map(value => Number(value.replaceAll(',', '')));
  return values.every(value => Number.isSafeInteger(value) && value >= 0 && value <= 1e12)
    && values[0]! <= values.at(-1)! ? values : null;
}
