export const tripCities = ['tokyo', 'kyoto', 'osaka', 'fukuoka', 'sapporo', 'okinawa', 'nara', 'kanazawa', 'hiroshima', 'hakone', 'nagoya', 'sendai', 'kagoshima', 'kumamoto', 'matsuyama', 'ishigaki'];
type Input = Record<string, unknown>;
export interface TripRoute { id: string; cityIds: string[]; days: number; preferredMonths?: number[]; [key: string]: unknown }
export interface TripRates {
  origins: Record<string, { cities: Record<string, { base: number[] }> }>;
  arrivals: Record<string, { multiplier: number }>;
  cityMultipliers: Record<string, number>;
  housing: Record<string, { stay: number[] }>;
  styles: Record<string, { stayMultiplier: number; food: number[]; activities: number[]; extras: number[] }>;
  transport: Record<string, { perDay: number[]; fixed: number[] }>;
}
export interface TripBudgetModels {
  JSGGuideCatalog?: { routes: TripRoute[] };
  JSGRouteMatcher?: { match: (answers: Input, catalog: { routes: TripRoute[] }) => { alternatives?: unknown; items: { id: string }[] } | null };
}
export interface TripBudgetState {
  version: 1; city: string; routeId: string; month: string; days: number | null; start: string; end: string; travelers: number | null;
  country: string; origin: string; arrival: string; flightMode: string; flight: number | null; housing: string; style: string; transport: string;
  reserve: number | null; extra: number | null; funds: number | null;
}
const choice = (value: unknown, list: readonly string[], fallback = '') => list.includes(value as string) ? value as string : fallback;
const amount = (value: unknown) => value !== '' && value !== null && value !== undefined && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 50000000 ? Number(value) : null;
const count = (value: unknown, max: number) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= max ? Number(value) : null;
export function tripDay(value: unknown): number | null {
  if (typeof value !== 'string' || !/^20\d{2}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.test(value)) return null;
  const stamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value ? stamp : null;
}
export function tripDateRange(start: unknown, end: unknown): number | null {
  const a = tripDay(start), b = tripDay(end);
  return a !== null && b !== null && b >= a ? Math.round((b - a) / 86400000) + 1 : null;
}
export function suggestedTripTransport(routeId: unknown, models: TripBudgetModels): string {
  const route = models.JSGGuideCatalog?.routes.find(item => item.id === routeId);
  if (!route) return 'regional';
  if (route.cityIds.length <= 1) return 'onecity';
  if (route.cityIds.every(city => ['kyoto', 'osaka', 'nara'].includes(city)) || route.cityIds.every(city => ['tokyo', 'hakone', 'fuji'].includes(city))) return 'regional';
  return 'wide';
}
export function normalizeTripBudget(input: unknown = {}, answers: Input = {}, rates: TripRates, models: TripBudgetModels): TripBudgetState {
  const s = (input && typeof input === 'object' ? input : {}) as Input;
  const city = choice(s.city ?? answers.city, tripCities), country = choice(s.country, Object.keys(rates.origins)), origin = choice(s.origin, Object.keys(rates.origins[country]?.cities || {}));
  const suggestedArrival = city === 'kyoto' || city === 'nara' ? 'osaka' : city === 'hakone' ? 'tokyo' : Object.hasOwn(rates.arrivals, city) ? city : '';
  const initialRoute = models.JSGRouteMatcher && models.JSGGuideCatalog ? models.JSGRouteMatcher.match({ ...answers, goal: 'travel' }, models.JSGGuideCatalog) : null;
  const proposed = initialRoute && !initialRoute.alternatives && city && count(answers.tripDays, 60) && !answers.tripDaysUnknown ? initialRoute.items[0]?.id : 'custom';
  const routeId = choice(s.routeId ?? proposed, ['custom', ...(models.JSGGuideCatalog?.routes || []).map(r => r.id)], 'custom');
  return { version: 1, city, routeId,
    month: typeof (s.month ?? answers.targetDate) === 'string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test((s.month ?? answers.targetDate) as string) ? (s.month ?? answers.targetDate) as string : '',
    days: count(Object.hasOwn(s, 'days') ? s.days : answers.tripDaysUnknown ? null : answers.tripDays, 60), start: typeof s.start === 'string' ? s.start.slice(0, 10) : '', end: typeof s.end === 'string' ? s.end.slice(0, 10) : '',
    travelers: count(Object.hasOwn(s, 'travelers') ? s.travelers : answers.companions === 'solo' ? 1 : answers.companions === 'partner' ? 2 : null, 8),
    country, origin, arrival: choice(s.arrival ?? suggestedArrival, Object.keys(rates.arrivals)), flightMode: choice(s.flightMode, ['estimate', 'manual', 'none'], 'estimate'), flight: amount(s.flight),
    housing: choice(s.housing, Object.keys(rates.housing), 'business'), style: choice(s.style, Object.keys(rates.styles), 'standard'), transport: choice(s.transport, Object.keys(rates.transport), suggestedTripTransport(routeId, models)),
    reserve: amount(Object.hasOwn(s, 'reserve') ? s.reserve : 30000), extra: amount(s.extra), funds: amount(Object.hasOwn(s, 'funds') ? s.funds : answers.budget),
  };
}
const range = (values: number[]) => values.map(value => Math.round(value));
const scale = (values: number[], multiplier: number) => range(values.map(value => value * multiplier));
export function tripSeason(start: unknown, kind: string): number {
  const stamp = tripDay(start);
  if (stamp === null) return 1;
  const date = new Date(stamp), month = date.getUTCMonth() + 1, md = month * 100 + date.getUTCDate();
  let n = md >= 1225 || md <= 105 ? 1.34 : md >= 320 && md <= 410 ? 1.24 : md >= 427 && md <= 507 ? 1.30 : md >= 808 && md <= 818 ? 1.22 : md >= 1115 && md <= 1205 ? 1.18 : [7, 8].includes(month) ? 1.10 : [1, 2, 6].includes(month) ? 0.93 : 1;
  if (kind === 'flight' && [0, 5, 6].includes(date.getUTCDay())) n += 0.04;
  return kind === 'stay' ? 1 + (n - 1) * 0.7 : n;
}
export function calculateTripBudget(input: unknown, answers: Input = {}, rates: TripRates, models: TripBudgetModels) {
  const state = normalizeTripBudget(input, answers, rates, models), s = state, actualDays = tripDateRange(s.start, s.end), invalid: string[] = [];
  if ((s.start || s.end) && (!actualDays || actualDays > 60)) invalid.push('dates');
  const raw = input as Input | null | undefined, enteredDays = Object.hasOwn(input || {}, 'days') ? raw!.days : answers.tripDaysUnknown ? null : answers.tripDays;
  if (!actualDays && enteredDays !== null && enteredDays !== undefined && enteredDays !== '' && !s.days) invalid.push('days');
  const days = actualDays || s.days, nights = days === null ? null : Math.max(0, days - 1), people = s.travelers;
  const missing: string[] = [], lines: { key: string; low: number | null; high: number | null }[] = [];
  const add = (key: string, values: number[] | null) => { lines.push({ key, low: values?.[0] ?? null, high: values?.[1] ?? null }); if (!values) missing.push(key); };
  const usable = !invalid.length && people !== null && days !== null, origin = rates.origins[s.country]?.cities[s.origin], arrival = rates.arrivals[s.arrival];
  const cityKey = s.city === 'kyoto' || s.city === 'nara' ? 'osaka' : s.city === 'hakone' ? 'tokyo' : s.city, cityMultiplier = rates.cityMultipliers[cityKey] ?? (s.city === 'kanazawa' ? 1 : null);
  const style = rates.styles[s.style]!, house = rates.housing[s.housing]!, transport = rates.transport[s.transport]!;
  let flight: number[] | null = null;
  if (usable) {
    if (s.flightMode === 'none') flight = [0, 0];
    else if (s.flightMode === 'manual' && s.flight !== null) flight = [s.flight * people, s.flight * people];
    else if (s.flightMode === 'estimate' && origin && arrival) flight = scale(scale(origin.base, arrival.multiplier), tripSeason(s.start, 'flight') * people);
  }
  add('flight', flight);
  add('stay', usable && (s.housing === 'free' || cityMultiplier !== null) ? scale(house.stay, nights! * people! * style.stayMultiplier * (cityMultiplier ?? 1) * tripSeason(s.start, 'stay')) : null);
  add('food', usable && cityMultiplier !== null ? scale(style.food, days! * people! * cityMultiplier) : null);
  add('transport', usable ? range(transport.perDay.map((value, i) => (value * days! + transport.fixed[i]!) * people!)) : null);
  add('activities', usable ? scale(style.activities, days! * people!) : null);
  add('extras', usable ? range([style.extras[0]! * days! * people! + people! * 3500, style.extras[1]! * days! * people! + people! * 6000]) : null);
  add('reserve', usable && s.reserve !== null ? [s.reserve * people!, s.reserve * people!] : null);
  add('other', usable && s.extra !== null ? [s.extra * people!, s.extra * people!] : null);
  const known = lines.filter(line => line.high !== null), totalLow = known.length && !invalid.length ? known.reduce((sum, line) => sum + line.low!, 0) : null, total = totalLow === null ? null : known.reduce((sum, line) => sum + line.high!, 0);
  const complete = total !== null && !missing.length && Boolean(actualDays && s.city), warnings: string[] = [];
  if (days === null) warnings.push('daysPending'); else if (!s.start && !s.end) warnings.push('datesPending');
  if (!people) warnings.push('peoplePending'); if (!s.city) warnings.push('cityPending');
  const route = models.JSGGuideCatalog?.routes.find(r => r.id === s.routeId) || null;
  if (route && days !== null && route.days !== days) warnings.push('durationMismatch');
  if (route && s.city && !route.cityIds.includes(s.city)) warnings.push('cityMismatch');
  const month = s.start ? Number(s.start.slice(5, 7)) : s.month ? Number(s.month.slice(5)) : null;
  if (route?.preferredMonths && month && !route.preferredMonths.includes(month)) warnings.push('seasonMismatch');
  const funds = s.funds !== null && people ? s.funds * people : null;
  return { version: 1, state, days, nights, travelers: people, route, lines, missing, warnings, invalid, complete, total, totalLow, funds, gap: complete && funds !== null ? Math.max(0, total! - funds) : null };
}
