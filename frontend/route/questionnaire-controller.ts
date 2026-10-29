import { guardedQuestion, questionSequence } from './questionnaire';
import type { CampusSelection, QuestionGuards, QuestionId, QuestionnaireAnswers } from './questionnaire';

export interface QuestionnaireContext { answers: QuestionnaireAnswers; campus: CampusSelection; guards: QuestionGuards }
export interface QuestionnaireState { current: QuestionId; questions: QuestionId[]; index: number; first: boolean; last: boolean }
/** Navigation only. No DOM, storage, network or second copy of the answers. */
export function createQuestionnaire(getContext: () => QuestionnaireContext) {
  let current: QuestionId = 'goal';
  const sequence = () => { const context = getContext(); return questionSequence(context.answers, context.campus); };
  function snapshot(): QuestionnaireState {
    const context = getContext(), questions = questionSequence(context.answers, context.campus);
    current = guardedQuestion(questions, current, context.guards);
    const index = questions.indexOf(current);
    return { current, questions, index, first: index === 0, last: index === questions.length - 1 };
  }
  function restore(value: unknown) {
    current = sequence().find(id => id === value) ?? 'goal';
    return snapshot();
  }
  function go(delta: number) {
    const questions = sequence();
    if (Number.isFinite(delta) && Number.isInteger(delta)) current = questions[Math.max(0, Math.min(questions.length - 1, questions.indexOf(current) + delta))] ?? 'goal';
    return snapshot();
  }
  function educationBlock(): 'education' | 'educationInstitution' | null {
    const context = getContext(), questions = questionSequence(context.answers, context.campus), { guards } = context, index = questions.indexOf(current);
    if (guards.educationBlocked && questions.includes('education') && index >= questions.indexOf('education')) return 'education';
    if (!guards.institutionSelected && questions.includes('educationInstitution') && index >= questions.indexOf('educationInstitution')) return 'educationInstitution';
    return null;
  }
  function preparationBlock(): 'japanese' | 'languageSchool' | null {
    const context = getContext(), questions = questionSequence(context.answers, context.campus), { guards } = context;
    if (!guards.requiresSchool || !questions.includes('japanese') || questions.indexOf(current) < questions.indexOf('japanese')) return null;
    if (guards.languagePath !== 'school') return 'japanese';
    if (current !== 'japanese' && !guards.languageSchoolSelected) return 'languageSchool';
    return null;
  }
  return Object.freeze({ snapshot, sequence, restore, go, current: () => current, reset: () => restore('goal'), educationBlock, preparationBlock });
}
