import { normalize } from './languages';
import { educationState } from './education';
import type { English, Teaching } from './languages';

export type FormValues = Record<string, string>;
export interface CollectedAnswers extends Record<string, unknown> {
  goal: string | undefined; age: string | undefined; city: string | undefined; companions: string | undefined;
  education: string; educationBasis: string; educationWorkTarget: '' | 'company'; educationInstitution: string;
  japanese: string; english: English; studyTeaching: Teaching; studyTarget: string; workTarget: string; workSector: string;
  languagePath: '' | 'school' | 'skip'; experience: string; travelStyle: string;
  tripDays: number | null; tripDaysUnknown: boolean; budget: number | null; budgetUnknown: boolean;
  targetDate: string | undefined; targetUnknown: boolean;
  languageSchool?: string; studyPlan?: StudyState; careerPlan?: Record<string, unknown>;
}
interface StudyState extends Record<string, unknown> { confirmed?: boolean; continuation?: Record<string, unknown> }
interface Campus { value: string; city: string; school: { id: string } }
/** Remaining calculators are JS, and keep the only implementation of their formulas. */
export interface AnswerModels {
  JSGWorkGuide: { normalize: (answers: { workTarget: string | undefined; workSector: string | undefined }) => { workTarget: string; workSector: string } };
  JSGRouteQuiz: { selectedSchool: (value: string | undefined) => Campus | null; selectedInstitution: (value: string | undefined, type: string) => Campus | null };
  JSGGuideCatalog: unknown;
  JSGStudyPlan: { normalize: (state: Record<string, unknown> | undefined, answers: CollectedAnswers, catalogue: unknown) => StudyState };
  JSGStudyCareer: { normalize: (state: { enabled: boolean; workTarget: string }) => Record<string, unknown> };
  JSGStudyContinuation: { normalize: (state: { enabled: boolean; type: string; school: string; city: string }, first: StudyState, type: string) => Record<string, unknown> };
}
export function formValues(form: HTMLFormElement): FormValues {
  const values = Object.create(null) as FormValues;
  for (const [key, value] of new FormData(form)) if (typeof value === 'string' && !['__proto__', 'constructor', 'prototype'].includes(key)) values[key] = value;
  return values;
}
export function collectAnswers(values: FormValues, models: AnswerModels): CollectedAnswers {
  const answers: CollectedAnswers = {
    goal: values.goal, age: values.age, education: values.education || '', educationBasis: values.educationBasis || '',
    educationWorkTarget: values.goal === 'study' && values.educationWorkTarget === 'company' ? 'company' : '', educationInstitution: values.educationInstitution || '',
    japanese: values.japanese || '', ...normalize(values), studyTarget: values.studyTarget || 'undecided',
    ...models.JSGWorkGuide.normalize({ workTarget: values.workTarget, workSector: values.workSector }),
    languagePath: values.languagePath === 'school' || values.languagePath === 'skip' ? values.languagePath : '',
    experience: values.experience || '', travelStyle: values.travelStyle || '',
    tripDays: values.tripDaysUnknown === 'true' ? null : Number(values.tripDays || 0), tripDaysUnknown: values.tripDaysUnknown === 'true',
    budget: values.budgetUnknown === 'true' ? null : Number(values.budget || 0), budgetUnknown: values.budgetUnknown === 'true',
    targetDate: values.targetUnknown === 'true' ? '' : values.targetDate, targetUnknown: values.targetUnknown === 'true', city: values.city, companions: values.companions,
  };
  if (answers.languagePath === 'school' && answers.goal !== 'travel') {
    const selected = models.JSGRouteQuiz.selectedSchool(values.languageSchool);
    answers.languageSchool = selected?.value || (values.languageSchool === 'later' ? 'later' : '');
    if (selected && selected.city.toLowerCase() === answers.city) answers.studyPlan = { ...models.JSGStudyPlan.normalize(undefined, answers, models.JSGGuideCatalog), school: selected.school.id, city: selected.city, confirmed: true };
  }
  if (answers.educationWorkTarget === 'company') {
    answers.careerPlan = models.JSGStudyCareer.normalize({ enabled: true, workTarget: 'company' });
    const chosen = models.JSGRouteQuiz.selectedInstitution(values.educationInstitution, answers.studyTarget);
    if (chosen && !educationState({ goal: answers.goal ?? '', workTarget: answers.workTarget, studyTarget: answers.studyTarget, education: answers.education, educationBasis: answers.educationBasis }).blocked) {
      if (answers.studyPlan?.confirmed) answers.studyPlan.continuation = models.JSGStudyContinuation.normalize({ enabled: true, type: answers.studyTarget, school: chosen.school.id, city: chosen.city }, answers.studyPlan, answers.studyTarget);
      else if (answers.languagePath !== 'school') answers.studyPlan = models.JSGStudyPlan.normalize({ school: chosen.school.id, city: chosen.city, confirmed: true, months: answers.studyTarget === 'university' ? 48 : 24 }, answers, models.JSGGuideCatalog);
    }
  }
  return answers;
}
export type AnswerOptions = Readonly<Record<string, readonly string[]>>;
export function validAnswers(value: unknown, options: AnswerOptions): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const data = value as Record<string, unknown>;
  if (!['study', 'work', 'move', 'travel'].some(goal => goal === data.goal)) return false;
  const groups = ['city', 'companions', ...(data.goal === 'travel' ? ['travelStyle'] : ['age', 'education', 'japanese', ...(data.goal === 'study' ? [] : ['experience'])])];
  return groups.every(group => options[group]?.some(id => id === data[group]))
    && (data.budget === null && data.budgetUnknown === true || typeof data.budget === 'number' && Number.isSafeInteger(data.budget) && data.budget >= 0 && data.budget <= 50000000)
    && (data.targetDate === '' && data.targetUnknown === true || typeof data.targetDate === 'string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(data.targetDate))
    && (data.goal !== 'travel' || data.tripDays === null && data.tripDaysUnknown === true || typeof data.tripDays === 'number' && Number.isInteger(data.tripDays) && data.tripDays >= 1 && data.tripDays <= 60);
}
