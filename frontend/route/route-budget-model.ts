import { studyNumeric } from './study-rules';
import type { StudyBudgetInput, StudyBudgetResult } from './study-budget-model';
import type { BudgetOptions, LivingKey } from './budget-controls';

export const routeBudgetSource = 'https://www.studyinjapan.go.jp/en/life/cost-of-living/';
export const routeBudgetLivingDefaults = Object.freeze({ food: 32000, utilities: 8000, transport: 4000, health: 3000, personal: 17000 });
export type RouteBudgetLineKey = 'tuition' | 'extras' | 'rent' | 'living' | LivingKey | 'flight' | 'setup';
export type RouteBudgetStatus = 'unknown' | 'manual' | 'official' | 'reference' | 'scenario';
export interface RouteBudgetState extends StudyBudgetInput { city: string; feeMode?: unknown; budgetOptions?: unknown }
export interface RouteBudgetSchool { name: string }
export interface RouteBudgetFeeSource { url: string; [key: string]: unknown }
export type RouteBudgetFeeQuote = { status: 'available'; low: number; total: number; option: { source: RouteBudgetFeeSource } }
  | { status: 'unsupported' | 'date' | 'schedule' };
export type RouteBudgetReference = { status: 'estimate'; low: number; high: number; firstYear?: boolean; insurance?: boolean; items: { source: RouteBudgetFeeSource }[] }
  | { status: 'unknown' };
export interface RouteBudgetModels {
  JSGStudyPlan: { calculate: (state: RouteBudgetState, now: Date | undefined) => StudyBudgetResult | null };
  JSGSchoolFees?: { quote: (name: string, state: RouteBudgetState) => RouteBudgetFeeQuote | undefined };
  JSGTuitionEstimate?: { get: (name: string, city: string, months: number | string) => RouteBudgetReference | undefined };
}
export interface RouteBudgetTuition {
  low: number | null; high: number | null; status: Exclude<RouteBudgetStatus, 'scenario'>;
  insurance?: boolean; sources: RouteBudgetFeeSource[];
}
export interface RouteBudgetLine {
  key: RouteBudgetLineKey; low: number | null; high: number | null;
  startupLow: number | null; startupHigh: number | null; monthly: number | null; status: RouteBudgetStatus;
}
export interface RouteBudgetResult extends Omit<StudyBudgetResult, 'monthly' | 'gap' | 'missing'> {
  version: 1; missing: RouteBudgetLineKey[]; totalLow: number; contingencyLow: number;
  startupLow: number; startup: number; startupMonths: number; monthly: number | null;
  gap: number | null; lines: RouteBudgetLine[]; tuition: RouteBudgetTuition; source: string;
}
type OptionsInput = { startupMonths?: unknown; extras?: unknown; livingParts?: unknown };
const livingKeys = Object.keys(routeBudgetLivingDefaults) as LivingKey[];

/** Preserve null/zero and the original property/coercion rules; no new input policy. */
export function normalizeRouteBudget(input: unknown): BudgetOptions {
  const value = input as OptionsInput | null | undefined;
  return {
    version: 1, startupMonths: [1, 3, 6].includes(Number(value?.startupMonths)) ? Number(value!.startupMonths) : 3,
    extras: studyNumeric(value?.extras),
    livingParts: value?.livingParts && typeof value.livingParts === 'object'
      ? Object.fromEntries(livingKeys.map(key => [key, studyNumeric((value.livingParts as Record<string, unknown>)[key])])) as BudgetOptions['livingParts'] : null,
  };
}
/** Tariffs and reference estimates remain borrowed live models, not a new price catalogue. */
export function routeBudgetTuition(state: RouteBudgetState, school: RouteBudgetSchool | null | undefined, models: RouteBudgetModels): RouteBudgetTuition {
  if (!school) return { low: null, high: null, status: 'unknown', sources: [] };
  const entered = studyNumeric(state.tuition);
  if (entered !== null && state.feeMode !== 'official') return { low: entered, high: entered, status: 'manual', sources: [] };
  const quote = models.JSGSchoolFees?.quote(school.name, state);
  if (state.feeMode === 'official' && quote?.status === 'available') return { low: quote.low, high: quote.total, status: 'official', sources: [quote.option.source] };
  const reference = models.JSGTuitionEstimate?.get(school.name, state.city, state.months);
  if (reference?.status !== 'estimate' || reference.firstYear && Number(state.months) !== 12) return { low: null, high: null, status: 'unknown', sources: [] };
  // The Minsai package includes NHI, already accounted for by the living-cost allowance.
  const insurance = reference.insurance ? 18000 * Number(state.months) / 12 : 0;
  return { low: Math.max(0, reference.low - insurance), high: Math.max(0, reference.high - insurance), status: 'reference', insurance: Boolean(insurance), sources: [...new Map(reference.items.map(item => [item.source.url, item.source])).values()] };
}
/** One projection over the existing base calculation; startup is a subset, never an added charge. */
export function calculateRouteBudget(state: RouteBudgetState, school: RouteBudgetSchool | null | undefined, now: Date | undefined, models: RouteBudgetModels): RouteBudgetResult | null {
  const base = models.JSGStudyPlan.calculate(state, now);
  if (!base) return null;
  const options = normalizeRouteBudget(state.budgetOptions), fee = routeBudgetTuition(state, school, models);
  const months = Number(state.months), startupMonths = Math.min(months, options.startupMonths), lines: RouteBudgetLine[] = [];
  const add = (key: RouteBudgetLineKey, amount: number | null, monthly = false, status: RouteBudgetStatus = 'scenario', high = amount) => lines.push({
    key, low: amount === null ? null : amount * (monthly ? months : 1), high: high === null ? null : high * (monthly ? months : 1),
    startupLow: amount === null ? null : amount * (monthly ? startupMonths : 1), startupHigh: high === null ? null : high * (monthly ? startupMonths : 1), monthly: monthly ? amount : null, status,
  });
  add('tuition', fee.low, false, fee.status, fee.high);
  const extras = options.extras ?? (fee.status === 'manual' ? 0 : null);
  add('extras', extras, false, extras === null ? 'unknown' : 'manual');
  add('rent', studyNumeric(state.rent), true);
  if (options.livingParts) for (const key of livingKeys) add(key, options.livingParts[key], true);
  else add('living', studyNumeric(state.living), true);
  add('flight', studyNumeric(state.flight), false, 'manual'); add('setup', studyNumeric(state.setup), false, 'manual');
  const missing = lines.filter(line => line.low === null).map(line => line.key);
  const sum = (key: 'low' | 'high' | 'startupLow' | 'startupHigh') => lines.reduce((total, line) => total + (line[key] ?? 0), 0);
  const low = sum('low'), high = sum('high'), startupLow = sum('startupLow'), startupHigh = sum('startupHigh');
  const reserve = (amount: number) => Math.ceil(amount * Number(state.reserve) / 100);
  const totalLow = low + reserve(low), total = high + reserve(high), funds = studyNumeric(state.funds), complete = missing.length === 0;
  const gap = complete && funds !== null ? Math.max(0, total - funds) : null;
  const monthlyLines = lines.filter(line => (['rent', 'living', ...livingKeys] as string[]).includes(line.key));
  return { ...base, version: 1, missing, complete, totalLow, total, subtotal: high, contingency: reserve(high), contingencyLow: reserve(low),
    startupLow: startupLow + reserve(startupLow), startup: startupHigh + reserve(startupHigh), startupMonths,
    monthly: monthlyLines.some(line => line.monthly === null) ? null : monthlyLines.reduce((sum, line) => sum + line.monthly!, 0),
    gap, monthlySavings: gap !== null && base.monthsLeft ? Math.ceil(gap / base.monthsLeft) : null, lines, tuition: fee, source: routeBudgetSource,
  };
}
