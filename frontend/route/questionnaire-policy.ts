import { questionIds } from './questionnaire';

export const questionnaireFields = [...questionIds, 'educationBasis', 'educationWorkTarget', 'languagePath', 'languageSchoolCity', 'educationInstitutionCity', 'budgetUnknown', 'targetUnknown', 'tripDaysUnknown'] as const;
export type QuestionnaireField = typeof questionnaireFields[number];
export type QuestionnaireValues = Readonly<Partial<Record<QuestionnaireField, string>>>;
export type AnswerPatch = Partial<Record<QuestionnaireField, string>>;
export const isQuestionnaireField = (value: string): value is QuestionnaireField => questionnaireFields.some(name => name === value);
const unknownFlags = { budget: 'budgetUnknown', targetDate: 'targetUnknown', tripDays: 'tripDaysUnknown' } as const;
export function knownAnswerPatch(name: string | undefined): AnswerPatch {
  return name && Object.hasOwn(unknownFlags, name) ? { [unknownFlags[name as keyof typeof unknownFlags]]: 'false' } : {};
}
/** Only explicit answer edits invalidate dependent answers; reading/localization never calls this. */
export function changedAnswerPatch(name: string | undefined): AnswerPatch {
  return {
    ...(['goal', 'studyTarget', 'workTarget', 'education'].includes(name ?? '') ? { educationBasis: '', educationInstitution: '' } : {}),
    ...(['goal', 'workTarget'].includes(name ?? '') ? { educationWorkTarget: '' } : {}),
    ...knownAnswerPatch(name),
    ...(['goal', 'studyTarget', 'workTarget', 'workSector'].includes(name ?? '') ? { languagePath: '', languageSchool: '', languageSchoolCity: '' } : {}),
    ...(name === 'workTarget' ? { workSector: 'undecided' } : {}),
  };
}
export const changesProfile = (name: string | undefined) => ['goal', 'studyTarget', 'workTarget'].includes(name ?? '');
export function educationStudyPatch(value: unknown, answers: QuestionnaireValues): AnswerPatch | null {
  if ((value !== 'college' && value !== 'university') || answers.goal !== 'work' || answers.workTarget !== 'company') return null;
  return { educationWorkTarget: 'company', educationBasis: '', educationInstitution: '', goal: 'study', studyTarget: value,
    studyTeaching: answers.studyTeaching || 'japanese', english: answers.english || 'unknown' };
}
export function preparationPatch(value: 'school' | 'skip', answers: QuestionnaireValues): AnswerPatch {
  return { languagePath: value, ...(value === 'skip' ? { languageSchool: '', ...(answers.studyTarget === 'language' ? { studyTarget: 'undecided' } : {}) } : {}) };
}
export interface ProfileControl { name: QuestionnaireField; disabled: boolean; required: boolean }
export interface QuestionnaireProfile { travel: boolean; controls: ProfileControl[] }
export function questionnaireProfile(answers: QuestionnaireValues): QuestionnaireProfile {
  const travel = answers.goal === 'travel', study = answers.goal === 'study', work = answers.goal === 'work', degree = study && answers.studyTarget !== 'language';
  return { travel, controls: [
    { name: 'studyTarget', disabled: !study, required: false }, { name: 'workTarget', disabled: !work, required: false },
    { name: 'workSector', disabled: !work || answers.workTarget !== 'ssw', required: false },
    { name: 'experience', disabled: travel || study, required: !travel && !study }, { name: 'age', disabled: travel, required: !travel },
    { name: 'studyTeaching', disabled: !degree, required: degree }, { name: 'english', disabled: !degree, required: degree },
  ] };
}
