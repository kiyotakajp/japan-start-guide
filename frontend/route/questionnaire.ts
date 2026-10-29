import { considersEnglish } from './languages';
import type { Answers } from './languages';

export const questionIds = ['goal', 'workTarget', 'workSector', 'studyTarget', 'japanese', 'studyTeaching', 'languageSchool', 'english', 'education', 'educationInstitution', 'experience', 'age', 'travelStyle', 'tripDays', 'city', 'targetDate', 'budget', 'companions'] as const;
export type QuestionId = typeof questionIds[number];
export type QuestionnaireAnswers = Answers & { workTarget?: string; languagePath?: string; educationWorkTarget?: string };
export type CampusSelection = { languageSchoolCity: string | null; institutionCity: string | null };

/** Branching only: the catalogue adapter resolves explicit campus choices, never guesses them. */
export function questionSequence(answers: QuestionnaireAnswers, campus: CampusSelection): QuestionId[] {
  const goal = answers.goal, school = goal !== 'travel' && answers.languagePath === 'school';
  const degree = goal === 'study' && answers.studyTarget !== 'language';
  const institution = goal === 'study' && answers.educationWorkTarget === 'company' && ['college', 'university'].includes(answers.studyTarget ?? '') && !considersEnglish(answers);
  const profile: QuestionId[] = goal === 'travel' ? ['travelStyle', 'tripDays'] : [
    ...(goal === 'work' ? ['workTarget' as const, ...(answers.workTarget === 'ssw' ? ['workSector' as const] : [])] : []),
    ...(goal === 'study' ? ['studyTarget' as const] : []), 'japanese',
    ...(degree ? ['studyTeaching' as const] : []), ...(school ? ['languageSchool' as const] : []), ...(degree ? ['english' as const] : []), 'education',
    ...(institution ? ['educationInstitution' as const] : []), ...(goal === 'study' ? [] : ['experience' as const]), 'age',
  ];
  const selectedCity = school ? campus.languageSchoolCity : institution ? campus.institutionCity : null;
  return ['goal', ...profile, ...(selectedCity && answers.city === selectedCity.toLowerCase() ? [] : ['city' as const]), 'targetDate', 'budget', 'companions'];
}

export type QuestionGuards = { educationBlocked: boolean; institutionSelected: boolean; requiresSchool: boolean; languageSchoolSelected: boolean; languagePath: string };
export function guardedQuestion(sequence: readonly QuestionId[], requested: string, guards: QuestionGuards): QuestionId {
  let key = sequence.find(question => question === requested) ?? 'goal';
  const after = (question: QuestionId) => sequence.includes(question) && sequence.indexOf(key) > sequence.indexOf(question);
  if (guards.educationBlocked && after('education')) key = 'education';
  if (!guards.institutionSelected && after('educationInstitution')) key = 'educationInstitution';
  if (guards.requiresSchool && after('japanese')) {
    if (guards.languagePath !== 'school') key = 'japanese';
    else if (!guards.languageSchoolSelected && after('languageSchool')) key = 'languageSchool';
  }
  return key;
}
