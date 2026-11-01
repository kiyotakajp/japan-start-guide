import type { Language } from './languages';
import type { StudyFieldSchool } from './study-fields-data';
import type { StudyEditField, StudyEditState } from './study-edits';
import type { StudyActionState } from './study-actions';
import type { StudyViewState, StudyBudgetPeriod, LegacyStudyViewBudget } from './study-view';
import type { StudyPresentationState } from './study-presentation';
import type { StudySchoolData } from './StudySchool';
import type { studyPlanText } from './study-plan-copy';

export interface StudyRuntimeState extends StudyViewState, StudyPresentationState {
  housing: 'dorm' | 'share' | 'apartment' | 'other'; residenceCity: string;
}
export interface StudyRuntimeAnswers extends Record<string, unknown> { goal: string }
export type StudyRuntimeConfig = ReturnType<typeof studyPlanText> & {
  schoolType: string | null | undefined; list: readonly StudyFieldSchool[];
  availableCities: readonly string[]; limit: number;
};
export type StudyRuntimeNotify = (state: Record<string, unknown>, notice: string, storage: string) => void;
export interface StudyRuntimeHooks {
  cities: (school: StudyFieldSchool) => string[];
  languageStage: (school: string) => boolean;
  durationOptions: (school: string) => number[];
  numeric: (value: string) => number | null;
  referenceRent: (city: string) => number;
  calculate: (state: StudyRuntimeState) => LegacyStudyViewBudget | null;
  schoolData: (available: readonly StudyFieldSchool[]) => Pick<StudySchoolData, 'status'>;
  changed: (event: { target: StudyEditField }) => boolean | undefined;
  onChange: StudyRuntimeNotify;
}

// Type-only view contract: no import of another entry/runtime, React root or answer store.
export type StudyRuntimeViews = Pick<typeof import('./language-entry'),
  'mountStudyPlanShell' | 'renderStudyTimeline' | 'mountStudyMoneyFields' | 'createStudyPresentation' |
  'createStudyFields' | 'mountStudyTiming' | 'mountStudySchool' | 'mountStudyEdits' |
  'mountStudyActions' | 'mountStudyView' | 'considersEnglish' | 'guideLinks'>;
type Refreshable = { update: () => unknown };
interface HousingContext { city: string; months: number | null; housing: string; rent: number | null; school: StudyFieldSchool | null }
export interface StudyRuntimeModels {
  JSGRouteLanguages: StudyRuntimeViews;
  JSGGuideCatalog: {
    campusName: (school: StudyFieldSchool, city: string) => string;
    campusUrl: (school: StudyFieldSchool, city: string) => string;
    cityLabel: (city: string, language: Language) => string;
  };
  JSGJourneyPlan?: { copy: Record<Language, { home: string; follow: string }> };
  JSGJourneyHousing?: { duration: (school: string) => number | null | undefined; copy: Record<Language, { fixed?: string }> };
  JSGSchoolInquiry?: { mount: (host: HTMLElement, state: () => StudyRuntimeState, answers: StudyRuntimeAnswers, language: Language) => Refreshable | null };
  JSGStudyContinuation?: { mount: (host: HTMLElement, state: StudyRuntimeState, language: Language, notify: StudyRuntimeNotify, answers: StudyRuntimeAnswers) => Refreshable | null };
  JSGRouteBudget?: {
    controls: (form: HTMLFormElement, state: StudyRuntimeState, language: Language) => { change: (field: StudyEditField) => boolean | undefined; resetFees: () => unknown } | null;
    calculate: (state: StudyRuntimeState, school: StudyFieldSchool) => StudyBudgetPeriod | null;
    render: (host: HTMLElement, budget: StudyBudgetPeriod, language: Language, context: string) => void;
  };
  JSGHousingData?: { cities: string[]; reference: (value: unknown, state: StudyActionState) => unknown };
  JSGHousingGuide?: { mount: (host: HTMLElement, options: HousingContext & { language: Language; onApply: (value: unknown) => boolean }) => { update: (context: HousingContext) => unknown } | null };
  JSGSchoolFeesUI?: {
    schoolLabel: (name: string, language: Language) => string | undefined;
    mount: (form: HTMLFormElement, state: StudyRuntimeState, name: () => string, language: Language, onChange: () => void) => { change: (key: string) => unknown } | null;
  };
  JSGRoutePath?: { renderCalendar: (host: HTMLElement, answers: StudyRuntimeAnswers, state: StudyRuntimeState, language: Language, duration: (months: number) => boolean) => unknown };
  JSGTuitionEstimate?: { receipt: (host: HTMLElement, school: StudyFieldSchool, city: string, months: number | null, language: Language, state: StudyRuntimeState) => unknown };
}
export interface StudyRuntimeController {
  state: () => StudyRuntimeState; selected: () => boolean; title: () => string; tasks: () => string[];
  selectSchool: (id: unknown) => boolean; label: string;
}
export interface StudyRuntimeBinding { change: (field: StudyEditField) => boolean; controller: StudyRuntimeController }

/** Compose existing React views and typed controllers over the one borrowed study model. */
export function bindStudyRuntime(container: HTMLElement, state: StudyRuntimeState, answers: StudyRuntimeAnswers, lang: Language, config: StudyRuntimeConfig, hooks: StudyRuntimeHooks, root: StudyRuntimeModels): StudyRuntimeBinding {
  const { c, choices, timing, list, schoolType, availableCities, limit } = config;
  const { cities, languageStage, durationOptions, numeric, referenceRent, onChange } = hooks;
  const catalog = root.JSGGuideCatalog;
  const shell = root.JSGRouteLanguages.mountStudyPlanShell(container, {
    language: lang, copy: c, housing: state.housing,
    residence: answers.goal === 'study' && root.JSGJourneyPlan && !root.JSGJourneyHousing ? {
      label: root.JSGJourneyPlan.copy[lang].home, follow: root.JSGJourneyPlan.copy[lang].follow, value: state.residenceCity,
      options: root.JSGHousingData!.cities.map(city => ({ value: city, label: catalog.cityLabel(city, lang) })),
    } : null,
  });
  const { section, form, receipt: quickReceipt, calendar: academicCalendar, housingHost } = shell;
  const presentation = root.JSGRouteLanguages.createStudyPresentation(state, c, limit, () => displayName(currentSchool()));
  root.JSGRouteLanguages.renderStudyTimeline(section.querySelector<HTMLElement>('.study-timeline')!, presentation.timeline);
  const studyMoney = root.JSGRouteLanguages.mountStudyMoneyFields(form, presentation.money);
  const fields = root.JSGRouteLanguages.createStudyFields(state, { schoolType, copy: c, choices, timing }, {
    schools: list, cities, availableCities: () => availableCities,
    campusName: (school, city) => catalog.campusName(school, city),
    schoolLabel: name => root.JSGSchoolFeesUI?.schoolLabel(name, lang),
    campusUrl: (school, city) => catalog.campusUrl(school, city),
    languageStage, durationOptions, fixedDescription: () => root.JSGJourneyHousing?.copy[lang].fixed,
  });
  const timingData = () => fields.timing();
  const currentSchool = fields.currentSchool, displayName = fields.displayName;
  const studyTiming = root.JSGRouteLanguages.mountStudyTiming(form, timingData(), { onLater: () => actions.deferArrival() });
  function schoolData(): StudySchoolData {
    const available = fields.available();
    return { ...fields.school(available), ...hooks.schoolData(available) };
  }
  const studySchool = root.JSGRouteLanguages.mountStudySchool(form, schoolData(), { onConfirm: () => actions.confirmSchool() });
  const inquiry = root.JSGSchoolInquiry?.mount(section, () => state, answers, lang);
  const continuation = root.JSGRouteLanguages.considersEnglish(answers) ? null : root.JSGStudyContinuation?.mount(section, state, lang, onChange, answers);
  const budgetControls = root.JSGRouteBudget?.controls(form, state, lang);
  shell.placeHousing();
  const housingContext = (): HousingContext => ({ city: state.residenceCity || state.city, months: state.months, housing: state.housing, rent: state.rent, school: state.residenceCity && state.residenceCity !== state.city ? null : currentSchool() });
  const housingGuide = root.JSGHousingGuide?.mount(housingHost, { ...housingContext(), language: lang, onApply: value => actions.applyHousing(value) });
  const tariff = root.JSGSchoolFeesUI?.mount(form, state, () => state.school ? currentSchool().name : '', lang, () => { update(); onChange({ ...state }, c.changed, c.storage); });
  function schoolLink() { shell.schoolLink(fields.link()); }
  function update() { return view.update(); }
  const notify = (next: StudyEditState) => onChange(next, c.changed, c.storage);
  const edits = root.JSGRouteLanguages.mountStudyEdits(form, state, {
    numeric, referenceRent, schoolCities: () => cities(currentSchool()), budgetChange: field => budgetControls?.change(field),
    resetFees: () => { budgetControls?.resetFees(); }, tariffChange: key => { tariff?.change(key); }, schoolLink, update, notify,
  }, hooks.changed);
  const actions = root.JSGRouteLanguages.mountStudyActions(form, state, {
    numeric, schoolCities: id => { const school = list.find(school => school.id === id && school.id); return school ? cities(school) : null; },
    reference: (value, context) => root.JSGHousingData!.reference(value, context),
    noticeCity: () => studySchool.notice(choices.city), update, notify,
  }, field => Boolean(hooks.changed({ target: field })));
  const view = root.JSGRouteLanguages.mountStudyView(form, state, { language: lang, copy: c, pending: choices.pending }, {
    fixedDuration: () => root.JSGJourneyHousing?.duration(state.school),
    timing: () => studyTiming.update(timingData()), school: () => studySchool.update(schoolData()),
    housing: () => { housingGuide?.update(housingContext()); }, inquiry: () => { inquiry?.update(); }, continuation: () => { continuation?.update(); },
    calendar: () => { root.JSGRoutePath?.renderCalendar(academicCalendar, answers, state, lang, months => actions.setDuration(months)); },
    hasReceipt: () => Boolean(root.JSGTuitionEstimate),
    receipt: () => { root.JSGTuitionEstimate!.receipt(quickReceipt, currentSchool(), state.city, state.months, lang, state); },
    moneyRefresh: () => { studyMoney.refresh(); }, displayName: () => displayName(currentSchool()),
    budget: () => {
      if (root.JSGRouteBudget) { const value = root.JSGRouteBudget.calculate(state, currentSchool()); return value ? { kind: 'unified', value } : null; }
      const value = hooks.calculate(state); return value ? { kind: 'legacy', value } : null;
    },
    unified: (target, budget, context) => root.JSGRouteBudget!.render(target, budget, lang, context),
  });
  root.JSGRouteLanguages.guideLinks(section, lang, 'study');
  schoolLink(); update();
  return { change: edits.change, controller: {
    state: () => ({ ...state }), selected: presentation.selected, title: presentation.title, tasks: presentation.tasks,
    selectSchool: id => actions.selectSchool(id), label: c.choose,
  } };
}
