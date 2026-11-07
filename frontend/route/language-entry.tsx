import { createRoot } from 'react-dom/client';
export {browserReactRuntime as housingReactRuntime} from '../lib/browser-react-runtime';
import { bindStudyContinuation, continuationFor } from './study-continuation-binding';
import type { ContinuationControllerConfig, ContinuationViewModels } from './study-continuation-binding';
import type { ContinuationFirst } from './continuation-model';
export function mountStudyContinuation(section: HTMLElement, first: ContinuationFirst, language: Language, notify: (first: ContinuationFirst, saved: string, storage: string) => void, profile: ContinuationFirst & EducationAnswers, config: ContinuationControllerConfig) {
  return bindStudyContinuation(section,first,language,notify,profile,config,globalThis as unknown as ContinuationViewModels,{render,cleanup:(host,retire)=>rootCleanup.set(host,retire)});
}
export function configureStudyContinuation(section: HTMLElement, busy: () => boolean) { continuationFor(section)?.housing(busy); }
import { bindStudyRuntime } from './study-runtime';
import type { StudyRuntimeAnswers, StudyRuntimeBinding, StudyRuntimeConfig, StudyRuntimeHooks, StudyRuntimeModels, StudyRuntimeState } from './study-runtime';
export function mountStudyRuntime(container: HTMLElement, state: StudyRuntimeState, answers: StudyRuntimeAnswers, language: Language, config: StudyRuntimeConfig, hooks: StudyRuntimeHooks): StudyRuntimeBinding {
  return bindStudyRuntime(container, state, answers, language, config, hooks, globalThis as unknown as StudyRuntimeModels);
}
export { studyPlanText } from './study-plan-copy';
export { createStudyPresentation } from './study-presentation';
export { bindStudyEdits as mountStudyEdits } from './study-edits-binding';
export { bindStudyActions as mountStudyActions } from './study-actions-binding';
export { createStudyFields, studyFieldList } from './study-fields-data';
import { bindStudyView } from './study-view-binding';
import type { StudyViewPorts } from './study-view-binding';
import type { StudyBudgetPeriod, StudyViewConfig, StudyViewState } from './study-view';
export function mountStudyView(form: HTMLFormElement, state: StudyViewState, config: StudyViewConfig, ports: Omit<StudyViewPorts, 'report'> & { unified: (host: HTMLElement, value: StudyBudgetPeriod, context: string) => void }) {
  return bindStudyView(form, state, config, { ...ports, report(host, view) {
    if (view.kind === 'message') budgetReportMessage(host, view.text);
    else if (view.kind === 'legacy') renderLegacyBudgetReport(host, view.data);
    else ports.unified(host, view.value, view.context);
  } });
}
import { bindStudyPlanShell } from './study-plan-shell-binding';
export { studyPlanShellFor } from './study-plan-shell-binding';
export function mountStudyPlanShell(container: HTMLElement, value: unknown) { return bindStudyPlanShell(container, value, { onPrint: () => window.print() }, { render, unmount, cleanup: (host, retire) => { rootCleanup.set(host, retire); } }); }
import { createResultCoordinator as resultCoordinator } from './result-coordinator';
import type { ResultCoordinatorModels, ResultCoordinatorPorts } from './result-coordinator';
export function createResultCoordinator(ports: ResultCoordinatorPorts) { return resultCoordinator(ports, globalThis as unknown as ResultCoordinatorModels); }
import { mountQuizAdapter } from './quiz-adapter';
import type { QuizActions as RouteQuizActions, QuizGoalCopy } from './quiz-adapter';
import { selectedQuizSchool as quizSchool, selectedQuizInstitution as quizInstitution } from './quiz-models';
import type { QuizModels } from './quiz-models';
export { quizCopy } from './quiz-copy';
export function mountRouteQuiz(form: HTMLFormElement, getLanguage: () => Language, getGoalCopy: () => QuizGoalCopy, actions: RouteQuizActions) {
  return mountQuizAdapter(form, getLanguage, getGoalCopy, actions, globalThis as unknown as QuizModels, { goals, mountQuestionnaireContent, mountSchoolQuestions, mountQuizFrame });
}
export function selectedQuizSchool(value: unknown) { return quizSchool(globalThis as unknown as QuizModels, value); }
export function selectedQuizInstitution(value: unknown, type: unknown) { return quizInstitution(globalThis as unknown as QuizModels, value, type); }
import { EducationNotice } from './education';
import type { EducationAnswers } from './education';
export { educationCopy, educationState } from './education';
import * as studyContext from './study-context';
export { studyContext };
import type { Root } from 'react-dom/client';
import { createPortal, flushSync } from 'react-dom';
import { createStudyPortalLifetime } from './study-portal-lifetime';
import { z } from 'zod';
import { WorkPathPicker, workChoiceSchema } from './WorkPathPicker';
import { WorkSectorPicker, sectorChoiceSchema } from './WorkSectorPicker';
import { GoalPicker, goalCopySchema } from './GoalPicker';
import { LanguageAdvice, languageAdviceSchema } from './LanguageAdvice';
import type { PreparationAction } from './LanguageAdvice';
export { createQuestionnaire } from './questionnaire-controller';
export { mountQuestionnaireForm } from './questionnaire-form';
import { collectAnswers, formValues, validAnswers as validateRouteAnswers } from './answers';
import type { AnswerModels } from './answers';
export { createRouteStore, captureDraft, restoreForm, draftKey, resultKey } from './draft-store';
export { createSavedRouteRestore } from './saved-route-restore';
export { createPlannerRestore } from './planner-restore';
export { createRouteAccountSave } from './route-account-save';
import { prepareRouteSave as prepareSave } from './route-save-payload';
import type { RouteSaveContext, RouteSaveModels } from './route-save-payload';
export function prepareRouteSave(value: unknown, language: Language, context: RouteSaveContext) { return prepareSave(value, language, context, globalThis as unknown as RouteSaveModels); }
export { validateRouteAnswers };
export function readRouteAnswers(form: HTMLFormElement) { return collectAnswers(formValues(form), globalThis as unknown as AnswerModels); }
import { SchoolPicker } from './SchoolPicker';
import { AnswerChoices, AnswerTrail, answerTrailSchema, isBasicChoice, OptionalAnswerControl, optionalControlSchema } from './QuizControls';
import type { AnswerTrailProps, OptionalControlProps } from './QuizControls';
export { monthShortcut } from './QuizControls';
import type { SchoolPickerProps } from './SchoolPicker';
import { schoolPickerSchema, schoolPickerState } from './school-choice';
import { ImpactPreview } from './ImpactPreview';
import { createRouteImpact } from './impact-controller';
import type { LegacyRouteModels } from './impact-model';
export { questionSequence, guardedQuestion } from './questionnaire';
import { copy, considersEnglish, exploresEnglish, normalize, options as languageOptions, question as languageQuestion } from './languages';
import type { Answers, Language } from './languages';
import { profileOptions, profileQuestion, profileCopy, profileNotes, needsStudyChoice as pendingStudyChoice } from './optional-answers';
import type { ProfileAnswers } from './optional-answers';
import { ResultSummary, resultCopy } from './result-summary';
import type { ResultSummaryProps } from './result-summary';
import { resultIntroductionSchema } from './ResultIntroduction';
import { resultShellSchema } from './ResultShell';
import { ResultStudyOptions } from './ResultStudyOptions';
import { presentStudyOptions } from './result-study-options';
export { matchingProgrammes } from './result-study-options';
import { bindResultShell, resultShellFor } from './result-shell-binding';
import type { ResultSaveActions } from './result-shell-binding';
import { SidebarSaveControls, saveControlsSchema, sidebarSaveSchema } from './SaveControls';
import type { SaveFeedback } from './save-feedback';
export { createSaveFeedback } from './save-feedback';
export { createPlannerNavigation } from './planner-navigation';
import { ResetDialog, resetCopy } from './ResetDialog';
import { StudyDurationField, StudyArrivalField, StudyDurationNotice, studyTimingSchema, studyTimingState } from './StudyTiming';
import { StudySchoolField, StudySchoolSelection, studySchoolSchema } from './StudySchool';
import { StudyProgrammeField, StudyFeeDetails, StudyFeeHint } from './StudyFees';
import { createStudyFees, schoolFeeLabel as feeLabel } from './study-fees';
import type { StudyFeeState, StudyFeesModel } from './study-fees';
import { BudgetExtraControls, BudgetLivingControls } from './BudgetControls';
import { createBudgetControls } from './budget-controls';
import type { BudgetControlsState, BudgetControlsModel } from './budget-controls';
import { StudyMoneyField, studyMoneySchema, studyMoneyNames, moneyFieldInvalid } from './StudyMoneyFields';
import type { StudyMoneyName } from './StudyMoneyFields';
import { studyFeesCopy } from './study-fees-copy';
import { BudgetReport, LegacyBudgetReport } from './BudgetReport';
import { presentBudgetReport, legacyBudgetReportSchema } from './budget-report';
import type { BudgetReportData, LegacyBudgetReportData } from './budget-report';
import { StudyCalendar, StudyTimeline, studyCalendarSchema, studyTimelineSchema } from './StudyCalendar';
import type { StudyCalendarData } from './StudyCalendar';
import { QuizProgress, QuizHeading, quizFrameSchema } from './QuizFrame';
import { QuizFrameScaffold } from './QuizFrameScaffold';
import type { QuizFrameData } from './QuizFrame';
import { PlannerIntroduction, PlannerStartup, PlannerError, plannerShellSchema } from './PlannerShell';
import { PlannerStorageNotice } from './PlannerStorageNotice';
import type { PlannerShellData, PlannerNotice } from './PlannerShell';
import { QuestionnaireFields, questionnaireFieldsSchema, questionnaireFieldNames } from './QuestionnaireFields';
import type { QuestionnaireFieldSlot } from './QuestionnaireFields';
import { SchoolQuestions, schoolQuestionsSchema, schoolQuestionModes, schoolQuestionChoices } from './SchoolQuestions';
import type { SchoolQuestionMode, SchoolQuestionActions, SchoolQuestionSlot, SchoolQuestionsData } from './SchoolQuestions';
import { mountQuestionnaireContent as mountContent } from './questionnaire-content-binding';
import type { QuestionnaireContentActions } from './questionnaire-content-binding';
import { ResultCatalogue } from './ResultCatalogue';
import { resultCatalogueSchema, presentResultCatalogue } from './result-catalogue';
import { bindResultCatalogue, resultCatalogueFor, resultCatalogueRetired } from './result-catalogue-binding';
import type { ResultCatalogueBinding, ResultCatalogueActions } from './result-catalogue-binding';
export { resultCatalogueFor };
import { SchoolComparison } from './SchoolComparison';
import type { SchoolComparisonActions } from './school-comparison';
import {WorkReadiness} from '../work/WorkReadiness';
import {createReadinessOwner,readinessViewSchema} from '../work/readiness-owner';
import type {ReadinessContext,ReadinessOwner} from '../work/readiness-owner';
import type {ReadinessTarget} from '../work/readiness-model';
import type {WorkPlanConfig,PlanBudget} from '../work/plan-owner';
import type {workPlanCopy} from '../work/plan-copy';
import {WorkPlanStandaloneSummary} from '../work/WorkPlanStandaloneSummary';
import type {TripPlanConfig} from '../travel/trip-plan-owner';
import type {TripSummaryBudget} from '../travel/trip-plan-model';
import type {tripPlanCopy} from '../travel/trip-plan-copy';
import {TripPlanStandaloneSummary} from '../travel/TripPlanStandaloneSummary';
import { TuitionReceipt } from './TuitionReceipt';
import { tuitionReceiptSchema, receiptDatesSchema, receiptPhoto } from './tuition-receipt';
import type { TuitionReceiptData, TuitionReceiptView } from './tuition-receipt';
import type { JourneyHousingActions } from './journey-housing';
import type {HousingOwner,HousingLayoutConfig} from './journey-housing-owner';
import { WorkRegionPicker } from '../work/WorkRegionPicker';
import { GuideLinks } from '../guide/GuideLinks';
import type { PickerProps } from '../work/WorkRegionPicker';
export { workLabel } from './work-label';
export { normalizePreferences as normalizeWorkRegions, workCities } from '../work/regions';

export { copy, considersEnglish, exploresEnglish, normalize, profileCopy, profileNotes, resultCopy };
export const options = (name: string, lang: Language, base?: readonly (readonly [string, string])[]) => languageOptions(name, lang) ?? profileOptions(name, lang, base);
export const question = (name: string, lang: Language) => languageQuestion(name, lang) ?? profileQuestion(name, lang);
export const needsStudyChoice = (answers: Answers & ProfileAnswers, preparation: boolean) => !considersEnglish(answers) && pendingStudyChoice(answers, preparation);
export function studyChoicePlan(lang: Language) {
  const c = profileCopy[lang];
  return [c.chooseTitle, c.chooseText, [c.notes.education], [[c.map, 'map.html'], [c.documents, 'move.html#study'], [c.costs, 'move.html#study']]];
}
const roots = new WeakMap<Element, Root>();
const rootCleanup = new WeakMap<Element, () => void>();
import { createElement } from 'react';
import { renderAccountLimitNotice } from '../account/AccountLimitNotice';
import type { AccountLimitCopy } from '../account/sync-copy';
export function mountAccountLimitNotice(host: HTMLElement, copy: AccountLimitCopy, close: () => void) {
  let retired = false, revision = 0;
  const update = (value: AccountLimitCopy) => {
    if (retired || !host.isConnected) return;
    const current = ++revision;
    render(host, renderAccountLimitNotice({ createElement }, value, () => {
      if (!retired && current === revision && host.isConnected) close();
    }, current));
  };
  update(copy);
  return { update, retire() { if (!retired) { retired = true; unmount(host); } } };
}
export function mountQuestionnaireContent(form: HTMLFormElement, value: unknown, actions: QuestionnaireContentActions) {
  return mountContent(form, value, actions, { render, cleanup: (host, retire) => { rootCleanup.set(host, retire); } });
}
function render(host: Element, content: React.ReactNode) {
  let root = roots.get(host);
  if (!root) { root = createRoot(host); roots.set(host, root); }
  // Legacy callers expect a fully updated field before validation/focus.
  flushSync(() => root.render(content));
}
export function unmount(host: Element | null) {
  if (!host) return;
  retireWorkExplorerHost(host);
  rootCleanup.get(host)?.(); rootCleanup.delete(host);
  roots.get(host)?.unmount(); roots.delete(host);
}
interface QuestionnaireFieldsBinding { update: (value: unknown) => boolean }
const questionnaireFieldBindings = new WeakMap<HTMLFormElement, QuestionnaireFieldsBinding>(), retiredFieldForms = new WeakSet<HTMLFormElement>();
export function mountQuestionnaireFields(form: HTMLFormElement, value: unknown): QuestionnaireFieldsBinding | null {
  if (retiredFieldForms.has(form)) return null;
  const existing = questionnaireFieldBindings.get(form); if (existing) return existing;
  let data = questionnaireFieldsSchema.parse(value), retired = false;
  const slots: QuestionnaireFieldSlot[] = questionnaireFieldNames.map(name => {
    const hosts = form.querySelectorAll<HTMLLabelElement>(`label[data-questionnaire-field="${name}"]`);
    if (hosts.length !== 1 || hosts[0]!.closest('form') !== form || hosts[0]!.childNodes.length) throw new Error(`Missing or occupied questionnaire field slot: ${name}`);
    return { name, host: hosts[0]! };
  });
  const host = form.ownerDocument.createElement('span'); host.hidden = true; host.dataset.questionnaireFieldsRoot = '';
  form.append(host);
  function paint() {
    const previous = slots.map(slot => {
      const field = slot.host.querySelector<HTMLInputElement | HTMLSelectElement>('input,select');
      return field ? { field, value: field.value, disabled: field.disabled, required: field.required } : null;
    });
    render(host, <QuestionnaireFields slots={slots} data={data} />);
    for (const state of previous) {
      if (!state) continue;
      // Reconcile native option selection after React translates/replaces options.
      // The existing coordinator still owns profile flags and all typed values.
      if (state.field.tagName === 'SELECT') {
        const select = state.field as HTMLSelectElement;
        if ([...select.options].some(option => option.value === state.value)) select.value = state.value;
        else select.selectedIndex = 0;
      }
      state.field.disabled = state.disabled; state.field.required = state.required;
    }
  }
  const binding: QuestionnaireFieldsBinding = { update(value) { if (retired) return false; data = questionnaireFieldsSchema.parse(value); paint(); return true; } };
  rootCleanup.set(host, () => { retired = true; retiredFieldForms.add(form); questionnaireFieldBindings.delete(form); });
  questionnaireFieldBindings.set(form, binding); paint(); return binding;
}
interface SchoolQuestionsBinding {
  refresh: (mode: SchoolQuestionMode, value: unknown) => ReturnType<typeof schoolPickerState> | null;
  show: (mode: SchoolQuestionMode, value: unknown) => ReturnType<typeof schoolPickerState> | null;
}
const schoolQuestionBindings = new WeakMap<HTMLFormElement, SchoolQuestionsBinding>(), retiredSchoolQuestionForms = new WeakSet<HTMLFormElement>();
export function mountSchoolQuestions(form: HTMLFormElement, value: unknown, callbacks: Record<SchoolQuestionMode, SchoolQuestionActions> & { editable: () => boolean }): SchoolQuestionsBinding | null {
  if (retiredSchoolQuestionForms.has(form)) return null;
  const existing = schoolQuestionBindings.get(form); if (existing) return existing;
  let data: SchoolQuestionsData = schoolQuestionsSchema.parse(value), retired = false;
  const slots: SchoolQuestionSlot[] = schoolQuestionModes.map(mode => {
    const steps = form.querySelectorAll<HTMLElement>(`[data-school-question="${mode}"]`), step = steps[0];
    const fields = step?.querySelector<HTMLElement>('[data-school-question-fields]'), picker = step?.querySelector<HTMLElement>('[data-school-picker-root]');
    if (steps.length !== 1 || !step || !fields || !picker || fields.childNodes.length || picker.childNodes.length || step.closest('form') !== form) throw new Error(`Missing or occupied school question slot: ${mode}`);
    return { mode, step, fields, picker };
  });
  for (const name of ['educationBasis', 'educationWorkTarget']) if (form.elements.namedItem(name)) throw new Error(`Duplicate questionnaire metadata: ${name}`);
  const shown: Record<SchoolQuestionMode, boolean> = { language: false, institution: false };
  const slot = (mode: SchoolQuestionMode) => slots.find(item => item.mode === mode)!;
  const native = (mode: SchoolQuestionMode) => ({ value: slot(mode).fields.querySelector<HTMLSelectElement>('select'), filter: slot(mode).fields.querySelector<HTMLInputElement>('input') });
  const host = form.ownerDocument.createElement('span'); host.hidden = true; host.dataset.schoolQuestionsRoot = ''; form.append(host);
  const live = (mode: SchoolQuestionMode) => {
    const field = native(mode).value;
    return !retired && shown[mode] && form.isConnected && !form.hidden && !form.hasAttribute('inert') && !slot(mode).step.closest('[hidden],[inert]') && !data[mode].disabled && !!field && !field.matches(':disabled') && callbacks.editable();
  };
  const actions = Object.fromEntries(schoolQuestionModes.map(mode => [mode, {
    onFilter(value: string) { if (live(mode) && (value === '' || data[mode].cities.some(city => city.value === value))) callbacks[mode].onFilter(value); },
    onChoose(value: string) {
      if (!live(mode)) return;
      const allowed = mode === 'language' && value === 'later' ? !data[mode].required : schoolPickerState(data[mode]).visible.some(choice => choice.value === value);
      if (allowed) callbacks[mode].onChoose(value);
    },
    onChangeType() { if (mode === 'institution' && live(mode)) callbacks[mode].onChangeType(); },
  }])) as Record<SchoolQuestionMode, SchoolQuestionActions>;
  function paint() {
    const previous = schoolQuestionModes.map(mode => { const fields = native(mode); return { mode, value: fields.value?.value ?? '', filter: fields.filter?.value ?? '', disabled: fields.value?.disabled, required: fields.value?.required, filterDisabled: fields.filter?.disabled }; });
    const metadata = ['educationBasis', 'educationWorkTarget'].map(name => ({ name, field: form.querySelector<HTMLInputElement>(`input[name="${name}"]`) }));
    const values = metadata.map(item => item.field?.value ?? '');
    render(host, <SchoolQuestions slots={slots} data={data} shown={shown} actions={actions} />);
    metadata.forEach((item, index) => { form.querySelector<HTMLInputElement>(`input[name="${item.name}"]`)!.value = values[index]!; });
    for (const state of previous) {
      const fields = native(state.mode);
      fields.value!.value = [...fields.value!.options].some(option => option.value === state.value) ? state.value : '';
      fields.filter!.value = state.filter;
      if (state.disabled !== undefined) fields.value!.disabled = state.disabled;
      if (state.required !== undefined) fields.value!.required = state.required;
      if (state.filterDisabled !== undefined) fields.filter!.disabled = state.filterDisabled;
    }
  }
  function update(mode: SchoolQuestionMode, value: unknown, present: boolean) {
    if (retired) return null;
    if (!schoolQuestionModes.some(item => item === mode)) throw new Error('Unknown school question mode');
    const next = schoolQuestionsSchema.parse({ ...data, [mode]: value }), fields = native(mode), chosen = fields.value?.value ?? '';
    next[mode].value = (mode === 'language' && chosen === 'later' || schoolQuestionChoices(mode, next[mode]).some(choice => choice.value === chosen)) ? chosen : '';
    next[mode].filter = schoolPickerState({ ...next[mode], filter: fields.filter?.value ?? '' }).filter;
    data = next; shown[mode] ||= present; paint();
    native(mode).filter!.value = data[mode].filter;
    slot(mode).step.classList.toggle('route-language-required', schoolPickerState(data[mode]).invalid);
    return schoolPickerState(data[mode]);
  }
  const binding: SchoolQuestionsBinding = { refresh: (mode, value) => update(mode, value, false), show: (mode, value) => update(mode, value, true) };
  rootCleanup.set(host, () => { retired = true; retiredSchoolQuestionForms.add(form); schoolQuestionBindings.delete(form); });
  for (const mode of schoolQuestionModes) { data[mode].value = ''; data[mode].filter = ''; }
  schoolQuestionBindings.set(form, binding); paint(); return binding;
}
interface JourneyHousingBinding { update: (value: unknown) => boolean; active: () => boolean }
const journeyHousingRoots = new WeakMap<HTMLElement, JourneyHousingBinding>(), retiredHousing = new WeakSet<HTMLElement>();
function registerHousing(binding:HousingOwner){
 const {host,report}=binding.snapshot().targets;if(!host||!report)throw Error('Housing targets are not mounted');
 const retire=()=>{retiredHousing.add(host);retiredHousing.add(report);journeyHousingRoots.delete(host);binding.retire();};
 rootCleanup.set(host,retire);rootCleanup.set(report,retire);journeyHousingRoots.set(host,binding);return binding;
}
export const journeyHousingFor=(container:HTMLElement)=>resultShellFor(container)?.housing()??null;
import type {JourneyIntegrationConfig} from './journey-integration-controller';
export const journeyIntegrationFor=(container:HTMLElement)=>resultShellFor(container)?.journeyIntegration()??null;
import type {OverviewConfig} from './overview-controller';
import {Affordability} from './Affordability';
import {createAffordability} from './affordability-controller';
import type {AffordabilityConfig,AffordabilityController} from './affordability-controller';
export const overviewFor=(container:HTMLElement)=>resultShellFor(container)?.overview()??null;
export function mountOverview(container:HTMLElement,config:OverviewConfig){const cohort=resultShellFor(container)??bindResultShell(container,null,resultRootPorts);return cohort.attachOverview(config);}
export function mountAffordability(config:AffordabilityConfig,owner?:HTMLElement):AffordabilityController|null{
 if(owner){const overview=resultShellFor(owner)?.overview();if(!overview)throw Error('Affordability needs the existing overview');return overview.attachAffordability(config);}
 // Public standalone callers borrow this same renderer. Production overviews
 // take the branch above and never allocate an extra root.
 const holder=document.createElement('span');let binding!:AffordabilityController,retired=false;
 const paint=()=>{if(!retired)render(holder,<Affordability frame={binding.snapshot()}/>);};
 binding=createAffordability(holder,config,{active:()=>!retired,paint});paint();const section=binding.snapshot().elements.section;
 if(!section)throw Error('Standalone affordability section is not mounted');
 rootCleanup.set(section,()=>{retired=true;binding.retire();unmount(holder);});return binding;
}
export function mountJourneyIntegration(container:HTMLElement,config:JourneyIntegrationConfig){const cohort=resultShellFor(container);if(!cohort)throw Error('Journey integration needs the existing result shell');return cohort.attachJourneyIntegration(config);}
export function mountJourneyHousingLayout(container:HTMLElement,config:HousingLayoutConfig,actions:JourneyHousingActions){
 const cohort=resultShellFor(container);if(!cohort)throw Error('Housing needs the existing result shell');const binding=cohort.attachHousing(config,actions);return binding?registerHousing(binding):null;
}
export function mountJourneyHousing(host: HTMLElement, report: HTMLElement, actions: JourneyHousingActions): JourneyHousingBinding {
  if (retiredHousing.has(host) || retiredHousing.has(report)) return { update: () => false, active: () => false };
  const existing = journeyHousingRoots.get(host); if (existing) return existing;
  let parent=host.parentElement;while(parent&&!parent.contains(report))parent=parent.parentElement;if(!parent)throw Error('Housing targets need a common owner');
  let owner:HTMLElement|null=parent;while(owner&&!resultShellFor(owner))owner=owner.parentElement;
  const cohort=owner?resultShellFor(owner)!:bindResultShell(parent,null,resultRootPorts);
  for (const element of [host, report]) { element.dataset.summaryRoot = ''; element.dataset.journeyHousingRoot = ''; }
  host.dataset.housingCurrencyRoot = '';
  const binding=cohort.attachHousing(null,actions,{host,report});if(!binding)return {update:()=>false,active:()=>false};return registerHousing(binding);
}
interface TuitionReceiptBinding {
  update: (value: unknown) => boolean; fold: (label: string) => boolean; dates: (value: unknown) => boolean;
}
const tuitionReceipts = new WeakMap<HTMLElement, TuitionReceiptBinding>(), retiredReceipts = new WeakSet<HTMLElement>();
export const tuitionReceiptFor = (host: Element | null) => host ? tuitionReceipts.get(host as HTMLElement) ?? null : null;
export function mountTuitionReceipt(host: HTMLElement, value: unknown): TuitionReceiptBinding | null {
  if (retiredReceipts.has(host)) return null;
  const existing = tuitionReceipts.get(host); if (existing) { existing.update(value); return existing; }
  let data: TuitionReceiptData = tuitionReceiptSchema.parse(value), retired = false;
  const view: TuitionReceiptView = { mode: 'plain', foldLabel: '', photo: null };
  const art = (shown: boolean) => { if (!retired) host.classList.toggle('dates-has-art', shown); };
  const identity = () => data.school ? `${data.school.name}::${data.school.city}` : '';
  function paint() { render(host, <TuitionReceipt key={`${identity()}::${view.photo?.src ?? ''}`} data={data} view={view} onArt={art} />); }
  const binding: TuitionReceiptBinding = {
    update(value) { if (retired) return false; const previous = identity(); data = tuitionReceiptSchema.parse(value); if (previous !== identity()) view.photo = null; paint(); return true; },
    fold(label) { if (retired) return false; if (view.mode !== 'dates') { view.mode = 'folded'; view.foldLabel = label; paint(); } return true; },
    dates(value) { if (retired) return false; const requested = receiptDatesSchema.parse(value); view.mode = 'dates'; view.photo = receiptPhoto(requested, data); paint(); return true; },
  };
  host.dataset.summaryRoot = ''; host.dataset.tuitionReceiptRoot = ''; host.classList.add('tuition-receipt');
  rootCleanup.set(host, () => { retired = true; retiredReceipts.add(host); tuitionReceipts.delete(host); });
  tuitionReceipts.set(host, binding); paint(); return binding;
}
interface SchoolComparisonBinding { update: (value: unknown) => boolean; active: () => boolean }
const workReadiness=new WeakMap<HTMLElement,ReadinessOwner>(),retiredReadiness=new WeakSet<HTMLElement>();
export function mountWorkReadiness(host:HTMLElement,value:unknown,onOpen:(target:ReadinessTarget)=>void,context:ReadinessContext={}){
  const data=readinessViewSchema.parse(value);
  if(retiredReadiness.has(host)||workReadiness.has(host)||host.childNodes.length)throw Error('Readiness target is occupied or retired');
  if(context.result&&(context.result===host||context.result.ownerDocument!==host.ownerDocument||!context.result.isConnected||host.isConnected&&!context.result.contains(host)))throw Error('Readiness target belongs to another result');
  const actions={onOpen,busy:context.busy??(()=>false),onRetire:()=>{retiredReadiness.add(host);workReadiness.delete(host);}};
  let owner:ReadinessOwner;
  if(context.result){const cohort=resultShellFor(context.result)??bindResultShell(context.result,null,resultRootPorts);owner=cohort.attachReadiness(host,data,actions);}
  else{
    owner=createReadinessOwner('work-readiness',host,data,actions,{active:()=>true,contains:()=>true,busy:()=>false,paint:()=>{const frame=owner.snapshot();render(host,<WorkReadiness host={host} data={frame.data} disabled={frame.disabled} onOpen={frame.onOpen}/>);}});
    rootCleanup.set(host,owner.retire);
  }
  workReadiness.set(host,owner);host.classList.add('work-readiness');host.dataset.summaryRoot='';host.dataset.workReadinessRoot='';
  owner.update();return{active:owner.active,update:owner.update};
}
export function updateWorkReadiness(host:HTMLElement){return workReadiness.get(host)?.update()??false;}
export function mountWorkPlan(container:HTMLElement,config:WorkPlanConfig){if(!container.isConnected)throw Error('Work plan needs a connected result');const owner=resultShellFor(container)??bindResultShell(container,null,resultRootPorts);return owner.attachWorkPlan(config);}
export function mountWorkPlanSummary(host:HTMLElement,data:PlanBudget,language:Language,copy:typeof workPlanCopy[Language]){
  host.dataset.summaryRoot='';render(host,<WorkPlanStandaloneSummary host={host} data={data} language={language} copy={copy}/>);
}
export function mountTripPlan(container:HTMLElement,config:TripPlanConfig){
  if(!container.isConnected||config.answers.goal!=='travel'||!['ru','en','jp'].includes(config.language))throw Error('Trip plan needs a connected result and language');
  const owner=resultShellFor(container)??bindResultShell(container,null,resultRootPorts);return owner.attachTripPlan(config);
}
export function mountTripPlanSummary(host:HTMLElement,data:TripSummaryBudget,language:Language,copy:typeof tripPlanCopy[Language]){
  host.classList.add('trip-estimate');host.dataset.summaryRoot='';render(host,<TripPlanStandaloneSummary host={host} data={data} language={language} copy={copy}/>);
}
const schoolComparisons = new WeakMap<HTMLElement, SchoolComparisonBinding>(), retiredComparisons = new WeakSet<HTMLElement>();
import {bindSchoolComparison} from './school-comparison-panel';
import type {ComparisonOwner} from './school-comparison-owner';
const comparisonOwners=new WeakMap<HTMLElement,ComparisonOwner>();
export function createSchoolComparisonHost(container:HTMLElement){
  const cohort=resultShellFor(container)??bindResultShell(container,null,resultRootPorts),owner=cohort.attachComparisonHost(),host=owner.snapshot().section;
  if(!host)throw Error('Comparison section is not mounted');comparisonOwners.set(host,owner);return host;
}
export function mountSchoolComparison(host: HTMLElement, actions: SchoolComparisonActions): SchoolComparisonBinding {
  if (retiredComparisons.has(host)) return { update: () => false, active: () => false };
  const existing = schoolComparisons.get(host); if (existing) return existing;
  const owner=comparisonOwners.get(host),panel=bindSchoolComparison(host,actions,{active:()=>owner?owner.active():true,paint:view=>{if(owner)owner.update(view);else render(host,<SchoolComparison {...view}/>);}});
  if(!owner){host.dataset.summaryRoot='';host.dataset.schoolComparisonRoot='';}
  const retire=()=>{panel.retire();retiredComparisons.add(host);schoolComparisons.delete(host);comparisonOwners.delete(host);};
  owner?.register(retire);rootCleanup.set(host,()=>{retire();owner?.retire();});
  const binding:SchoolComparisonBinding={active:panel.active,update:panel.update};
  schoolComparisons.set(host, binding); return binding;
}
export function mountResultCatalogue(host: HTMLElement, value: unknown, actions: ResultCatalogueActions): ResultCatalogueBinding | null {
  if (resultCatalogueRetired(host)) return null;
  const existing = resultCatalogueFor(host); if (existing) return existing;
  const data = presentResultCatalogue(resultCatalogueSchema.parse(value));
  const controller = bindResultCatalogue(host, data, actions, { paint: () => render(host, <ResultCatalogue {...controller.snapshot()} />), live: () => true, busy: () => false });
  host.dataset.summaryRoot = ''; host.dataset.resultCatalogRoot = '';
  rootCleanup.set(host, controller.retire);
  render(host, <ResultCatalogue {...controller.snapshot()} />); return controller.binding;
}
interface PlannerShellBinding {
  localize: (value: unknown) => boolean; loading: (pending: boolean) => void; ready: () => void; localFocused: () => boolean;
  error: (text: string) => void; notice: (kind: 'validation' | 'login' | 'failed' | 'timeout') => void;
  clearError: () => void; storageWarning: () => void; destroy: () => void;
}
const plannerShells = new WeakMap<HTMLFormElement, PlannerShellBinding>(), retiredPlannerShells = new WeakSet<HTMLFormElement>();
export function mountPlannerShell(form: HTMLFormElement, result: HTMLElement, value: unknown, callbacks: { onContinue: () => void; onReady: () => void; onRetire?: () => void }): PlannerShellBinding | null {
  if (retiredPlannerShells.has(form)) return null;
  const existing = plannerShells.get(form); if (existing) return existing;
  const doc = form.ownerDocument, app = form.closest<HTMLElement>('.route-app'), intro = doc.querySelector<HTMLElement>('.route-intro'), startup = app?.querySelector<HTMLElement>('#routeStartup'), error = form.querySelector<HTMLElement>('#routeFormError'), progress = app?.querySelector<HTMLElement>('.route-progress-wrap');
  if (!app || !intro || !startup || !error || !progress || result.ownerDocument !== doc) throw new Error('Planner shell hosts are missing');
  const view = { app, intro, startup, error, progress };
  let data: PlannerShellData = plannerShellSchema.parse(value), phase: 'loading' | 'saved' | 'ready' = 'loading', notice: PlannerNotice | null = null, warning: HTMLElement | null = null, retired = false, disposed = false;
  let warningOwner: HTMLElement | null = null;
  const hosts = [intro, startup, error];
  const retire = () => { if (retired) return; retired = true; retiredPlannerShells.add(form); plannerShells.delete(form); callbacks.onRetire?.(); };
  const register = (host: HTMLElement) => { host.dataset.plannerShellRoot = ''; rootCleanup.set(host, retire); };
  hosts.forEach(register);
  const paintError = () => { render(view.error, <PlannerError data={data} notice={notice} />); view.error.hidden = notice === null; };
  const paintStartup = () => render(view.startup, <PlannerStartup language={data.language} pending={phase === 'saved'} onContinue={() => { if (!retired && phase === 'saved' && form.isConnected) callbacks.onContinue(); }} />);
  const warningRef = (node: HTMLParagraphElement | null) => { if (node && node !== warning) { warning = node; view.app.prepend(node); } };
  const releaseWarning = () => {
    if (!warningOwner) return;
    const host = warningOwner; warningOwner = null;
    if (warning && warning.parentElement !== view.app) view.app.prepend(warning);
    unmount(host);
  };
  const paintWarning = () => { if (warningOwner) render(warningOwner, <PlannerStorageNotice app={view.app} language={data.language} target={warningRef} />); };
  function paint() { render(view.intro, <PlannerIntroduction data={data} />); paintStartup(); paintError(); paintWarning(); }
  const binding: PlannerShellBinding = {
    localize(value) { if (retired) return false; const next = plannerShellSchema.parse(value); if (next.language !== data.language && notice?.kind === 'text') notice = null; data = next; paint(); return true; },
    loading(pending) { if (retired) return; if (phase !== 'ready') phase = pending ? 'saved' : 'loading'; paintStartup(); },
    ready() {
      if (retired || phase === 'ready') return; phase = 'ready'; paintStartup(); view.app.setAttribute('aria-busy', 'false'); view.startup.hidden = true; form.removeAttribute('inert');
      if (result.hidden) { form.hidden = false; view.progress.hidden = false; callbacks.onReady(); }
    },
    localFocused: () => !retired && doc.activeElement === view.startup.querySelector('[data-route-start-local]'),
    error(text) { if (retired) return; notice = { kind: 'text', text }; paintError(); },
    notice(kind) { if (retired) return; notice = { kind }; paintError(); },
    clearError() { if (retired) return; notice = null; paintError(); },
    storageWarning() {
      if (retired) return;
      if (!warningOwner) {
        // Detached neutral lifetime host only. JSX owns the complete paragraph.
        warningOwner = doc.createElement('span'); paintWarning();
        const target = warning;
        if (!target) { releaseWarning(); throw Error('Storage notice did not commit'); }
        hosts.push(target); rootCleanup.set(target, () => { retire(); releaseWarning(); });
      } else paintWarning();
    },
    destroy() { if (disposed) return; disposed = true; retire(); for (const host of hosts) unmount(host); warning?.remove(); },
  };
  plannerShells.set(form, binding); paint(); return binding;
}
interface QuizFrameBinding { update: (header: HTMLElement, value: unknown) => boolean; hideResume: () => void; destroy: () => void }
const quizFrames = new WeakMap<HTMLFormElement, QuizFrameBinding>(), retiredQuizForms = new WeakSet<HTMLFormElement>();
export function mountQuizFrame(form: HTMLFormElement, callbacks: { onNext: () => void; onBack: () => void }): QuizFrameBinding | null {
  if (retiredQuizForms.has(form)) return null;
  const existing = quizFrames.get(form); if (existing) return existing;
  const progress = form.closest('.route-app')?.querySelector<HTMLElement>('.route-progress-wrap'), footer = form.querySelector<HTMLElement>('.route-form-actions');
  if (!progress || !footer) throw new Error('Questionnaire frame hosts are missing');
  const headers = [...form.querySelectorAll<HTMLElement>('.route-step-heading')], doc = form.ownerDocument;
  // Replace the former two visible root-host builders with one detached neutral
  // owner. Portals render both complete wrappers without adding document nodes.
  const owner = doc.createElement('span'), parent = form.parentElement!;
  const targets: { controls: HTMLSpanElement | null; note: HTMLParagraphElement | null } = { controls: null, note: null };
  const controlsRef = (node: HTMLSpanElement | null) => { targets.controls = node; };
  const noteRef = (node: HTMLParagraphElement | null) => { if (node && node !== targets.note) form.after(node); targets.note = node; };
  let retired = false, disposed = false, ownerReleased = false, current: QuizFrameData | null = null, visibleHeader: HTMLElement | null = null;
  const paint = () => render(owner, <QuizFrameScaffold footer={footer} parent={parent} data={current} controls={controlsRef} note={noteRef}
    onNext={() => { if (active()) callbacks.onNext(); }} onBack={() => { if (active() && current && current.position > 1) callbacks.onBack(); }} />);
  footer.replaceChildren(); paint();
  const controls = targets.controls, note = targets.note;
  if (!controls || !note) { unmount(owner); throw Error('Questionnaire frame did not commit'); }
  const hosts = [progress, controls, note, ...headers];
  const retire = () => { retired = true; retiredQuizForms.add(form); quizFrames.delete(form); };
  const release = () => {
    if (ownerReleased) return; ownerReleased = true;
    // The retained work-question layout adopts the whole JSX paragraph.
    // Return only our targets before React removes them from their portal parent.
    if (note.parentElement !== parent) parent.append(note);
    if (controls.parentElement !== footer) footer.append(controls);
    unmount(owner);
  };
  for (const host of hosts) {
    host.dataset.quizFrameRoot = '';
    rootCleanup.set(host, host === controls || host === note ? () => { retire(); release(); } : retire);
    if (host !== controls && host !== note) render(host, null);
  }
  function active() { return !retired && !!current && !current.disabled && form.isConnected && !!controls?.isConnected && !form.hidden && !form.hasAttribute('inert'); }
  const binding: QuizFrameBinding = {
    update(header, value) {
      if (retired) return false;
      if (!headers.includes(header)) throw new Error('Unknown questionnaire heading host');
      const data = quizFrameSchema.parse(value); current = data;
      if (visibleHeader && visibleHeader !== header) render(visibleHeader, null); visibleHeader = header;
      render(header, <QuizHeading data={data} />); render(progress, <QuizProgress data={data} />);
      paint();
      // Preserve the native visibility property, including hidden="until-found"
      // which React's boolean hidden prop cannot represent without coercion.
      note.hidden = form.hidden; return true;
    },
    hideResume() { note.hidden = true; },
    destroy() { if (disposed) return; disposed = true; retire(); for (const host of hosts) unmount(host); release(); },
  };
  quizFrames.set(form, binding); return binding;
}
interface CalendarBinding { update: (data: StudyCalendarData, onDuration: (months: number) => void) => boolean }
const calendars = new WeakMap<HTMLElement, CalendarBinding>(), retiredCalendars = new WeakSet<HTMLElement>(), retiredTimelines = new WeakSet<HTMLElement>();
export function renderStudyCalendar(host: HTMLElement, value: unknown, language: string, copy: unknown, source: string, onDuration: (months: number) => void) {
  if (retiredCalendars.has(host)) return false;
  const data = studyCalendarSchema.parse({ model: value, language: language === 'en' || language === 'jp' ? language : 'ru', copy, source });
  let binding = calendars.get(host);
  if (!binding) {
    let retired = false, current = data, choose = onDuration;
    const act = (months: number) => {
      if (!retired && !host.hidden && current.model?.gap && current.model.shorter === months && !host.closest('fieldset')?.disabled) choose(months);
    };
    binding = { update(value, callback) {
      if (retired) return false;
      current = value; choose = callback; host.hidden = !value.model;
      render(host, <StudyCalendar data={value} onDuration={act} />); return true;
    } };
    host.dataset.summaryRoot = ''; host.dataset.studyCalendarRoot = '';
    rootCleanup.set(host, () => { retired = true; retiredCalendars.add(host); calendars.delete(host); });
    calendars.set(host, binding);
  }
  return binding.update(data, onDuration);
}
export function renderStudyTimeline(host: HTMLElement, value: unknown) {
  if (retiredTimelines.has(host)) return false;
  const data = studyTimelineSchema.parse(value); host.dataset.summaryRoot = ''; host.dataset.studyTimelineRoot = '';
  rootCleanup.set(host, () => { retiredTimelines.add(host); }); render(host, <StudyTimeline data={data} />); return true;
}
type BudgetReportView = { kind: 'message'; text: string } | { kind: 'unified'; data: BudgetReportData } | { kind: 'legacy'; data: LegacyBudgetReportData };
interface BudgetReportBinding { fold: (label: string) => boolean; update: (view: BudgetReportView) => boolean }
const budgetReports = new WeakMap<HTMLElement, BudgetReportBinding>(), retiredBudgetReports = new WeakSet<HTMLElement>();
export const budgetReportFor = (host: HTMLElement) => budgetReports.get(host) ?? null;
function reportBinding(host: HTMLElement) {
  const existing = budgetReports.get(host); if (existing) return existing;
  let retired = false, breakdown: string | null = null, view: BudgetReportView = { kind: 'message', text: '' };
  host.dataset.summaryRoot = ''; host.dataset.budgetReportRoot = '';
  const paint = () => render(host, view.kind === 'message' ? <p role="status">{view.text}</p> : view.kind === 'unified' ? <BudgetReport data={view.data} breakdown={breakdown} /> : <LegacyBudgetReport data={view.data} breakdown={breakdown} />);
  const binding: BudgetReportBinding = {
    fold(label) { if (retired) return false; if (breakdown !== label) { breakdown = label; paint(); } return true; },
    update(value) { if (retired) return false; view = value; paint(); return true; },
  };
  rootCleanup.set(host, () => { retired = true; retiredBudgetReports.add(host); budgetReports.delete(host); });
  budgetReports.set(host, binding); return binding;
}
export function budgetReportMessage(host: HTMLElement, text: string) {
  return !retiredBudgetReports.has(host) && reportBinding(host).update({ kind: 'message', text: z.string().parse(text) });
}
export function renderBudgetReport(host: HTMLElement, value: unknown, language: string, copy: unknown, context = '') {
  if (retiredBudgetReports.has(host)) return false;
  const data = presentBudgetReport(value, language, copy, context); return reportBinding(host).update({ kind: 'unified', data });
}
export function renderLegacyBudgetReport(host: HTMLElement, value: unknown) {
  if (retiredBudgetReports.has(host)) return false;
  const data = legacyBudgetReportSchema.parse(value); return reportBinding(host).update({ kind: 'legacy', data });
}
interface StudyMoneyBinding {
  refresh: () => boolean;
  hint: (name: StudyMoneyName, text: string) => boolean;
  readOnly: (name: StudyMoneyName, active: boolean) => boolean;
}
const moneyBindings = new WeakMap<HTMLFormElement, StudyMoneyBinding>();
export const studyMoneyFieldsFor = (form: HTMLFormElement) => moneyBindings.get(form) ?? null;
export function mountStudyMoneyFields(form: HTMLFormElement, value: unknown): StudyMoneyBinding {
  const data = studyMoneySchema.parse(value), doc = form.ownerDocument;
  const slots = studyMoneyNames.map(name => ({ name, slot: form.querySelector(`[data-study-money-slot="${name}"]`) }));
  if (slots.some(item => !item.slot)) throw new Error('Study money slots are missing');
  const fields = slots.map(({ name, slot }) => ({ name, slot: slot!, parent: slot!.parentElement!, host: null as HTMLLabelElement | null, readOnly: false, view: null as React.ReactNode }));
  let retired = false;
  const layout = fields.map(field => createPortal(<label htmlFor={`study-${field.name}`} data-summary-root="" data-study-money-root="" ref={node => { if (node) field.host = node; }} />, field.parent, field.name));
  const paint = (field?: typeof fields[number]) => {
    for (const item of field ? [field] : fields) item.view = retired ? null : createPortal(<StudyMoneyField name={item.name} data={data} readOnly={item.readOnly} />, item.host!, item.name);
    render(lifetime.owner, <>{layout}{fields.map(item => item.view)}</>);
  };
  const lifetime = createStudyPortalLifetime(doc, { render, unmount, cleanup: (host, retire) => rootCleanup.set(host, retire) }, paint, () => { retired = true; if (moneyBindings.get(form) === binding) moneyBindings.delete(form); });
  const binding: StudyMoneyBinding = {
    refresh() {
      if (retired) return false;
      for (const field of fields) {
        const input = field.host!.querySelector('input');
        if (input && input.getAttribute('aria-invalid') !== String(moneyFieldInvalid(input))) paint(field);
      }
      return true;
    },
    hint(name, text) {
      if (retired) return false;
      const field = fields.find(field => field.name === name)!;
      if (data.fields[name].help !== text) { data.fields[name].help = text; paint(field); } return true;
    },
    readOnly(name, active) {
      if (retired) return false;
      const field = fields.find(field => field.name === name)!;
      if (field.readOnly !== active) { field.readOnly = active; paint(field); } return true;
    },
  };
  render(lifetime.owner, <>{layout}{null}</>); paint(); for (const field of fields) field.slot.replaceWith(field.host!);
  lifetime.bind(fields.map(field => field.host!));
  moneyBindings.set(form, binding); return binding;
}
export function mountBudgetControls(form: HTMLFormElement, state: BudgetControlsState, copy: unknown, source: string) {
  const doc = form.ownerDocument;
  const living = form.querySelector<HTMLInputElement>('[name="living"]'), expenses = form.querySelectorAll('fieldset')[1];
  if (!living || !expenses) throw new Error('Study living-cost controls are missing');
  const detailsParent = living.closest('label')!.parentElement!;
  let extra!: HTMLDivElement, details!: HTMLDetailsElement, retired = false, current: Parameters<typeof BudgetExtraControls>[0]['data'] | null = null;
  const layout = <>{createPortal(<div className="study-fields route-budget-controls" data-summary-root="" data-budget-controls-root="" ref={node => { if (node) extra = node; }} />, expenses, 'extra')}
    {createPortal(<details className="route-budget-living" data-summary-root="" data-budget-controls-root="" ref={node => { if (node) details = node; }} />, detailsParent, 'living')}</>;
  const paint = () => render(lifetime.owner, <>{layout}{!retired && current && <>{createPortal(<BudgetExtraControls data={current} />, extra, 'extra-content')}{createPortal(<BudgetLivingControls data={current} />, details, 'living-content')}</>}</>);
  const lifetime = createStudyPortalLifetime(doc, { render, unmount, cleanup: (host, retire) => rootCleanup.set(host, retire) }, paint, () => { retired = true; controller.destroy(); });
  render(lifetime.owner, <>{layout}{null}</>);
  const model = (globalThis as unknown as { JSGRouteBudget: BudgetControlsModel }).JSGRouteBudget;
  const controller = createBudgetControls(state, copy, source, model, {
    paint(data) { current = data; paint(); },
    readPart: key => form.querySelector<HTMLInputElement>(`[name="budget-${key}"]`)!.value,
    aggregate(active, amount) {
      if (active) living.value = amount === null ? '' : String(amount);
      const money = studyMoneyFieldsFor(form); if (money) money.readOnly('living', active); else living.readOnly = active;
    },
    clearExtras() { form.querySelector<HTMLInputElement>('[name="budgetExtras"]')!.value = ''; },
  });
  living.closest('label')!.after(details); lifetime.bind([extra, details]); return controller;
}
const schoolFeesModel = () => (globalThis as unknown as { JSGSchoolFees: StudyFeesModel }).JSGSchoolFees;
export const schoolFeeLabel = (name: string, language: string) => feeLabel(name, language, schoolFeesModel());
export function mountStudyFees(form: HTMLFormElement, state: StudyFeeState, schoolName: () => string, language: string, notify: () => void) {
  const doc = form.ownerDocument;
  const tuition = form.querySelector<HTMLInputElement>('[name="tuition"]'), hint = form.querySelector<HTMLElement>('#study-tuition-hint');
  const money = studyMoneyFieldsFor(form);
  if (!tuition || !hint && !money) throw new Error('Study tuition controls are missing');
  const fieldParent = form.querySelector('.study-fields')!, panelParent = tuition.closest('.study-wide')!.parentElement!;
  let field!: HTMLLabelElement, panel!: HTMLDivElement, retired = false, current: Parameters<typeof StudyProgrammeField>[0]['data'] | null = null;
  let controller: ReturnType<typeof createStudyFees> | undefined;
  const layout = <>{createPortal(<label htmlFor="study-feeOption" className="study-wide" data-summary-root="" data-study-fees-root="" ref={node => { if (node) field = node; }} />, fieldParent, 'programme')}
    {createPortal(<div className="study-tariff" aria-live="polite" data-summary-root="" data-study-fees-root="" ref={node => { if (node) panel = node; }} />, panelParent, 'tariff')}</>;
  const paint = () => render(lifetime.owner, <>{layout}{!retired && current && <>{createPortal(<StudyProgrammeField data={current} />, field, 'programme-content')}{createPortal(<StudyFeeDetails data={current} onApply={() => controller?.useOfficial()} />, panel, 'tariff-content')}</>}</>);
  const lifetime = createStudyPortalLifetime(doc, { render, unmount, cleanup: (host, retire) => rootCleanup.set(host, retire) }, paint, () => { retired = true; controller?.destroy(); });
  render(lifetime.owner, <>{layout}{null}</>);
  if (!money && hint) { hint.dataset.summaryRoot = ''; hint.dataset.studyFeesRoot = ''; }
  controller = createStudyFees(state, schoolName, language, schoolFeesModel(), {
    paint(data) {
      current = data; field.hidden = !data.options.length; paint();
      if (money) money.hint('tuition', studyFeesCopy[data.language].note);
      else if (hint) render(hint, <StudyFeeHint language={data.language} />);
    },
    tuition(amount) { tuition.value = amount === null ? '' : String(amount); }, notify,
    locked: () => Boolean(field.closest('fieldset')?.disabled || tuition.disabled || tuition.closest('fieldset')?.disabled),
  });
  tuition.closest('.study-wide')!.after(panel); lifetime.bind([field, panel]); return controller;
}
export function mountStudySchool(form: HTMLFormElement, value: unknown, callbacks: { onConfirm: () => void }) {
  const slot = form.querySelector('[data-study-school-slot]'); if (!slot) throw new Error('Study school slot is missing');
  const parent = slot.parentElement!, selectionParent = form.querySelector('fieldset')!;
  let city!: HTMLLabelElement, school!: HTMLLabelElement, wide!: HTMLDivElement, selection!: HTMLDivElement;
  let retired = false, data = studySchoolSchema.parse(value);
  let status: string | null = null;
  const confirm = () => { if (!retired) callbacks.onConfirm(); };
  const layout = <>{createPortal(<><label htmlFor="study-city" data-summary-root="" data-study-school-root="" ref={node => { if (node) city = node; }} /><div className="study-wide" ref={node => { if (node) wide = node; }}><label htmlFor="study-school" data-summary-root="" data-study-school-root="" ref={node => { if (node) school = node; }} /></div></>, parent, 'fields')}
    {createPortal(<div data-study-selection-actions="" style={{ display: 'contents' }} data-summary-root="" data-study-school-root="" ref={node => { if (node) selection = node; }} />, selectionParent, 'selection')}</>;
  let fieldsView: React.ReactNode = null;
  const paint = (fields = true) => {
    if (fields) fieldsView = retired ? null : <>{createPortal(<StudySchoolField data={data} kind="city" />, city, 'city-content')}{createPortal(<StudySchoolField data={data} kind="school" />, school, 'school-content')}</>;
    render(lifetime.owner, <>{layout}{!retired && <>{fieldsView}{createPortal(<StudySchoolSelection data={status === null ? data : { ...data, status }} onConfirm={confirm} />, selection, 'selection-content')}</>}</>);
  };
  const lifetime = createStudyPortalLifetime(form.ownerDocument, { render, unmount, cleanup: (host, retire) => rootCleanup.set(host, retire) }, paint, () => { retired = true; school.parentNode === wide || wide.appendChild(school); });
  render(lifetime.owner, <>{layout}{null}</>);
  const update = (value: unknown): boolean => {
    if (retired) return false;
    data = studySchoolSchema.parse(value); status = null; paint(); return true;
  };
  update(data); slot.replaceWith(city, wide); lifetime.bind([city, wide, selection]);
  rootCleanup.set(school, () => { unmount(city); });
  return { update, notice(text: string) { if (!retired) { status = text; paint(false); } } };
}
export function mountStudyTiming(form: HTMLFormElement, value: unknown, callbacks: { onLater: () => void }) {
  const slot = form.querySelector('[data-study-timing-slot]'); if (!slot) throw new Error('Study timing slot is missing');
  const parent = slot.parentElement!, hintParent = form.querySelector('.study-fields')!;
  let months!: HTMLLabelElement, start!: HTMLLabelElement, hint!: HTMLElement, data = studyTimingSchema.parse(value);
  let retired = false;
  const layout = <>{createPortal(<><label htmlFor="study-months" data-summary-root="" data-study-timing-root="" ref={node => { if (node) months = node; }} /><label htmlFor="study-start" data-summary-root="" data-study-timing-root="" ref={node => { if (node) start = node; }} /></>, parent, 'fields')}
    {createPortal(<aside className="study-duration-hint study-wide" id="study-duration-hint" data-study-duration="" data-summary-root="" data-study-timing-root="" ref={node => { if (node) hint = node; }} />, hintParent, 'hint')}</>;
  const paint = () => render(lifetime.owner, <>{layout}{!retired && <>{createPortal(<StudyDurationField data={data} />, months, 'duration-content')}{createPortal(<StudyArrivalField data={data} onLater={callbacks.onLater} />, start, 'arrival-content')}{createPortal(<StudyDurationNotice data={data} />, hint, 'hint-content')}</>}</>);
  const lifetime = createStudyPortalLifetime(form.ownerDocument, { render, unmount, cleanup: (host, retire) => rootCleanup.set(host, retire) }, paint, () => { retired = true; });
  render(lifetime.owner, <>{layout}{null}</>);
  const update = (value: unknown): boolean => {
    if (retired) return false;
    data = studyTimingSchema.parse(value); paint(); hint.classList.toggle('is-invalid', studyTimingState(data).invalid); return true;
  };
  update(value); slot.replaceWith(months, start); lifetime.bind([months, start, hint]); return { update };
}
export {type FlowNavigationBinding as FlowBinding} from './flow-layout';
import type {FlowNavigationBinding} from './flow-layout';
export const resultFlowLayoutFor=(container:HTMLElement)=>resultShellFor(container)?.flowLayout()??null;
import type {StudyCareerConfig} from './study-career-controller';
export const studyCareerFor=(container:HTMLElement)=>resultShellFor(container)?.studyCareer()??null;
export function mountStudyCareer(container:HTMLElement,config:Omit<StudyCareerConfig,'choices'|'guide'>&{choices:unknown;guide:(answers:Parameters<StudyCareerConfig['guide']>[0])=>unknown}){const binding=resultShellFor(container);if(!binding)throw Error('Result shell is not mounted');return binding.attachStudyCareer({...config,choices:workChoiceSchema.parse(config.choices),guide:answers=>workGuideSchema.parse(config.guide(answers))});}
export const flowNavigationFor=(container:HTMLElement)=>resultFlowLayoutFor(container)?.navigation()??null;
export function mountFlowNavigation(container:HTMLElement,value:unknown,initial:unknown,callbacks:{onNavigate:(index:number)=>void;onRestart:()=>void}):FlowNavigationBinding {
 const cohort=resultShellFor(container)??bindResultShell(container,null,resultRootPorts);
 const layout=cohort.flowLayout();if(!layout)throw Error('Result flow layout is not mounted');
 return layout.mountNavigation(value,initial,callbacks);
}
export function createRouteReset(options: { language: () => Language; busy: () => boolean; onConfirm: () => void; onUnavailable: (message: string) => void }) {
  let host: HTMLDivElement | null = null, trigger: HTMLElement | null = null;
  let returnSelector = '[data-restart-route]';
  const close = (restore: boolean) => {
    const retired = host; if (!retired) return; host = null;
    const dialog = retired.querySelector('dialog'); if (dialog?.open) dialog.close();
    unmount(retired); retired.remove();
    if (restore) {
      const target = trigger?.isConnected ? trigger : document.querySelector<HTMLElement>(returnSelector);
      const usable = target && !target.hasAttribute('disabled') && !target.closest('.flow-off,[hidden]');
      (usable ? target : document.querySelector<HTMLElement>('.flow-heading'))?.focus({ preventScroll: true });
    }
    trigger = null;
  };
  const refresh = () => {
    if (host) render(host, <ResetDialog language={options.language()} busy={options.busy()} onDismiss={() => close(true)} onConfirm={() => {
      if (!host || options.busy()) return;
      close(false); options.onConfirm();
    }} />);
  };
  return {
    open(): boolean {
      if (options.busy() || host || document.querySelector('.route-reset-dialog')) return false;
      trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      returnSelector = trigger?.matches('.flow-edit') ? '.flow-edit' : '[data-restart-route]';
      host = document.createElement('div'); host.dataset.resetDialogRoot = ''; host.style.display = 'contents'; document.body.append(host);
      try {
        refresh(); host.querySelector('dialog')!.showModal(); host.querySelector<HTMLButtonElement>('[data-cancel-reset]')!.focus(); return true;
      } catch { close(true); options.onUnavailable(resetCopy[options.language()].unavailable); return false; }
    },
    refresh,
    dispose: () => close(false),
  };
}
const resultRootPorts = { render, cleanup: (host: HTMLElement, retire: () => void) => { rootCleanup.set(host, retire); } };
import { workGuideSchema } from './work-guide';
import type { WorkGuidePatch } from './work-guide';
import { workGuideFor } from './work-guide-binding';
import {WorkGuideEntry} from '../work/WorkGuideEntry';
import type {WorkGuideEntryData} from '../work/WorkGuideEntry';
export function mountWorkGuideEntry(host:HTMLElement,data:WorkGuideEntryData){render(host,<WorkGuideEntry data={data}/>);}
import {retireWorkExplorerHost} from '../work/explorer-append-owner';
export {appendWorkExplorer,retireWorkExplorerAppends} from '../work/explorer-append-owner';
export function workGuideSearchCity(host: HTMLElement | null, text: string) { return host ? workGuideFor(host)?.searchCity(text) ?? false : false; }
export function mountWorkGuide(container: HTMLElement, value: unknown, onChange: (value: WorkGuidePatch) => void, busy: () => boolean, parent?: HTMLElement) {
  const data = workGuideSchema.parse(value);
  if (parent && !container.contains(parent)) throw Error('Work guide parent is outside its container');
  let owner: HTMLElement | null = container;
  while (owner && !resultShellFor(owner)) owner = owner.parentElement;
  // Standalone compatibility callers share one result root as well. The real
  // planner always borrows the already mounted result/save render tree.
  const cohort = owner ? resultShellFor(owner)! : bindResultShell(container, null, resultRootPorts);
  const target = container.ownerDocument.createElement('section'); target.id = 'work-guide'; target.className = 'work-guide';
  if (container.classList.contains('route-guided')) {
    target.dataset.flowAt = '2'; target.classList.toggle('flow-off', container.dataset.flowStage !== '2');
  }
  if (parent) parent.append(target);
  else if (container.classList.contains('route-guided')) container.querySelector('.route-result-actions')?.before(target);
  else (container.querySelector('.route-overview') ?? container.querySelector('.route-result-head'))?.after(target);
  if (!container.contains(target)) { target.remove(); return null; }
  try {
    const binding = cohort.attachWorkGuide(target, data, { editable: () => !busy(), onChange });
    if (!binding) { target.remove(); return null; }
    return target;
  } catch (error) { target.remove(); throw error; }
}
function saveRoot(parent: HTMLElement) {
  const host = parent.ownerDocument.createElement('div');
  host.dataset.summaryRoot = ''; host.dataset.saveControlsRoot = ''; host.style.display = 'contents';
  parent.append(host); return host;
}
export function mountResultShell(container: HTMLElement, value: unknown, feedback: SaveFeedback, callbacks: ResultSaveActions) {
  const data = resultShellSchema.parse(value);
  unmountSummaries(container);
  const binding = bindResultShell(container, data.introduction, resultRootPorts);
  binding.attachSave(feedback, data.save, callbacks); return binding;
}
export function mountSaveControls(container: HTMLElement, feedback: SaveFeedback, value: unknown, callbacks: ResultSaveActions) {
  const data = saveControlsSchema.parse(value);
  const binding = resultShellFor(container) ?? bindResultShell(container, null, resultRootPorts);
  return binding.attachSave(feedback, data, callbacks);
}
export function routeSaveFeedback(container: HTMLElement) {
  const binding = resultShellFor(container)?.saving(); if (!binding) throw new Error('Route save controls are not mounted');
  return binding.feedback;
}
export function sidebarSaveControls(parent: HTMLElement, container: HTMLElement, value: unknown) {
  const binding = resultShellFor(container)?.saving(); if (!binding) throw new Error('Route save controls are not mounted');
  const copy = sidebarSaveSchema.parse(value), host = saveRoot(parent);
  const onSave = () => {
    const latest = resultShellFor(container)?.saving();
    if (latest?.feedback === binding.feedback && host.isConnected && container.contains(host) && !host.closest('[hidden],[inert],.flow-off,fieldset[disabled]')) latest.onSave();
  };
  const update = () => {
    const latest = resultShellFor(container)?.saving(); if (!latest || latest.feedback !== binding.feedback) return;
    render(host, <SidebarSaveControls state={latest.feedback.snapshot()} data={latest.data} copy={copy} onSave={onSave} />);
  };
  rootCleanup.set(host, binding.feedback.subscribe(update)); update();
}
import type { JourneyNavigationActions, JourneyNavigationSlots } from './journey-navigation';
export function mountJourneyNavigation(container:HTMLElement,slots:JourneyNavigationSlots,value:unknown,actions:JourneyNavigationActions){
  const binding=resultShellFor(container);if(!binding)throw Error('Result shell is not mounted');
  return binding.attachJourneyNavigation(slots,value,actions);
}
// Explicit compatibility boundary: these checked-in calculators are still JS.
// React owns the preview; the adapter does not replace their budget calculations.
export const routeImpact = createRouteImpact(globalThis as unknown as LegacyRouteModels, {
  render: (host, props) => render(host, <ImpactPreview {...props} />), unmount,
});
export function summary(host: HTMLElement, props: ResultSummaryProps) {
  host.dataset.summaryRoot = '';
  render(host, <ResultSummary {...props} />);
}
export function resultIntroduction(container: HTMLElement, value: unknown) {
  const data = resultIntroductionSchema.parse(value);
  unmountSummaries(container);
  return bindResultShell(container, data, resultRootPorts);
}
export function guideLinks(container: HTMLElement, language: Language, kind: 'study' | 'work') {
  const host = document.createElement('div');
  host.dataset.summaryRoot = '';
  container.append(host);
  render(host, <GuideLinks language={language} kind={kind} />);
}
export function unmountSummaries(container: Element) {
  const hosts=[...container.querySelectorAll('[data-study-plan-shell-root], [data-result-shell-root], [data-summary-root], [data-work-regions-root], [data-education-root], [data-work-choices-root], [data-school-picker-root], [data-quiz-choice-root], [data-quiz-trail-root], [data-quiz-optional-root], [data-goal-picker-root], [data-work-sectors-root], [data-language-advice-root], [data-quiz-frame-root], [data-planner-shell-root], [data-questionnaire-fields-root], [data-school-questions-root], [data-questionnaire-content-root]')];
  // Retire shared owners first. Child portal cleanup must not repaint a still
  // live result while a locale change/page close is already disposing it.
  for(const host of hosts)if(host.hasAttribute('data-result-shell-root'))unmount(host);
  for(const host of hosts)if(!host.hasAttribute('data-result-shell-root'))unmount(host);
}
export function languageAdvice(host: HTMLElement, value: unknown, onChoose: (value: PreparationAction) => void) {
  const data = languageAdviceSchema.parse(value);
  host.dataset.languageAdviceRoot = ''; host.hidden = data.kind === 'hidden';
  host.classList.toggle('route-language-required', data.kind === 'required');
  render(host, <LanguageAdvice data={data} onChoose={onChoose} />);
}
export function goals(host: HTMLFieldSetElement, value: string, copy: unknown, describedBy = '') {
  host.dataset.goalPickerRoot = '';
  render(host, <GoalPicker value={value} copy={goalCopySchema.parse(copy)} disabled={host.disabled} describedBy={describedBy} />);
}
export function workSectors(host: HTMLElement, select: HTMLSelectElement, data: unknown, onChoose: (value: string) => void) {
  host.dataset.workSectorsRoot = ''; host.classList.add('work-explorer');
  render(host, <WorkSectorPicker data={sectorChoiceSchema.parse(data)} value={select.value} disabled={select.disabled} onChoose={value => { if (!select.disabled) onChoose(value); }} />);
}
export function answerTrail(host: HTMLElement, value: unknown, onEdit: AnswerTrailProps['onEdit']) {
  host.dataset.quizTrailRoot = '';
  render(host, <AnswerTrail data={answerTrailSchema.parse(value)} onEdit={onEdit} />);
}
export function optionalControl(host: HTMLElement, value: unknown, callbacks: Omit<OptionalControlProps, 'data'>) {
  host.dataset.quizOptionalRoot = '';
  render(host, <OptionalAnswerControl data={optionalControlSchema.parse(value)} {...callbacks} />);
}
export function schoolPicker(host: HTMLElement, value: unknown, callbacks: Omit<SchoolPickerProps, 'data'>) {
  const data = schoolPickerSchema.parse(value), state = schoolPickerState(data);
  host.dataset.schoolPickerRoot = '';
  render(host, <SchoolPicker data={data} {...callbacks} />);
  return { filter: state.filter, invalid: state.invalid };
}
export function workChoices(host: HTMLElement, select: HTMLSelectElement, language: Language, data: unknown, onChoose: (value: string) => void, compact: boolean) {
  const parsed = workChoiceSchema.parse(data);
  host.classList.add('work-explorer'); host.dataset.workChoicesRoot = '';
  render(host, <WorkPathPicker data={parsed} language={language} value={select.value} disabled={select.disabled} compact={compact} onChoose={onChoose} />);
}
export function workRegions(host: HTMLElement, props: PickerProps) {
  host.dataset.workRegionsRoot = '';
  render(host, <WorkRegionPicker {...props} />);
}
export function choices(host: HTMLElement, select: HTMLSelectElement, lang: Language, onChoose: (value: string) => void): boolean {
  if (!isBasicChoice(select.name)) return false;
  const available = languageOptions(select.name, lang) ?? [...select.options].filter(option => option.value).map(option => [option.value, option.textContent ?? ''] as const);
  host.dataset.quizChoiceRoot = '';
  render(host, <AnswerChoices name={select.name} value={select.value} options={available} disabled={select.disabled} onChoose={value => { if (!select.disabled) onChoose(value); }} />);
  return true;
}
export function educationNotice(host: HTMLElement, answers: EducationAnswers, language: Language, onAction: (action: string) => void) {
  host.dataset.educationRoot = '';
  render(host, <EducationNotice answers={answers} language={language} onAction={onAction} />);
}
// Compatibility entry points for older planner callers; the current page uses ResultShell's portal.
export function studyChoice(host: HTMLElement, lang: Language, onChoose: (value: 'college' | 'university') => void) {
  host.dataset.summaryRoot = '';
  render(host, <ResultStudyOptions data={{ kind: 'choice', language: lang }} disabled={false} onChoose={onChoose} onJapanese={() => {}} />);
}
export function recommendation(answers: Answers, lang: Language) {
  const c = copy[lang];
  const level = normalize(answers).english;
  return [c.title, c.explanation, [level === 'unknown' || level === 'beginner' ? c.preparation : c.assessment, c.fees],
    [[c.map, 'map.html'], [c.admissions, 'https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/'], [c.feesAction, '#route-english-title']]];
}
export function programmes(host: HTMLElement, answers: Answers, lang: Language, catalogue: unknown, schoolNames: Record<string, string>, onJapanese: () => void) {
  const data = presentStudyOptions({ kind: 'english', language: lang, answers, catalogue, schoolNames });
  host.dataset.summaryRoot = '';
  render(host, <ResultStudyOptions data={data} disabled={false} onChoose={() => {}} onJapanese={onJapanese} />);
}
