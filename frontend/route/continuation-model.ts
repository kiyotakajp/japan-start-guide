import type { RouteBudgetResult } from './route-budget-model';

export const continuationMoneyKeys = ['fullTuition', 'laterAnnual', 'rent', 'living', 'transition'] as const;
type MoneyKey = typeof continuationMoneyKeys[number];
export interface ContinuationInput { [key: string]: unknown }
export interface ContinuationFirst { confirmed?: unknown; school?: unknown; city?: string; reserve?: unknown; funds?: unknown; continuation?: ContinuationInput | null; [key: string]: unknown }
export interface ContinuationSchool { id: string; name: string; [key: string]: unknown }
export interface ContinuationState extends Record<MoneyKey, number | null> {
  [key: string]: unknown;
  version: 1; enabled: boolean; type: 'college' | 'university'; city: string; school: string; months: number; start: string;
  startMode?: 'manual' | 'auto'; admissionBasis?: string; transitionScope?: 'exams';
}
export interface ContinuationRules {
  number: (value: unknown) => number | null; month: (value: unknown) => value is string;
  index: (value: string) => number; format: (value: number) => string;
  schools: (type: string) => ContinuationSchool[];
  selectCity: (value: ContinuationInput | null | undefined, locations: string[], first: ContinuationFirst) => string;
}
type TuitionReference = ({ status: 'estimate'; low: number; high: number } | { status: 'unknown' }) & { [key: string]: unknown };
export interface ContinuationModels {
  JSGJourneyHousing?: unknown;
  JSGStudyPlan: { cities: (school: ContinuationSchool) => string[]; calculate: (first: ContinuationFirst) => { end: string | null } | null };
  JSGRouteBudget: { calculate: (first: ContinuationFirst, school: ContinuationSchool | undefined, now: Date | undefined) => RouteBudgetResult | null };
  JSGInstitutionData: { estimate: (name: string, city: string, months: number) => TuitionReference };
  JSGGuideCatalog: { campusName: (school: ContinuationSchool, city: string) => string };
}
export function eligibleStudyContinuation(first: ContinuationFirst | null | undefined, models: ContinuationModels, rules: ContinuationRules): boolean {
  return Boolean(first?.confirmed && rules.schools('language').some(s => s.id === first.school && models.JSGStudyPlan.cities(s).includes(first.city!)));
}
export function suggestedContinuationStart(first: ContinuationFirst, models: ContinuationModels, rules: ContinuationRules): string {
  const end = models.JSGStudyPlan.calculate(first)?.end;
  if (!rules.month(end)) return '';
  const year = Number(end.slice(0, 4)) + (Number(end.slice(5)) > 4 ? 1 : 0);
  return year <= 2099 ? `${year}-04` : '';
}
/** City recovery policy is supplied by the host; no saved answer is repaired or rewritten here. */
export function normalizeStudyContinuation(value: ContinuationInput | null | undefined, first: ContinuationFirst = {}, defaultType = 'college', models: ContinuationModels, rules: ContinuationRules): ContinuationState {
  const type = (value?.type || defaultType) === 'university' ? 'university' : 'college';
  const list = rules.schools(type), locations = [...new Set(list.flatMap(models.JSGStudyPlan.cities))];
  const city = rules.selectCity(value, locations, first);
  const school = list.find(s => s.id === value?.school && models.JSGStudyPlan.cities(s).includes(city));
  // Money keys are filled in the original order below, after optional admission metadata.
  const state = { version: 1, enabled: value?.enabled === true, type, city, school: school?.id || '', months: [12, 24, 36, 48, 60, 72].includes(Number(value?.months)) ? Number(value!.months) : type === 'university' ? 48 : 24, start: rules.month(value?.start) ? value!.start : '' } as ContinuationState;
  if (models.JSGJourneyHousing) {
    state.months = type === 'university' ? 48 : 24;
    state.startMode = value?.startMode === 'manual' || value?.startMode !== 'auto' && rules.month(value?.start) && value!.start !== suggestedContinuationStart(first, models, rules) ? 'manual' : 'auto';
    if (state.startMode === 'auto') state.start = suggestedContinuationStart(first, models, rules);
  }
  if (value?.admissionBasis === `admission:school9:${type}`) state.admissionBasis = value.admissionBasis as string;
  for (const key of continuationMoneyKeys) state[key] = rules.number(value?.[key]);
  if (value?.transitionScope === 'exams') state.transitionScope = 'exams';
  if (models.JSGJourneyHousing && value?.months && Number(value.months) !== state.months) { state.fullTuition = null; state.laterAnnual = null; }
  if (!value) { state.rent = city === 'Tokyo' ? 57000 : 41000; state.living = 64000; }
  if (!school) { state.fullTuition = null; state.laterAnnual = null; }
  return state;
}
export function calculateStudyContinuation(first: ContinuationFirst, now: Date | undefined, models: ContinuationModels, rules: ContinuationRules) {
  if (!eligibleStudyContinuation(first, models, rules) || !first.continuation?.enabled) return null;
  const state = normalizeStudyContinuation(first.continuation, first, 'college', models, rules);
  const languageSchool = rules.schools('language').find(s => s.id === first.school);
  const firstBudget = models.JSGRouteBudget.calculate(first, languageSchool, now);
  if (!firstBudget) return { status: 'invalid' as const, complete: false, total: null };
  const school = rules.schools(state.type).find(s => s.id === state.school);
  if (!school || !rules.month(state.start)) return { status: 'choose' as const, complete: false, total: null, firstBudget };
  if (!firstBudget.dateKnown) return { status: 'dates' as const, complete: false, total: null, firstBudget };
  const gapMonths = rules.index(state.start) - rules.index(firstBudget.end!);
  const end = rules.format(rules.index(state.start) + state.months);
  if (gapMonths < 0 || !rules.month(end)) return { status: gapMonths < 0 ? 'overlap' as const : 'invalid' as const, complete: false, total: null, firstBudget, gapMonths, end };
  const reference = models.JSGInstitutionData.estimate(school.name, state.city, 12), hasReference = reference.status === 'estimate';
  const missing: string[] = [];
  let tuitionLow = state.fullTuition, tuitionHigh = state.fullTuition;
  if (state.fullTuition === null) {
    tuitionLow = hasReference ? reference.low : 0; tuitionHigh = hasReference ? reference.high : 0;
    if (!hasReference) missing.push('firstYear');
    if (state.months > 12) {
      if (state.laterAnnual === null) missing.push('later');
      else { tuitionLow += state.laterAnnual * (state.months / 12 - 1); tuitionHigh += state.laterAnnual * (state.months / 12 - 1); }
    }
  }
  for (const key of ['rent', 'living', 'transition'] as const) if (state[key] === null) missing.push(key);
  const monthly = state.rent === null || state.living === null ? null : state.rent + state.living;
  const life = ((state.rent || 0) + (state.living || 0)) * state.months;
  const subtotalLow = tuitionLow! + life + (state.transition || 0), subtotal = tuitionHigh! + life + (state.transition || 0);
  const reserve = (value: number) => Math.ceil(value * Number(first.reserve) / 100);
  const secondLow = subtotalLow + reserve(subtotalLow), second = subtotal + reserve(subtotal);
  const gapKnown = gapMonths === 0 || firstBudget.monthly !== null;
  const gapBase = gapKnown ? (firstBudget.monthly || 0) * gapMonths : 0, gapCost = gapKnown ? gapBase + reserve(gapBase) : null;
  const totalLow = firstBudget.totalLow + secondLow + (gapCost || 0), total = firstBudget.total + second + (gapCost || 0);
  const complete = firstBudget.complete && !missing.length && gapKnown, funds = rules.number(first.funds);
  return { version: 1, status: 'ready' as const, complete, missing, state, schoolId: school.id, name: models.JSGGuideCatalog.campusName(school, state.city), firstBudget, secondLow, second, tuitionLow, tuitionHigh, reference, monthly, life, gapMonths, gapCost, end, totalLow, total, gap: complete && funds !== null ? Math.max(0, total - funds) : null, hypothetical: state.fullTuition === null && state.months > 12 && state.laterAnnual !== null };
}
