import { changedAnswerPatch, changesProfile, educationStudyPatch, knownAnswerPatch, preparationPatch, questionnaireProfile } from './questionnaire-policy';
import type { AnswerPatch, QuestionnaireField, QuestionnaireProfile, QuestionnaireValues } from './questionnaire-policy';
import type { CollectedAnswers } from './answers';
import type { QuestionId } from './questionnaire';

export interface QuestionnaireQuiz {
  render: () => void; restore: (question: QuestionId) => void; reset: () => void; current: () => QuestionId;
  go: (delta: number) => void; last: () => boolean; focus: () => void; invalidFocus: () => void;
  validatePreparation: () => boolean; validateEducation: () => boolean;
}
export interface QuestionnaireRuntimePorts {
  active: () => boolean; values: () => QuestionnaireValues; patch: (patch: AnswerPatch) => void;
  profile: (profile: QuestionnaireProfile) => void; advice: () => void; nativeValid: () => boolean;
  quiz: QuestionnaireQuiz; clearError: () => void; invalid: () => void; draft: () => void; links: () => void;
  answers: () => CollectedAnswers; valid: (answers: CollectedAnswers) => boolean; complete: (answers: CollectedAnswers) => void;
  prefersEnglish: () => boolean; change: (field: QuestionnaireField) => void;
}
/** Coordinates the existing quiz and native answer model. No parallel answers, calculators, storage or HTTP client. */
export function createQuestionnaireRuntime(ports: QuestionnaireRuntimePorts) {
  let retired = false;
  const active = () => !retired && ports.active();
  function profile() { if (retired) return; ports.profile(questionnaireProfile(ports.values())); ports.advice(); }
  function change(name?: string) {
    if (!active()) return false;
    ports.patch(changedAnswerPatch(name));
    if (changesProfile(name)) profile(); else ports.advice();
    ports.quiz.render(); ports.clearError(); ports.draft(); ports.links(); return true;
  }
  function input(name?: string) {
    if (!active()) return false;
    const patch = knownAnswerPatch(name); ports.patch(patch);
    if (Object.keys(patch).length) ports.quiz.render();
    ports.draft(); return true;
  }
  function validate(choosingPreparation = false) {
    if (!active()) return false;
    if (!choosingPreparation && !ports.quiz.validatePreparation()) return false;
    if (!ports.quiz.validateEducation()) return false;
    if (ports.nativeValid()) return true;
    ports.invalid(); ports.quiz.invalidFocus(); return false;
  }
  function advance() {
    if (!validate()) return false;
    if (!ports.quiz.last()) { ports.quiz.go(1); ports.clearError(); ports.draft(); return true; }
    const answers = ports.answers();
    if (!ports.valid(answers)) { ports.quiz.reset(); ports.invalid(); ports.quiz.focus(); return false; }
    ports.complete(answers); return true;
  }
  function back() {
    if (!active() || ports.quiz.current() === 'goal') return false;
    ports.quiz.go(-1); ports.clearError(); ports.draft(); return true;
  }
  function preparation(value: unknown) {
    if (!active() || (value !== 'english' && value !== 'school' && value !== 'skip')) return false;
    if (value === 'english') {
      ports.patch({ studyTeaching: 'english' }); ports.change('studyTeaching');
      ports.quiz.restore('studyTeaching'); ports.quiz.focus(); ports.clearError(); ports.draft(); return true;
    }
    if ((value !== 'school' && value !== 'skip') || !validate(value === 'school')) return false;
    ports.patch(preparationPatch(value, ports.values())); profile();
    if (value === 'school') { ports.quiz.restore('languageSchool'); ports.quiz.focus(); ports.clearError(); ports.draft(); }
    else advance();
    return true;
  }
  function educationStudy(value: unknown) {
    if (!active()) return false;
    const patch = educationStudyPatch(value, ports.values()); if (!patch) return false;
    ports.patch(patch); profile(); ports.quiz.restore(ports.prefersEnglish() ? 'studyTeaching' : 'educationInstitution');
    ports.quiz.focus(); ports.clearError(); ports.draft(); return true;
  }
  return Object.freeze({ profile, change, input, validate, advance, back, preparation, educationStudy, destroy: () => { retired = true; } });
}
export type QuestionnaireRuntime = ReturnType<typeof createQuestionnaireRuntime>;
