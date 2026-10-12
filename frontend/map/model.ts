import { fieldIds, institutionTypes } from './catalog';
import * as studyContext from '../route/study-context';
import type { Catalog, Field, InstitutionType, Programme, School } from './catalog';

const cityRows = [
  ['sapporo', 'Sapporo', 43.0618, 141.3545, 'north', 'Саппоро', '札幌', 1],
  ['sendai', 'Sendai', 38.2682, 140.8694, 'north', 'Сендай', '仙台', 1],
  ['tokyo', 'Tokyo', 35.6812, 139.7671, 'kanto', 'Токио', '東京', 1],
  ['yokohama', 'Yokohama', 35.4437, 139.6380, 'kanto', 'Йокогама', '横浜', 0],
  ['tsukuba', 'Tsukuba', 36.0835, 140.0764, 'kanto', 'Цукуба', 'つくば', 0],
  ['nagano', 'Nagano', 36.6486, 138.1948, 'chubu', 'Нагано', '長野', 0],
  ['kanazawa', 'Kanazawa', 36.5613, 136.6562, 'chubu', 'Канадзава', '金沢', 0],
  ['nagoya', 'Nagoya', 35.1815, 136.9066, 'chubu', 'Нагоя', '名古屋', 1],
  ['okazaki', 'Okazaki', 34.9541, 137.1744, 'chubu', 'Окадзаки', '岡崎', 0],
  ['kyoto', 'Kyoto', 35.0116, 135.7681, 'kansai', 'Киото', '京都', 1],
  ['osaka', 'Osaka', 34.6937, 135.5023, 'kansai', 'Осака', '大阪', 1],
  ['kobe', 'Kobe', 34.6901, 135.1955, 'kansai', 'Кобе', '神戸', 0],
  ['nara', 'Nara', 34.6851, 135.8050, 'kansai', 'Нара', '奈良', 0],
  ['hiroshima', 'Hiroshima', 34.3853, 132.4553, 'west', 'Хиросима', '広島', 0],
  ['higashihiroshima', 'Higashihiroshima', 34.4260, 132.7433, 'west', 'Хигасихиросима', '東広島', 0],
  ['fukuoka', 'Fukuoka', 33.5902, 130.4017, 'south', 'Фукуока', '福岡', 1],
  ['beppu', 'Beppu', 33.2846, 131.4912, 'south', 'Беппу', '別府', 0],
  ['kumamoto', 'Kumamoto', 32.8031, 130.7079, 'south', 'Кумамото', '熊本', 0],
  ['kagoshima', 'Kagoshima', 31.5966, 130.5571, 'south', 'Кагосима', '鹿児島', 0],
  ['okinawa', 'Okinawa', 26.2124, 127.6809, 'south', 'Окинава · регион', '沖縄・地域', 1],
] as const;
export const cities = cityRows.map(([id, key, lat, lng, region, ru, jp, major]) => ({ id, key, lat, lng, region, ru, en: id === 'okinawa' ? 'Okinawa · region' : key, jp, major: Boolean(major), area: id === 'okinawa' }));
export type City = typeof cities[number];
export type CityId = City['id'];
export const paths = ['all', 'language', 'language-university', 'language-college', 'study-work', 'university', 'college'] as const;
export type Path = typeof paths[number];
export type Teaching = 'any' | 'japanese' | 'english' | 'both';
export type TeachingChoice = 'japanese' | 'english';
export interface Filters { path: Path; teaching: Teaching; fields: Field[]; region: City['region'] | 'any'; japanese: 'unknown' | 'none' | 'n5' | 'n3' | 'n2'; goal?: 'work' | 'move'; preparation?: 'school' | 'skip' }
export const fieldPatterns: Record<Field, RegExp> = {
  it: /\bit\b|computer|software|information|информ|программ|情報/i,
  engineering: /engineer|инжен|robot|робот|工学/i,
  business: /business|econom|management|бизнес|эконом|управ|経営|経済/i,
  science: /science|biology|chemistry|наук|биолог|хими|理学/i,
  international: /international|global|международ|国際/i,
  design: /design|illustration|cg\b|дизайн|иллюстр|デザイン/i,
  game: /game|anime|manga|animation|игр|аниме|манга|ゲーム/i,
  tourism: /tourism|hotel|hospitality|туризм|отел|гостини|観光|ホテル/i,
};
const member = <T extends string>(values: readonly T[], value: unknown, fallback: T): T => values.find(item => item === value) ?? fallback;
export const isField = (value: unknown): value is Field => fieldIds.some(field => field === value);
export function normalize(input: unknown = {}): Filters {
  const value = input && typeof input === 'object' ? input as Record<string, unknown> : {};
  return {
    path: member(paths, value.path, 'all'), teaching: member(['any', 'japanese', 'english', 'both'], value.teaching, 'any'),
    fields: [...new Set(Array.isArray(value.fields) ? value.fields.filter(isField) : [])],
    region: member(['any', 'north', 'kanto', 'chubu', 'kansai', 'west', 'south'], value.region, 'any'),
    japanese: member(['unknown', 'none', 'n5', 'n3', 'n2'], value.japanese, 'unknown'),
    ...(value.goal === 'work' || value.goal === 'move' ? { goal: value.goal } : {}),
    ...(member(paths, value.path, 'all') === 'all' && (value.preparation === 'school' || value.preparation === 'skip') ? { preparation: value.preparation } : {}),
  };
}
export function teachingChoices(value: Teaching): TeachingChoice[] {
  return value === 'both' ? ['japanese', 'english'] : value === 'any' ? [] : [value];
}
export function toggleTeaching(value: Teaching, choice: TeachingChoice): Teaching {
  const selected = new Set(teachingChoices(value));
  if (selected.has(choice)) selected.delete(choice); else selected.add(choice);
  return selected.size === 2 ? 'both' : [...selected][0] ?? 'any';
}
export function stages(state: Filters): readonly (readonly InstitutionType[])[] {
  switch (state.path) {
    case 'language-university': return [['language'], ['university']];
    case 'language-college': return [['language'], ['college']];
    case 'study-work': return [['language'], ['university', 'college']];
    case 'all': return [institutionTypes];
    default: return [[state.path]];
  }
}
export interface MatchedSchool extends School { english: Programme[] }
export type Failure = 'region' | 'no-data' | 'missing-language' | 'missing-university' | 'missing-college' | 'missing-study';
export interface CityResult {
  city: City; available: School[]; stageItems: MatchedSchool[][]; failures: Failure[];
  hasWorkProfile?: boolean;
  matches: boolean; counts: Record<InstitutionType, number>; allCounts: Record<InstitutionType, number>;
}
const hasJapanese = (item: School) => studyContext.hasJapanese(item.type, item.level);
const counts = (items: School[]): Record<InstitutionType, number> => ({ language: items.filter(item => item.type === 'language').length, university: items.filter(item => item.type === 'university').length, college: items.filter(item => item.type === 'college').length });
export function matchCity(city: City, state: Filters, catalog: Catalog): CityResult {
  const required = stages(state);
  const available = catalog.schools.filter(item => item.cities.includes(city.key));
  const filtered: MatchedSchool[] = [];
  for (const item of available) {
    const languageFirst = item.type === 'language' && required.length > 1;
    let english: Programme[] = [];
    if (state.teaching !== 'any' && !languageFirst) {
      const selected = teachingChoices(state.teaching);
      if (selected.includes('english')) english = catalog.programmes.filter(programme => programme.schoolId === item.id && programme.cities.includes(city.key) && (!state.fields.length || state.fields.some(field => programme.fields.includes(field))));
      const japanese = selected.includes('japanese') && hasJapanese(item) && (!state.fields.length || (item.type !== 'language' && state.fields.some(field => fieldPatterns[field].test(item.direction))));
      if (!english.length && !japanese) continue;
    } else if (state.fields.length && !languageFirst && (item.type === 'language' || !state.fields.some(field => fieldPatterns[field].test(item.direction)))) continue;
    filtered.push({ ...item, english });
  }
  const stageItems = required.map(stage => filtered.filter(item => stage.includes(item.type)));
  const failures: Failure[] = [];
  if (state.region !== 'any' && state.region !== city.region) failures.push('region');
  if (!available.length) failures.push('no-data');
  else required.forEach((stage, index) => {
    if (!stageItems[index]?.length) failures.push(stage.length === 1 && stage[0] ? `missing-${stage[0]}` : 'missing-study');
  });
  return { city, available, stageItems, failures, matches: !failures.length, counts: counts(filtered), allCounts: counts(available) };
}
export const explore = (state: Filters, catalog: Catalog): CityResult[] => cities.map(city => matchCity(city, state, catalog));
export const fee = (item: MatchedSchool, city: City) => item.english.length ? null : item.campuses[city.key]?.fee ?? null;
export const routeUrl = (city: City, state: Filters) => `/personal-route.html?${new URLSearchParams({ mapCity: city.id, mapPath: state.path, ...(state.teaching !== 'any' ? { mapTeaching: state.teaching } : {}), ...(state.goal ? { goal: state.goal } : {}), ...(state.preparation && state.path === 'all' ? { preparation: state.preparation } : {}) })}`;
export function readLocation(search: string): { filters: Filters; selected: CityId | null } {
  const query = new URLSearchParams(search);
  // Retired region/JLPT controls cannot silently filter an old shared URL.
  return { filters: normalize({ path: query.get('path'), teaching: query.get('teaching'), fields: query.getAll('field'), goal: query.get('goal'), preparation: query.get('preparation') }), selected: cities.find(city => city.id === query.get('city'))?.id ?? null };
}
export function queryString(filters: Filters, selected: CityId | null): string {
  const query = new URLSearchParams();
  if (filters.path !== 'all') query.set('path', filters.path);
  if (filters.teaching !== 'any') query.set('teaching', filters.teaching);
  filters.fields.forEach(field => query.append('field', field));
  if (selected) query.set('city', selected);
  if (filters.goal) query.set('goal', filters.goal);
  if (filters.preparation && filters.path === 'all') query.set('preparation', filters.preparation);
  return query.size ? `?${query}` : '';
}
