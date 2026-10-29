import type { Language } from './languages';

type StageKey = 'first' | 'second' | 'work';
interface StudySettings {
  [key: string]: unknown;
  school?: string; city?: string; start?: string; months?: number; confirmed?: boolean;
  continuation?: StudySettings & { enabled?: boolean; type?: string };
}
export interface RouteAnswers {
  [key: string]: unknown;
  studyPlan?: StudySettings;
  careerPlan?: { enabled?: boolean; city?: string; [key: string]: unknown };
  journeyPlan?: { first?: { housing?: string }; second?: { housing?: string }; work?: { housing?: string; months?: number }; [key: string]: unknown };
}
interface School { id: string; [key: string]: unknown }
interface Tuition { low: number | null; high: number | null }
interface Budget { missing: string[]; end?: string; tuition?: Tuition; complete: boolean; total: number | null; totalLow: number | null }
interface ContinuationResult {
  status: string; missing: string[]; gapCost: number | null; complete: boolean;
  tuitionLow: number | null; tuitionHigh: number | null; total: number | null; totalLow: number | null;
}
export interface StageHousing { key: string; monthly: number | null; total: number | null; moving?: { total: number | null } | null }
interface JourneyResult {
  budget?: Budget; path?: ContinuationResult; missing: { stage?: string; key: string }[];
  work?: { city?: string; start?: string; end?: string; months?: number } | null;
  housing?: StageHousing[]; overlap: boolean; complete: boolean; knownTotal: number | null; knownLow: number | null;
}
/** Narrow contracts for the remaining JS calculators. They remain the only source of prices. */
export interface LegacyRouteModels {
  JSGStudyPlan: { schools: (catalogue: unknown) => School[] };
  JSGGuideCatalog: { campusName: (school: School, city: string | undefined) => string; cityLabel: (city: string, language: Language) => string };
  JSGRouteBudget: { calculate: (state: StudySettings, school: School) => Budget };
  JSGStudyContinuation?: { calculate: (state: StudySettings) => ContinuationResult; normalize: (next: StudySettings, first: StudySettings) => StudySettings };
  JSGJourneyPlan?: { calculate: (answers: RouteAnswers) => JourneyResult; addMonths: (start: string | undefined, months: number | undefined) => string | null };
}
export interface ImpactStage {
  key: StageKey; title?: string; city?: string | undefined; start?: string | undefined; end?: string | null | undefined;
  months?: number | undefined; tuition?: Tuition | null | undefined; housing?: StageHousing | undefined;
}
export interface ImpactSummary {
  selected: boolean; stages: ImpactStage[]; missing: { stage: string; key: string }[];
  overlap?: boolean; total: number | null; low: number | null; complete: boolean;
}
export const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export function signature(answers: RouteAnswers): string {
  const s = answers.studyPlan ?? {}, n = s.continuation ?? {}, career = answers.careerPlan ?? {}, h = answers.journeyPlan ?? {};
  return JSON.stringify([s.school, s.city, s.months, s.start, n.enabled, ...(n.enabled ? [n.type, n.city, n.school, n.months, n.start] : []), career.enabled, ...(career.enabled ? [career.city] : []), h.first?.housing, h.second?.housing, h.work?.housing, h.work?.months]);
}
export function describe(models: LegacyRouteModels, answers: RouteAnswers): ImpactSummary {
  // JS models normalize nested settings. Never lend them committed objects.
  const value = clone(answers), state = value.studyPlan;
  if (!state?.confirmed || !state.school) return { selected: false, stages: state ? [{ key: 'first', city: state.city, start: state.start, end: models.JSGJourneyPlan?.addMonths(state.start, state.months), months: state.months }] : [], missing: [{ stage: 'first', key: 'choice' }], total: null, low: null, complete: false };
  const schools = models.JSGStudyPlan.schools(models.JSGGuideCatalog), school = schools.find(s => s.id === state.school);
  const journey = models.JSGJourneyPlan?.calculate(value);
  const budget = journey?.budget ?? (school ? models.JSGRouteBudget.calculate(state, school) : undefined);
  const path = journey?.path ?? models.JSGStudyContinuation?.calculate(state);
  const missing = (budget?.missing ?? []).map(key => ({ stage: 'first', key }));
  if (path?.status === 'ready') missing.push(...path.missing.map(key => ({ stage: 'second', key })), ...(path.gapCost === null ? [{ stage: 'second', key: 'gap' }] : []));
  else if (state.continuation?.enabled) missing.push({ stage: 'second', key: path?.status === 'overlap' || path?.status === 'dates' ? 'dates' : 'choice' });
  if (journey) missing.push(...journey.missing.map(item => ({ stage: item.stage || 'first', key: item.key === 'overlap' ? 'dates' : item.key })));
  const stages: ImpactStage[] = [{ key: 'first', title: school ? models.JSGGuideCatalog.campusName(school, state.city) : '', city: state.city, start: state.start, end: budget?.end, months: state.months, tuition: budget?.tuition }];
  if (state.continuation?.enabled && models.JSGStudyContinuation) {
    const next = models.JSGStudyContinuation.normalize(state.continuation, state), institution = schools.find(s => s.id === next.school);
    stages.push({ key: 'second', title: institution ? models.JSGGuideCatalog.campusName(institution, next.city) : '', city: next.city, start: next.start, end: models.JSGJourneyPlan?.addMonths(next.start, next.months), months: next.months, tuition: path?.status === 'ready' && !path.missing.some(key => ['firstYear', 'later'].includes(key)) ? { low: path.tuitionLow, high: path.tuitionHigh } : null });
  }
  if (journey?.work) stages.push({ key: 'work', city: journey.work.city, start: journey.work.start, end: journey.work.end, months: journey.work.months });
  for (const stage of stages) stage.housing = journey?.housing?.find(h => h.key === stage.key);
  return { selected: true, stages, missing, overlap: Boolean(journey?.overlap || path?.status === 'overlap'), complete: Boolean(journey ? journey.complete : path ? path.status === 'ready' && path.complete : budget?.complete), total: journey ? journey.knownTotal : path?.status === 'ready' ? path.total : budget?.total ?? null, low: journey ? journey.knownLow : path?.status === 'ready' ? path.totalLow : budget?.totalLow ?? null };
}
