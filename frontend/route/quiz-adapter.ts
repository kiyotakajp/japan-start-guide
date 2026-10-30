import type { input } from 'zod';
import { quizCopy } from './quiz-copy';
import type { QuizCopy, QuizQuestionCopy } from './quiz-copy';
import { quizSchoolChoices, selectedQuizInstitution, selectedQuizSchool } from './quiz-models';
import type { QuizModels } from './quiz-models';
import { createQuestionnaire } from './questionnaire-controller';
import { educationCopy, educationState } from './education';
import type { EducationAnswers } from './education';
import { question as languageQuestion } from './languages';
import type { Language } from './languages';
import { profileQuestion } from './optional-answers';
import type { GoalCopy } from './GoalPicker';
import type { QuestionId } from './questionnaire';
import type { QuestionnaireField } from './questionnaire-policy';
import { questionnaireSelectNames } from './QuestionnaireFields';
import { optionalFields } from './QuizControls';
import type { OptionalField } from './QuizControls';
import type { QuestionnaireContentData } from './QuestionnaireContent';
import type { schoolPickerSchema, SchoolKind } from './school-choice';
import type { QuizFrameData } from './QuizFrame';

export type QuizViews = Pick<typeof import('./language-entry'), 'goals' | 'mountQuestionnaireContent' | 'mountSchoolQuestions' | 'mountQuizFrame'>;
export interface QuizActions { onNext: () => void; onBack: () => void; onError: (message: string) => void; canEdit?: () => boolean }
export type QuizGoalCopy = GoalCopy & { back: string };
type NativeControl = HTMLInputElement | HTMLSelectElement;
export interface QuizController {
  render: () => void; copy: () => QuizCopy; current: () => QuestionId; sequence: () => QuestionId[];
  focus: () => void; validatePreparation: () => boolean; validateEducation: () => boolean; last: () => boolean;
  go: (delta: number) => void; restore: (question: unknown) => void; reset: () => void; fields: () => NativeControl[];
  invalidFocus: () => void; refresh: () => void; hideNote: () => void;
}
const bindings = new WeakMap<HTMLFormElement, QuizController>();
function requireView<T>(binding: T | null): T { if (!binding) throw new Error('Questionnaire view has retired'); return binding; }
const unknownFlags = { budget: 'budgetUnknown', targetDate: 'targetUnknown', tripDays: 'tripDaysUnknown' } as const;
const isOptional = (name: QuestionId): name is OptionalField => optionalFields.some(field => field === name);

/** Typed composition only: the native form, navigation, eligibility models and save coordinator keep their roles. */
export function mountQuizAdapter(form: HTMLFormElement, getLanguage: () => Language, getGoalCopy: () => QuizGoalCopy, actions: QuizActions, models: QuizModels, views: QuizViews): QuizController {
  const existing = bindings.get(form); if (existing) return existing;
  const view = form.ownerDocument.defaultView; if (!view) throw new Error('Questionnaire has no window');
  const language = (): Language => { const value = getLanguage(); return value === 'en' || value === 'jp' ? value : 'ru'; };
  const c = (): QuizCopy => quizCopy[language()];
  const host = <T extends HTMLElement>(selector: string): T => { const value = form.querySelector<T>(selector); if (!value) throw new Error(`Missing questionnaire host: ${selector}`); return value; };
  const read = (name: QuestionnaireField) => { const value = form.elements.namedItem(name); if (value && 'value' in value && typeof value.value === 'string') return value.value; throw new Error(`Missing questionnaire answer: ${name}`); };
  const field = (name: Exclude<QuestionnaireField, 'goal'>): NativeControl => {
    const value = form.elements.namedItem(name);
    if (value instanceof view.HTMLInputElement || value instanceof view.HTMLSelectElement) return value;
    throw new Error(`Missing questionnaire control: ${name}`);
  };
  const select = (name: Exclude<QuestionnaireField, 'goal'>): HTMLSelectElement => { const value = field(name); if (!(value instanceof view.HTMLSelectElement)) throw new Error(`Expected questionnaire select: ${name}`); return value; };
  const change = (name: Exclude<QuestionnaireField, 'goal'>) => field(name).dispatchEvent(new view.Event('change', { bubbles: true }));
  const educationAnswers = (): Required<EducationAnswers> => ({ goal: read('goal'), workTarget: read('workTarget'), studyTarget: read('studyTarget'), education: read('education'), educationBasis: read('educationBasis'), educationWorkTarget: read('educationWorkTarget') });
  const educationGate = () => educationState(educationAnswers());
  const ec = () => educationCopy[language()];
  function question(name: QuestionId): QuizQuestionCopy {
    if (name === 'educationInstitution') return [ec().institutionTitle, ec().institutionHint];
    const shared = languageQuestion(name, language()) ?? profileQuestion(name, language()); if (shared) return shared;
    const base: Partial<Record<QuestionId, QuizQuestionCopy>> = c().questions;
    if (base[name]) return base[name];
    if (name === 'workTarget' || name === 'workSector') return models.JSGWorkGuide.questions(language())[name];
    throw new Error(`Missing questionnaire copy: ${name}`);
  }
  const goalHost = host<HTMLFieldSetElement>('.route-choice-grid-goals'), educationNotice = host('#routeEducationAdvice');
  const institutionStep = host('[data-school-question="institution"]'), institutionHost = host('[data-school-question="institution"] [data-school-picker-root]');
  const schoolStep = host('[data-school-question="language"]'), schoolHost = host('[data-school-question="language"] [data-school-picker-root]'), advice = host('#routeLanguageAdvice');
  const presentation = () => ({ language: language(), work: models.JSGWorkExplorer.workChoiceData(language()), sectors: models.JSGWorkExplorer.sectorChoiceData(language()) });
  const content = requireView(views.mountQuestionnaireContent(form, presentation(), {
    editable: () => actions.canEdit?.() !== false,
    education(action) {
      if (action === 'review') { field('educationBasis').value = educationGate().token; change('educationBasis'); }
      else form.dispatchEvent(new view.CustomEvent('educationStudy', { detail: action }));
    },
    edit(name) {
      if (!sequence().includes(name)) return;
      navigation.restore(name); render(); content.focus(); form.dispatchEvent(new view.Event('input', { bubbles: true }));
    },
  }));
  const pickerCities = () => [...select('city').options].filter(option => option.value && option.value !== 'any').map(option => ({ value: option.value, label: option.textContent ?? '' }));
  function pickerData(type: SchoolKind, value: string, filter: string, required: boolean, message: string, title: string): input<typeof schoolPickerSchema> {
    const kinds: readonly SchoolKind[] = type === 'language' ? ['language'] : ['college', 'university'];
    return { kind: type, value, filter, required, requiredMessage: message, title, disabled: false, cities: pickerCities(),
      choices: kinds.flatMap(kind => quizSchoolChoices(models, kind)).map(choice => ({ value: choice.value, schoolId: choice.school.id, type: choice.school.type, city: choice.city,
        name: models.JSGGuideCatalog.campusName(choice.school, choice.city), cityLabel: models.JSGGuideCatalog.cityLabel(choice.city, language()), url: models.JSGGuideCatalog.campusUrl(choice.school, choice.city) })),
      copy: { city: c().schoolCity, allCities: c().allCities, pending: type === 'language' ? c().schoolPending : ec().institutionPending, later: c().schoolLater,
        empty: type === 'language' ? c().schoolEmpty : ec().empty, website: c().schoolWebsite, chosen: c().chosen, change: ec().change } };
  }
  const schoolQuestions = requireView(views.mountSchoolQuestions(form, {
    language: pickerData('language', '', '', false, '', c().questions.languageSchool[0]),
    institution: pickerData('college', '', '', true, ec().institutionPending, ec().institutionTitle),
  }, {
    editable: () => actions.canEdit?.() !== false,
    institution: {
      onFilter(value) { field('educationInstitutionCity').value = value; change('educationInstitutionCity'); },
      onChoose(value) {
        const chosen = selectedQuizInstitution(models, value, read('studyTarget')); if (!chosen || field('educationInstitution').disabled) return;
        field('educationInstitution').value = chosen.value;
        if (read('languagePath') !== 'school') field('city').value = chosen.city.toLowerCase();
        change('educationInstitution');
      },
      onChangeType() { navigation.restore('studyTarget'); render(); content.focus(); },
    },
    language: {
      onFilter(value) { field('languageSchoolCity').value = value; change('languageSchoolCity'); },
      onChoose(value) {
        if (field('languageSchool').disabled) return;
        const chosen = selectedQuizSchool(models, value); if (!chosen && (value !== 'later' || preparationGate()?.requiresSchool)) return;
        field('languageSchool').value = value; if (chosen) field('city').value = chosen.city.toLowerCase(); change('languageSchool');
      }, onChangeType() {},
    },
  }));
  const preparationGate = () => models.JSGRoutePath.preparationGate({ goal: read('goal'), workTarget: read('workTarget'), workSector: read('workSector'), japanese: read('japanese'), studyTarget: read('studyTarget'), studyTeaching: read('studyTeaching') }, language());
  const institutionData = () => {
    const target = read('studyTarget'), kind = target === 'college' || target === 'university' ? target : 'college';
    return { ...pickerData(kind, read('educationInstitution'), read('educationInstitutionCity'), true, ec().institutionPending, ec().institutionTitle), disabled: field('educationInstitution').disabled };
  };
  const languageData = () => { const gate = preparationGate(); return { ...pickerData('language', read('languageSchool'), read('languageSchoolCity'), Boolean(gate?.requiresSchool), gate?.schoolError ?? '', c().questions.languageSchool[0]), disabled: field('languageSchool').disabled }; };
  form.classList.add('route-quiz');
  const frame = requireView(views.mountQuizFrame(form, actions));
  const navigation = createQuestionnaire(() => ({
    answers: { ...educationAnswers(), goal: read('goal'), studyTarget: read('studyTarget'), workTarget: read('workTarget'), languagePath: read('languagePath'), educationWorkTarget: read('educationWorkTarget'), studyTeaching: read('studyTeaching'), city: read('city') },
    campus: { languageSchoolCity: selectedQuizSchool(models, read('languageSchool'))?.city ?? null, institutionCity: selectedQuizInstitution(models, read('educationInstitution'), read('studyTarget'))?.city ?? null },
    guards: { educationBlocked: educationGate().blocked, institutionSelected: !!selectedQuizInstitution(models, read('educationInstitution'), read('studyTarget')), requiresSchool: Boolean(preparationGate()?.requiresSchool), languageSchoolSelected: !!selectedQuizSchool(models, read('languageSchool')), languagePath: read('languagePath') },
  }));
  const sequence = () => content.active() ? navigation.sequence() : [];
  const unknown = (name: OptionalField) => read(unknownFlags[name]) === 'true';
  function render() {
    if (!content.active()) return;
    views.goals(goalHost, read('goal'), getGoalCopy(), 'quiz-hint-goal');
    const state = navigation.snapshot(), key = state.current, list = state.questions, index = state.index;
    field('languageSchool').disabled = field('languageSchoolCity').disabled = !list.includes('languageSchool'); field('languageSchool').required = !field('languageSchool').disabled;
    if (key === 'languageSchool') schoolQuestions.show('language', languageData());
    field('educationInstitution').disabled = field('educationInstitutionCity').disabled = !list.includes('educationInstitution'); field('educationInstitution').required = !field('educationInstitution').disabled;
    if (key === 'educationInstitution') schoolQuestions.show('institution', institutionData());
    const entries = list.slice(0, index).map(name => {
      const value = name === 'goal' ? form.querySelector('[name="goal"]:checked')?.closest('label')?.querySelector('strong')?.textContent
        : isOptional(name) && unknown(name) ? c().unknown : field(name).tagName === 'SELECT' ? select(name).selectedOptions[0]?.textContent : read(name);
      return { id: name, question: question(name)[0], value: value ?? '' };
    });
    const choices = Object.fromEntries(questionnaireSelectNames.map(name => [name, { title: question(name)[0], value: read(name), disabled: field(name).disabled,
      options: [...select(name).options].map((option): [string, string] => [option.value, option.textContent ?? '']) }])) as QuestionnaireContentData['choices'];
    const optional = Object.fromEntries(optionalFields.map(name => [name, { unknown: unknown(name), disabled: field(name).disabled, label: name === 'budget' ? c().unknownBudget : c().unknown, monthsLabel: c().months }])) as QuestionnaireContentData['optional'];
    const packet: QuestionnaireContentData = { question: key, choices, optional, education: educationAnswers(), trail: { title: c().trail, edit: c().edit, unknown: c().unknown, entries, hidden: index === 0, disabled: false } };
    const header = content.update(packet); if (!header) return;
    const [title, explanation] = question(key);
    const heading: QuizFrameData = { question: key, position: index + 1, total: list.length, title, hint: key === 'budget' && ['move', 'work'].includes(read('goal')) ? c().workBudget : explanation,
      goal: form.querySelector('[name="goal"]:checked')?.closest('label')?.querySelector('strong')?.textContent ?? '', disabled: false, copy: { ...c(), back: getGoalCopy().back } };
    frame.update(header, heading); models.JSGWorkQuizDesign?.update(form, key);
  }
  function attention(target: HTMLElement, focus: HTMLElement | null) {
    target.classList.remove('route-choice-attention'); void target.offsetWidth; target.classList.add('route-choice-attention');
    target.scrollIntoView({ block: 'nearest', behavior: 'auto' }); focus?.focus({ preventScroll: true });
  }
  function validateEducation() {
    if (!content.active()) return false;
    const blocked = navigation.educationBlock(); if (!blocked) return true;
    const gate = educationGate(); navigation.restore(blocked); render();
    const target = blocked === 'education' ? educationNotice : institutionStep;
    actions.onError(blocked === 'education' ? gate.kind === 'work' ? ec().error : ec().nineError : ec().institutionPending);
    attention(target, target === institutionStep ? institutionHost.querySelector('select') : target.querySelector('button, summary')); return false;
  }
  function validatePreparation() {
    if (!content.active()) return false;
    const blocked = navigation.preparationBlock(); if (!blocked) return true;
    const gate = preparationGate(); if (!gate) return false;
    navigation.restore(blocked); render(); actions.onError(blocked === 'japanese' ? gate.required : gate.schoolError);
    attention(blocked === 'japanese' ? advice : schoolStep, blocked === 'languageSchool' ? schoolHost.querySelector('select') : advice.querySelector('[data-language-path="school"]')); return false;
  }
  const binding: QuizController = {
    render, copy: c, current: navigation.current, sequence, focus: () => content.focus(), validatePreparation, validateEducation,
    last: () => content.active() && navigation.snapshot().last,
    go(delta) { if (content.active()) { navigation.go(delta); render(); content.focus(); } },
    restore(name) { if (content.active()) { navigation.restore(name); render(); } }, reset() { if (content.active()) { navigation.reset(); render(); } },
    fields() { return !content.active() ? [] : navigation.current() === 'goal' ? [...form.querySelectorAll<HTMLInputElement>('[name="goal"]')] : [field(navigation.current() as Exclude<QuestionId, 'goal'>)]; },
    invalidFocus: () => content.invalidFocus(),
    refresh() { if (!content.active()) return; content.localize(presentation()); schoolQuestions.refresh('language', languageData()); schoolQuestions.refresh('institution', institutionData()); render(); },
    hideNote: () => frame.hideResume(),
  };
  bindings.set(form, binding); return binding;
}
