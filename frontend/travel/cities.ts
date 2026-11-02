import type { Language } from '../lib/i18n';

export const citySeasons = ['all', 'spring', 'summer', 'autumn', 'winter'] as const;
export type CitySeason = typeof citySeasons[number];
export const cityCopyKeys = ['heading', 'intro', 'selectLabel', 'selectDefault', 'recommended', 'recommendedHint', 'placesTitle', 'placesHint', 'back', 'open', 'focus', 'crowdHigh', 'crowdMedium', 'crowdLow'] as const;
export interface TravelPlace { index: number; name: string; description: string; rating: number; tags: string[] }
export interface TravelCity {
  id: string; name: string; description: string; image: string | null; rating: number;
  crowd: 'high' | 'medium' | 'low'; seasons: Exclude<CitySeason, 'all'>[]; tags: string[]; places: TravelPlace[];
}
export interface TravelCitiesView {
  language: Language; season: CitySeason; selectedCityId: string;
  copy: Record<typeof cityCopyKeys[number], string>;
  seasons: { id: CitySeason; label: string }[]; cities: TravelCity[];
}
export function isCitySeason(value: unknown): value is CitySeason { return citySeasons.some(season => season === value); }
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected city record');
  return value as Record<string, unknown>;
}
function text(value: unknown, limit = 12000): string {
  if (typeof value !== 'string' || value.length > limit) throw Error('Expected city text');
  return value;
}
function list<T>(value: unknown, read: (value: unknown, index: number) => T, limit = 80): T[] {
  if (!Array.isArray(value) || value.length > limit) throw Error('Expected city list');
  return value.map(read);
}
function rating(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 5) throw Error('Invalid rating');
  return value;
}
export const cityStars = (value: number) => '★'.repeat(value) + '☆'.repeat(5 - value);
// A detached text projection, not a second catalogue, map state or storage model.
export function readTravelCities(raw: unknown): TravelCitiesView | null {
  try {
    const source = record(raw), copy = record(source.copy);
    if ((source.language !== 'ru' && source.language !== 'en' && source.language !== 'jp') || !isCitySeason(source.season)) return null;
    const cities = list(source.cities, value => {
      const city = record(value), id = text(city.id, 64);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || (city.crowd !== 'high' && city.crowd !== 'medium' && city.crowd !== 'low')) throw Error('Invalid city identity');
      const image = city.image === null ? null : text(city.image, 250);
      if (image !== null && image !== `assets/images/travel/${id}-card.webp`) throw Error('Invalid city photo');
      const seasons = list(city.seasons, value => { if (!isCitySeason(value) || value === 'all') throw Error('Invalid season'); return value; }, 4);
      if (new Set(seasons).size !== seasons.length) throw Error('Duplicate season');
      const places = list(city.places, (value, index) => {
        const place = record(value); if (place.index !== index) throw Error('Invalid place index');
        return { index, name: text(place.name, 500), description: text(place.description), rating: rating(place.rating), tags: list(place.tags, value => text(value, 500), 30) };
      });
      return { id, name: text(city.name, 500), description: text(city.description), image, rating: rating(city.rating),
        crowd: city.crowd, seasons, tags: list(city.tags, value => text(value, 500), 30), places } satisfies TravelCity;
    }, 30);
    if (new Set(cities.map(city => city.id)).size !== cities.length) return null;
    const selectedCityId = text(source.selectedCityId, 64);
    if (selectedCityId && !cities.some(city => city.id === selectedCityId)) return null;
    const seasons = list(source.seasons, value => { const item = record(value); if (!isCitySeason(item.id)) throw Error('Invalid season'); return { id: item.id, label: text(item.label, 500) }; }, 5);
    if (seasons.length !== 5 || citySeasons.some((id, index) => seasons[index]?.id !== id)) return null;
    return { language: source.language, season: source.season, selectedCityId, cities, seasons,
      copy: Object.fromEntries(cityCopyKeys.map(key => [key, text(copy[key])])) as TravelCitiesView['copy'] };
  } catch { return null; }
}
