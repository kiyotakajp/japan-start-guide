import type { calculateTripBudget, normalizeTripBudget } from '../route/trip-budget-model';
import type { ChecklistItem } from '../route/route-save-payload';
import type { Language } from '../lib/i18n';
import { record, text } from './projection';
import { tripAccountCopy } from './trip-account-copy';

export type TripCalculation = ReturnType<typeof calculateTripBudget>;
export interface PreviousTrip { id: string; title: string; metadata: Record<string,unknown> }
export interface TripAccountModels {
  calculate: (input: unknown) => TripCalculation;
  normalize: (input: unknown) => ReturnType<typeof normalizeTripBudget>;
}
export interface TripSaveItem {
  itemType: 'route'; itemKey: 'personal:travel'; title: string;
  metadata: { goal:'travel'; planKey:'travel'; url:'personal-route.html?saved=travel#result'; answers:Record<string,unknown>; generatedAt:string;
    source:'travel-calculator'; recommendations:{id:string;kind:'route'}[] };
}
export const tripAccountLanguage = (value: unknown): Language => value === 'en' || value === 'jp' ? value : 'ru';
export const tripFingerprint = (trip: TripCalculation | null) => trip ? JSON.stringify(trip.state) : '';
function maybeRecord(value: unknown): Record<string,unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string,unknown> : {};
}
/** Same JSON representation as the API. Never lend a mutable server record to a
 * review or a request; the compare-and-save snapshot must stay exactly reviewed. */
function clone<T>(value: T): T {
  const json = JSON.stringify(value);
  if (typeof json !== 'string' || json.length > 1_000_000) throw Error('Invalid trip save data');
  return JSON.parse(json) as T;
}
export function readPreviousTrip(value: unknown): PreviousTrip | null {
  if (value === null) return null;
  const source = record(clone(value)), id = text(source.id,100), title = text(source.title,180), metadata = record(source.metadata);
  if (!id) throw Error('Missing saved trip identity');
  return {id,title,metadata};
}
export function readTripSnapshot(value: unknown): TripCalculation | null {
  try {
    const source = record(clone(value)), state = record(source.state);
    const amount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
    if (source.version !== 1 || state.version !== 1 || !Array.isArray(source.invalid) || source.invalid.length || !Array.isArray(source.lines)
      || !amount(source.totalLow) || !amount(source.total) || source.total < source.totalLow
      || typeof source.days !== 'number' || !Number.isInteger(source.days) || source.days < 1 || source.days > 60
      || typeof source.travelers !== 'number' || !Number.isInteger(source.travelers) || source.travelers < 1 || source.travelers > 8 || state.travelers !== source.travelers) return null;
    for (const key of ['city','routeId','month','start','end','country','origin','arrival','flightMode','housing','style','transport']) text(state[key],160);
    if (source.route !== null) { const route = record(source.route); if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text(route.id,80))) return null; }
    return source as unknown as TripCalculation;
  } catch { return null; }
}
export function describeTrip(trip: TripCalculation | null, language: Language): string {
  if (!trip) return '—';
  const c = tripAccountCopy[language], title = maybeRecord(trip.route?.title)[language];
  const format = (value: number) => new Intl.NumberFormat({ru:'ru-RU',en:'en-US',jp:'ja-JP'}[language],{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value);
  const money = trip.total === null ? '—' : `${format(trip.totalLow ?? 0)} – ${format(trip.total)}`;
  return [typeof title === 'string' && title ? title : c.custom, trip.state.start && trip.state.end ? `${trip.state.start} → ${trip.state.end}` : c.example,
    `${trip.days} ${c.days} · ${trip.travelers} ${c.people}`,money].join('\n');
}
export function previousDescription(previous: PreviousTrip | null, language: Language, models: TripAccountModels): string {
  if (!previous) return '';
  const prior = maybeRecord(previous.metadata.answers);
  return `${previous.title}\n${prior.tripPlan ? describeTrip(models.calculate(prior.tripPlan),language) : ''}`;
}
export function prepareTripAccountItem(trip: TripCalculation, previous: PreviousTrip | null, language: Language, models: TripAccountModels, now = new Date().toISOString()): TripSaveItem {
  const prior = maybeRecord(previous?.metadata.answers), state = {...trip.state,funds:models.normalize(prior.tripPlan).funds}, c = tripAccountCopy[language];
  const answers = {...prior,goal:'travel',city:['tokyo','kyoto','osaka','fukuoka','sapporo','okinawa'].includes(state.city) ? state.city : 'any',
    companions:state.travelers === 1 ? 'solo' : 'unknown',travelStyle:typeof prior.travelStyle === 'string' && ['classic','culture','food','nature','any'].includes(prior.travelStyle) ? prior.travelStyle : 'any',
    budget:state.funds,budgetUnknown:state.funds === null,targetDate:state.start ? state.start.slice(0,7) : '',targetUnknown:!state.start,tripDays:trip.days,tripDaysUnknown:false,tripPlan:state};
  return clone({itemType:'route',itemKey:'personal:travel',title:`${c.custom} · ${trip.days} ${c.days} · ${trip.travelers} ${c.people}`,
    metadata:{goal:'travel',planKey:'travel',url:'personal-route.html?saved=travel#result',answers,generatedAt:now,source:'travel-calculator',recommendations:trip.route ? [{id:trip.route.id,kind:'route'}] : []}});
}
export function readTripTasks(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value) || !value.length || value.length > 100) throw Error('Invalid trip preparation tasks');
  const keys = new Set<string>();
  return value.map(value => {
    const item = record(value), category = text(item.category,80), itemKey = text(item.itemKey,180), title = text(item.title,180);
    if (!category || !itemKey || !title || keys.has(itemKey) || typeof item.completed !== 'boolean' || (item.dueDate !== null && (typeof item.dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)))) throw Error('Invalid trip preparation task');
    keys.add(itemKey); return {category,itemKey,title,completed:item.completed,dueDate:item.dueDate};
  });
}
