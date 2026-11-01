import type { HousingStageInput, HousingStageResult } from './housing-stage-model';

export interface HousingProjectionBudget {
  livingParts?: Record<string, unknown> | null | undefined;
  [key: string]: unknown;
}
interface HousingProjectionCosts {
  rent?: unknown; living?: unknown;
  budgetOptions?: HousingProjectionBudget | null | undefined;
  [key: string]: unknown;
}
export interface HousingProjectionContinuation extends HousingProjectionCosts {
  enabled?: unknown; school: string; city: string; months: number; start: string;
  transitionScope?: unknown; transition?: unknown;
}
export interface HousingProjectionStudy extends HousingProjectionCosts {
  school: string; city: string; months: number; start: string; housing?: unknown;
  continuation?: Partial<HousingProjectionContinuation> | null | undefined;
}
export interface HousingProjectionAnswers {
  studyPlan: HousingProjectionStudy;
  journeyPlan?: {
    first?: { housing?: unknown } | null;
    second?: { housing?: unknown } | null;
    work?: { housing?: unknown; months?: unknown } | null;
  } | null | undefined;
  careerPlan?: { enabled?: unknown; city?: unknown } | null | undefined;
}
export interface HousingProjectionSchool { id: string; name?: string; [key: string]: unknown }
/** Borrow live catalogue/continuation rules; this projection does not normalize saved answers. */
export interface HousingProjectionModels {
  JSGGuideCatalog: unknown;
  JSGStudyPlan: { schools: (catalog: unknown) => HousingProjectionSchool[] };
  JSGHousingData: { money: (value: unknown) => number | null | undefined; cityKey: (value: unknown) => string | null | undefined };
  JSGStudyContinuation: {
    eligible: (first: HousingProjectionStudy) => boolean;
    normalize: (value: Partial<HousingProjectionContinuation>, first: HousingProjectionStudy) => HousingProjectionContinuation;
  };
}
export interface HousingProjectionStages {
  duration: (school: HousingProjectionSchool | undefined) => number | null | undefined;
  stage: (input: HousingStageInput) => HousingStageResult;
}
/** Derive first/next/work housing on copies, retaining the original accounting and unknown dates. */
export function projectJourneyHousing(answers: HousingProjectionAnswers, models: HousingProjectionModels, stagesModel: HousingProjectionStages): { first: HousingProjectionStudy; stages: HousingStageResult[] } {
  const original = answers.studyPlan, first: HousingProjectionStudy = { ...original, budgetOptions: { ...original.budgetOptions } };
  const settings = answers.journeyPlan || {}, stages: HousingStageResult[] = [];
  const schools = models.JSGStudyPlan.schools(models.JSGGuideCatalog);
  const institution = schools.find(item => item.id === first.school);
  const fixed = stagesModel.duration(institution);
  if (fixed && first.months !== fixed) { first.months = fixed; first.tuition = null; first.feeMode = ''; first.feeOption = ''; }
  const firstHome = stagesModel.stage({ key: 'first', city: first.city, type: settings.first?.housing || first.housing, months: first.months, start: first.start, school: institution });
  stages.push(firstHome);
  const apply = (target: HousingProjectionCosts, housing: HousingStageResult) => {
    target.rent = housing.rent + housing.management;
    // Replace the old utility component, not the entire all-in living allowance.
    const parts = target.budgetOptions?.livingParts;
    if (parts) target.budgetOptions = { ...target.budgetOptions, livingParts: { ...parts, utilities: housing.utilities } };
    else target.living = Math.max(0, (models.JSGHousingData.money(target.living) ?? 64000) - 8000) + housing.utilities;
  };
  apply(first, firstHome); first.setup = firstHome.setup + firstHome.renewal; first.residenceCity = '';
  let previous = firstHome;
  if (models.JSGStudyContinuation.eligible(first) && original.continuation?.enabled) {
    const next = { ...models.JSGStudyContinuation.normalize(original.continuation, first) };
    first.continuation = next;
    // An unconfirmed old transition may contain moving costs. Change only the projection.
    if (next.transitionScope !== 'exams') next.transition = null;
    if (next.school) {
      const second = stagesModel.stage({ key: 'second', city: next.city, type: settings.second?.housing || 'dorm', months: next.months, start: next.start, school: schools.find(item => item.id === next.school), previousCity: previous.city });
      stages.push(second); apply(next, second); previous = second;
    }
  }
  if (answers.careerPlan?.enabled) {
    const city = models.JSGHousingData.cityKey(answers.careerPlan.city);
    if (city) {
      const months = [1, 3, 6, 12, 24].includes(Number(settings.work?.months)) ? Number(settings.work!.months) : 3;
      stages.push(stagesModel.stage({ key: 'work', city, type: settings.work?.housing || 'apartment', months, start: original.continuation?.enabled && previous.key === 'first' ? '' : previous.end, previousCity: previous.city }));
    }
  }
  return { first, stages };
}
