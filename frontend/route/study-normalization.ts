import { studyBudgetMoneyKeys } from './study-budget-model';
import type { StudyBudgetMoneyKey } from './study-budget-model';
import { isStudyStartMonth } from './study-rules';

export interface StudyPlanSource extends Partial<Record<StudyBudgetMoneyKey, unknown>> {
  school?: unknown; city?: unknown; confirmed?: unknown; months?: unknown; start?: string;
  housing?: unknown; reserve?: unknown; residenceCity?: unknown; feeOption?: unknown; feeMode?: unknown;
  budgetOptions?: unknown; housingReference?: unknown; continuation?: unknown;
}
export interface StudyNormalizationAnswers {
  city?: string; targetDate?: string; budget?: number | null; studyTarget?: string;
}
export interface StudyNormalizationSchool {
  id: string; name: string; type?: string; city?: string; [key: string]: unknown;
}
export interface StudyNormalizedPlan extends Record<StudyBudgetMoneyKey, number | null | undefined> {
  version: 2; confirmed: boolean; school: string; city: string; months: number; start: string;
  housing: string; reserve: number; residenceCity: string; feeOption: string; feeMode: string;
  budgetOptions?: unknown; housingReference?: unknown;
  continuation?: { enabled?: boolean; [key: string]: unknown } | null | undefined;
}
export interface StudyNormalizationRules {
  schools: (catalog: unknown) => StudyNormalizationSchool[];
  cities: (school: StudyNormalizationSchool) => string[];
  durations: readonly number[]; numeric: (value: unknown) => number | null;
  referenceRent: (city: string) => number;
  selectCity: (value: StudyPlanSource | null | undefined, locations: string[], answers: StudyNormalizationAnswers) => string;
  feeMode: (value: StudyPlanSource | null | undefined, school: StudyNormalizationSchool | undefined) => string;
}
/** Borrow optional models on every normalization call; no account, DOM or persistence dependency. */
export interface StudyNormalizationModels {
  JSGJourneyHousing?: { duration: (school: StudyNormalizationSchool | undefined) => number | null | undefined };
  JSGHousingData?: {
    cityKey: (city: unknown) => string | null | undefined;
    reference: (value: unknown, state: StudyNormalizedPlan) => unknown;
  };
  JSGSchoolFees?: { list: (name: string, city: string) => { id: string }[] };
  JSGRouteBudget?: { normalize: (value: unknown) => unknown };
  JSGStudyContinuation?: { normalize: (value: unknown, state: StudyNormalizedPlan, target: string | undefined) => StudyNormalizedPlan['continuation'] };
  JSGRouteLanguages?: { considersEnglish: (answers: StudyNormalizationAnswers) => boolean };
}

/** Preserve the legacy defaults and call order; city/recovery and fee-mode policy stay with the host. */
export function normalizeStudyPlan(value: StudyPlanSource | null | undefined, answers: StudyNormalizationAnswers, catalog: unknown, rules: StudyNormalizationRules, models: StudyNormalizationModels): StudyNormalizedPlan {
  const list = rules.schools(catalog), locations = [...new Set(list.flatMap(rules.cities))];
  const city = rules.selectCity(value, locations, answers);
  const school = list.find(item => item.id === value?.school && rules.cities(item).includes(city));
  const state = {
    version: 2, confirmed: Boolean(school && value?.confirmed === true), school: school?.id || '', city,
    months: rules.durations.includes(Number(value?.months)) ? Number(value!.months) : 12,
    start: value?.start === '' || isStudyStartMonth(value?.start) ? value!.start : isStudyStartMonth(answers.targetDate) ? answers.targetDate : '',
    housing: ['dorm', 'share', 'apartment', 'other'].includes(value?.housing as string) ? value!.housing : 'dorm',
    reserve: rules.numeric(value?.reserve) !== null && Number(value!.reserve) <= 100 ? Number(value!.reserve) : 15,
    ...Object.fromEntries(studyBudgetMoneyKeys.map(key => [key, rules.numeric(value?.[key])])),
  } as StudyNormalizedPlan;
  const fixedDuration = models.JSGJourneyHousing?.duration(school);
  if (fixedDuration) {
    if (value?.months && Number(value.months) !== fixedDuration) { state.tuition = null; state.feeMode = ''; }
    state.months = fixedDuration;
  }
  state.residenceCity = models.JSGHousingData?.cityKey(value?.residenceCity) || '';
  if (!value) { state.rent = rules.referenceRent(city); state.living = 64000; state.funds = answers.budget; }
  if (!school) state.tuition = null;
  state.feeOption = models.JSGSchoolFees?.list(school?.name || '', city).some(item => item.id === value?.feeOption) ? value!.feeOption as string : '';
  state.feeMode = rules.feeMode(value, school);
  if (fixedDuration && value?.months && Number(value.months) !== fixedDuration) { state.feeMode = ''; state.feeOption = ''; }
  if (models.JSGRouteBudget) state.budgetOptions = models.JSGRouteBudget.normalize(value?.budgetOptions);
  if (models.JSGHousingData) state.housingReference = models.JSGHousingData.reference(value?.housingReference, { ...state, city: state.residenceCity || state.city });
  if (models.JSGStudyContinuation) state.continuation = models.JSGStudyContinuation.normalize(value?.continuation, state, answers.studyTarget);
  if (models.JSGRouteLanguages?.considersEnglish(answers) && state.continuation) state.continuation.enabled = false;
  return state;
}
