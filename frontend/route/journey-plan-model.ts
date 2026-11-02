import type { RouteBudgetResult } from './route-budget-model';
import type { HousingStageResult } from './housing-stage-model';

export type JourneyHousingType = 'dorm' | 'share' | 'apartment' | 'other';
export interface JourneyHome {
  city: string; housing: JourneyHousingType; moving: number | null; setup: number | null;
}
export interface JourneyWorkHome extends JourneyHome {
  start: string; months: number; rent: number | null; living: number | null;
}
export interface JourneySettings { version: 2; first: { housing: JourneyHousingType | '' }; second: JourneyHome; work: JourneyWorkHome }
interface JourneyHomeInput { city?: unknown; housing?: unknown; moving?: unknown; setup?: unknown; start?: unknown; months?: unknown; rent?: unknown; living?: unknown }
interface JourneySettingsInput { first?: JourneyHomeInput | null; second?: JourneyHomeInput | null; work?: JourneyHomeInput | null }
export interface JourneyStudy {
  confirmed?: unknown; school: string; city: string; start: string; reserve?: unknown; funds?: unknown; residenceCity?: string;
  continuation?: { city?: string; start?: string; [key: string]: unknown } | null;
  [key: string]: unknown;
}
export interface JourneyAnswers { goal?: unknown; studyPlan?: JourneyStudy | null; journeyPlan?: unknown; careerPlan?: unknown; [key: string]: unknown }
export interface JourneySchool { id: string; [key: string]: unknown }
export type JourneyBudget = Pick<RouteBudgetResult, 'complete' | 'total' | 'totalLow' | 'monthly' | 'end' | 'dateKnown' | 'monthsLeft'>;
export type JourneyPath = ({ status: 'ready'; complete: boolean; total: number; totalLow: number; monthly: number | null; end: string }
  | { status: 'invalid' | 'choose' | 'dates' | 'overlap'; complete: false; total: null; monthly?: number | null; end?: string }) & { [key: string]: unknown };
/** Existing study/continuation/career models remain live ports, not copied business rules. */
export interface JourneyModels {
  JSGGuideCatalog: unknown;
  JSGJourneyHousing?: { project: (answers: JourneyAnswers) => { first?: JourneyStudy; stages: HousingStageResult[] } | null | undefined };
  JSGStudyPlan: { schools: (catalog: unknown) => JourneySchool[] };
  JSGRouteBudget: { calculate: (first: JourneyStudy, school: JourneySchool) => JourneyBudget | null | undefined };
  JSGStudyContinuation: { calculate: (first: JourneyStudy) => JourneyPath | null | undefined };
  JSGStudyCareer: { normalize: (value: unknown) => { enabled: boolean; city: unknown; regions: { field: string } } };
}
export interface JourneyRules {
  number: (value: unknown) => number | null;
  month: (value: unknown) => value is string;
  index: (value: string) => number;
  addMonths: (value: unknown, months: number) => string | null;
  city: (value: unknown) => string;
  types: readonly JourneyHousingType[];
}
export type JourneyExtraKey = 'moving' | 'setup' | 'rent' | 'living' | 'gap';
export interface JourneyExtraLine { key: JourneyExtraKey; low: number | null; high: number | null; group: 'arrival' | 'rent' | 'living' | 'gap'; stage: 'second' | 'work' }
export interface JourneyMissing { key: JourneyExtraKey | 'location' | 'field' | 'dates' | 'overlap'; stage?: 'second' | 'work' }
export interface JourneyTransition { from: string | undefined; to: string | undefined; start: string | null | undefined; moving: number | null; setup: number | null; stage: 'second' | 'work' }
export interface JourneyWork extends Omit<JourneyWorkHome, 'start'> { start: string | null | undefined; end: string | null; gapMonths: number | null; gap: number | null; home: string }
export interface JourneyResult {
  version: 2; state: JourneySettings; budget: JourneyBudget; path: JourneyPath | null | undefined; work: JourneyWork | null;
  housing: HousingStageResult[]; lines: JourneyExtraLine[]; transitions: JourneyTransition[]; missing: JourneyMissing[];
  datesReady: boolean; overlap: boolean; complete: boolean; extraBase: number; reserve: number; knownTotal: number; knownLow: number;
  fundingGap: number | null; monthlySavings: number | null; total: number | null; totalLow: number | null;
  start: string; end: string | null | undefined; months: number | null;
}
/** Preserve the existing v2 settings envelope and null/zero/coercion rules. Saved totals are never trusted. */
export function normalizeJourneyPlan(input: unknown, rules: JourneyRules): JourneySettings {
  const value = input as JourneySettingsInput | null | undefined;
  function home(v: JourneyHomeInput | null | undefined, work: true): JourneyWorkHome;
  function home(v: JourneyHomeInput | null | undefined, work?: false): JourneyHome;
  function home(v: JourneyHomeInput | null | undefined, work = false): JourneyHome | JourneyWorkHome {
    return { city: rules.city(v?.city), housing: rules.types.includes(v?.housing as JourneyHousingType) ? v!.housing as JourneyHousingType : work ? 'apartment' : 'dorm', moving: rules.number(v?.moving), setup: rules.number(v?.setup),
      ...(work ? { start: rules.month(v?.start) ? v!.start as string : '', months: [1, 3, 6, 12, 24].includes(Number(v?.months)) ? Number(v!.months) : 3, rent: rules.number(v?.rent), living: rules.number(v?.living) } : {}),
    };
  }
  return { version: 2, first: { housing: rules.types.includes(value?.first?.housing as JourneyHousingType) ? value!.first!.housing as JourneyHousingType : '' }, second: home(value?.second), work: home(value?.work, true) };
}
/** Compose unchanged study budgets once; never mutate answers, choose dates, or deduct hypothetical salary. */
export function calculateJourneyPlan(answers: JourneyAnswers | null | undefined, models: JourneyModels, rules: JourneyRules): JourneyResult | null {
  if (answers?.goal !== 'study' || !answers.studyPlan?.confirmed) return null;
  const projected = models.JSGJourneyHousing?.project(answers);
  const first = projected?.first || answers.studyPlan, school = models.JSGStudyPlan.schools(models.JSGGuideCatalog).find(s => s.id === first.school);
  const budget = school && models.JSGRouteBudget.calculate(first, school), path = models.JSGStudyContinuation.calculate(first);
  if (!budget) return null;
  const state = normalizeJourneyPlan(answers.journeyPlan, rules), career = models.JSGStudyCareer.normalize(answers.careerPlan), hasSecond = Boolean(path);
  // Preserve the old read order even when a compatibility caller supplies accessors.
  void (hasSecond ? first.continuation : first);
  const lastEnd = hasSecond ? path!.end : budget.end;
  const homes = projected?.stages || [], secondHousing = homes.find(h => h.key === 'second'), workHousing = homes.find(h => h.key === 'work');
  if (projected) {
    state.second.city = ''; state.work.city = ''; state.work.start = '';
    state.second.moving = secondHousing?.moving?.total ?? null; state.second.setup = secondHousing ? secondHousing.setup + secondHousing.renewal : null;
    state.work.moving = workHousing?.moving?.total ?? null; state.work.setup = workHousing ? workHousing.setup + workHousing.renewal : null;
    state.work.rent = workHousing ? workHousing.rent + workHousing.management : null; state.work.living = workHousing ? 56000 + workHousing.utilities : null;
  }
  const firstHome = projected ? first.city : first.residenceCity || first.city, secondHome = projected ? first.continuation?.city : state.second.city || first.continuation?.city;
  const workCity = rules.city(career.city), workHome = projected ? workCity : state.work.city || workCity;
  const missing: JourneyMissing[] = [], lines: JourneyExtraLine[] = [], transitions: JourneyTransition[] = [];
  let datesReady = Boolean(!hasSecond && !career.enabled || budget.dateKnown && (!path || path.status === 'ready')), overlap = path?.status === 'overlap';
  const add = (key: JourneyExtraKey, value: number | null, group: JourneyExtraLine['group'], stage: JourneyExtraLine['stage']) => { lines.push({ key, low: value, high: value, group, stage }); if (value === null) missing.push({ key, stage }); };
  if (hasSecond) {
    add('moving', state.second.moving, 'arrival', 'second'); add('setup', state.second.setup, 'arrival', 'second');
    transitions.push({ from: firstHome, to: secondHome, start: first.continuation!.start, moving: state.second.moving, setup: state.second.setup, stage: 'second' });
  }
  let work: JourneyWork | null = null;
  if (career.enabled) {
    const start = state.work.start || lastEnd, end = rules.addMonths(start, state.work.months);
    const gapMonths = rules.month(start) && rules.month(lastEnd) ? rules.index(start) - rules.index(lastEnd) : null;
    overlap ||= gapMonths !== null && gapMonths < 0;
    datesReady &&= gapMonths !== null && gapMonths >= 0 && Boolean(end) && Boolean(workCity);
    if (!workCity) missing.push({ key: 'location', stage: 'work' });
    if (career.regions.field === 'undecided') missing.push({ key: 'field', stage: 'work' });
    add('rent', state.work.rent === null ? null : state.work.rent * state.work.months, 'rent', 'work');
    add('living', state.work.living === null ? null : state.work.living * state.work.months, 'living', 'work');
    add('moving', state.work.moving, 'arrival', 'work'); add('setup', state.work.setup, 'arrival', 'work');
    const monthly = hasSecond ? path!.monthly : budget.monthly;
    const gap = gapMonths === 0 ? 0 : gapMonths! > 0 && monthly !== null && monthly !== undefined ? monthly * gapMonths! : null;
    if (gapMonths !== 0) add('gap', gap, 'gap', 'work');
    work = { ...state.work, start, end, gapMonths, gap, city: workCity, home: workHome };
    transitions.push({ from: hasSecond ? secondHome : firstHome, to: workHome, start, moving: state.work.moving, setup: state.work.setup, stage: 'work' });
  }
  if (!datesReady) missing.push({ key: overlap ? 'overlap' : 'dates' });
  const extraBase = lines.reduce((sum, line) => sum + (line.high ?? 0), 0), reserve = Math.ceil(extraBase * Number(first.reserve) / 100);
  const studyTotal = path?.status === 'ready' ? path.total : budget.total, studyLow = path?.status === 'ready' ? path.totalLow : budget.totalLow;
  const knownTotal = studyTotal + extraBase + reserve, knownLow = studyLow + extraBase + reserve;
  const complete = Boolean((path ? path.status === 'ready' && path.complete : budget.complete) && !missing.length);
  const fundingGap = complete && rules.number(first.funds) !== null ? Math.max(0, knownTotal - rules.number(first.funds)!) : null;
  return { version: 2, state, budget, path, work, housing: homes, lines, transitions, missing, datesReady, overlap, complete, extraBase, reserve, knownTotal, knownLow, fundingGap, monthlySavings: fundingGap !== null && budget.monthsLeft ? Math.ceil(fundingGap / budget.monthsLeft) : null, total: datesReady ? knownTotal : null, totalLow: datesReady ? knownLow : null, start: first.start, end: work?.end || lastEnd, months: rules.month(first.start) && rules.month(work?.end || lastEnd) ? rules.index((work?.end || lastEnd)!) - rules.index(first.start) : null };
}
