import type { Language } from '../lib/i18n';
import { budgetCopy } from './budget-copy';
import type { BudgetCopyKey } from './budget-copy';

export const currencies = ['JPY', 'USD', 'RUB', 'EUR', 'KZT', 'UAH', 'GBP', 'CNY', 'KRW'] as const;
export type Currency = typeof currencies[number];
export const lineSymbols = {
  tripFlightRange: 'tl-plane', tripStayRange: 'tl-house', tripFoodRange: 'tl-food',
  tripTransportRange: 'tl-train', tripActivitiesRange: 'tl-camera', tripExtrasRange: 'tb-shield',
  tripReserveRange: 'tl-bag', tripPerPersonRange: 'tb-person', tripPerDayRange: 'tb-calendar',
} as const;
export const currencyAmountIds = ['tripTotalRange', ...Object.keys(lineSymbols)] as const;
export const currencyStorageName = 'jsg-currency-v1';
export const localeFor = (language: Language) => ({ ru: 'ru-RU', en: 'en-US', jp: 'ja-JP' })[language];
export const budgetText = (key: BudgetCopyKey, language: Language) => budgetCopy[key][{ ru: 0, en: 1, jp: 2 }[language] ?? 0]!;
export function budgetCopyKey(value: unknown): value is BudgetCopyKey { return typeof value === 'string' && Object.hasOwn(budgetCopy, value); }
export function isCurrency(value: unknown): value is Currency { return currencies.some(code => code === value); }
export function budgetLanguage(value: unknown): Language { return value === 'jp' || value === 'en' ? value : 'ru'; }
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
interface Rate { rate: number; date: string }
export interface RateState { loading: boolean; failed: boolean; stale: boolean; rates: Partial<Record<Currency, Rate>> }
export function readRateState(value: unknown): RateState {
  if (!record(value) || !record(value.rates)) return { loading: false, failed: true, stale: false, rates: {} };
  const rates: RateState['rates'] = {};
  for (const code of currencies) {
    const item = value.rates[code];
    if (record(item) && typeof item.rate === 'number' && Number.isFinite(item.rate) && item.rate > 0 && item.rate <= 1e6 &&
        typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)) rates[code] = { rate: item.rate, date: item.date };
  }
  return { loading: value.loading === true, failed: value.failed === true, stale: value.stale === true, rates };
}
const draftCopy = { saved: 'draftSaved', restored: 'draftRestored', cleared: 'draftCleared', unavailable: 'draftUnavailable', invalid: 'draftInvalid' } as const;
export function draftMessage(status: string | undefined, language: Language) {
  const key = Object.entries(draftCopy).find(([name]) => name === status)?.[1] ?? 'private';
  return budgetText(key, language);
}
export interface CurrencyInput {
  language: Language; currency: Currency; manual: string; badInput: boolean; state: RateState;
  amounts: Readonly<Record<string, unknown>>; start: string; end: string; draftStatus: string | undefined;
}
export function currencyPresentation(input: CurrencyInput) {
  const { currency: code, state, language } = input;
  const item = state.rates[code], own = input.manual !== '' || input.badInput;
  const factor = own ? Number(input.manual) : item?.rate;
  const valid = typeof factor === 'number' && Number.isFinite(factor) && factor > 0 && factor <= 1e6 && !input.badInput;
  const text = (key: BudgetCopyKey) => budgetText(key, language);
  const format = (value: number) => new Intl.NumberFormat(localeFor(language), { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(value);
  const converted = Object.fromEntries(Object.entries(input.amounts).map(([id, values]) => {
    const range = Array.isArray(values) && values.length >= 1 && values.length <= 2 && values.every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0) ? values as number[] : null;
    const scaled = range && valid ? range.map(value => value * factor) : null;
    const safe = scaled?.every(Number.isFinite);
    return [id, code !== 'JPY' && safe && scaled ? `≈ ${format(scaled[0]!)}${scaled.length > 1 && scaled[0] !== scaled[1] ? ` – ${format(scaled[1]!)}` : ''}` : '—'];
  }));
  const message = code === 'JPY' ? text('yenOnly') : own ? valid ? `${text('manualRate')} · 1 JPY = ${factor} ${code}` : text('invalidRate') :
    item ? `${text('rateDate')} ${item.date} · ${text('noFees')}${state.failed || state.stale ? ` · ${text('stale')}` : ''}` : state.loading ? text('loading') : text('unavailable');
  return {
    converted, message, source: code !== 'JPY' && Boolean(item) && !own,
    retryHidden: code === 'JPY' || own || (!state.failed && !state.stale && Boolean(item)),
    retryDisabled: state.loading, manualHidden: code === 'JPY', manualInvalid: own && !valid,
    manualLabel: `1 JPY = … ${code}`, dateBadge: input.start && input.end ? `${input.start} → ${input.end}` : text('noDates'),
    draft: draftMessage(input.draftStatus, language),
  };
}
export type CurrencyPresentation = ReturnType<typeof currencyPresentation>;
