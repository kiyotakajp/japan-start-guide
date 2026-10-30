import type { Language } from './languages';
import type { SchoolKind } from './school-choice';
import type { QuestionId } from './questionnaire';
import type { QuizQuestionCopy } from './quiz-copy';

export interface QuizSchool extends Readonly<Record<string, unknown>> { id: string; type: SchoolKind }
export interface QuizCatalogue {
  schoolCities: (school: QuizSchool) => readonly string[];
  campusName: (school: QuizSchool, city: string) => string;
  campusUrl: (school: QuizSchool, city: string) => string | null | undefined;
  cityLabel: (city: string, language: Language) => string;
}
export interface QuizCampus { value: string; school: QuizSchool; city: string }
export interface QuizPreparationGate { requiresSchool: boolean; required: string; schoolError: string }
/** Narrow read-only ports to the existing catalogues and eligibility model. No new answer store. */
export interface QuizModels {
  JSGGuideCatalog: QuizCatalogue;
  JSGStudyPlan: { schools: (catalogue: QuizCatalogue) => readonly QuizSchool[] };
  JSGWorkExplorer: { workChoiceData: (language: Language) => unknown; sectorChoiceData: (language: Language) => unknown };
  JSGWorkGuide: { questions: (language: Language) => Record<'workTarget' | 'workSector', QuizQuestionCopy> };
  JSGRoutePath: { preparationGate: (answers: Readonly<Record<'goal' | 'workTarget' | 'workSector' | 'japanese' | 'studyTarget' | 'studyTeaching', string>>, language: Language) => QuizPreparationGate | null };
  JSGWorkQuizDesign?: { update: (form: HTMLFormElement, question: QuestionId) => void };
}
export function quizSchoolChoices(models: QuizModels, type: SchoolKind = 'language'): QuizCampus[] {
  return models.JSGStudyPlan.schools(models.JSGGuideCatalog).filter(school => school.type === type)
    .flatMap(school => models.JSGGuideCatalog.schoolCities(school).map(city => ({ value: `${school.id}:${city}`, school, city })));
}
// Resolve actual catalogue identities on every call; never infer a city or trust a draft's URL/name.
export const selectedQuizSchool = (models: QuizModels, value: unknown) => typeof value === 'string' ? quizSchoolChoices(models).find(choice => choice.value === value) ?? null : null;
export function selectedQuizInstitution(models: QuizModels, value: unknown, type: unknown): QuizCampus | null {
  return (type === 'college' || type === 'university') && typeof value === 'string' ? quizSchoolChoices(models, type).find(choice => choice.value === value) ?? null : null;
}
