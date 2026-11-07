import type { ReactNode } from 'react';
import { StudyPlanShell, studyPlanShellSchema, studyPlanViewSchema, studyPlanLinkSchema } from './StudyPlanShell';
import {datesCardSchema,courseQuoteSchema} from './StudyDatesCard';
import type {DatesCardData,CourseQuoteData,StudyDatesTargets} from './StudyDatesCard';
import { resultHref } from './ResultIntroduction';
import {createSchoolInquiry} from './school-inquiry-controller';
import type {SchoolInquiryConfig,SchoolInquiryController} from './school-inquiry-controller';

interface ShellPorts { render: (host: HTMLElement, content: ReactNode) => void; cleanup: (host: HTMLElement, retire: () => void) => void }
const bindings = new WeakMap<HTMLFormElement, ReturnType<typeof bindStudyPlanShell>>();
export const studyPlanShellFor = (form: HTMLFormElement) => { const binding = bindings.get(form); return binding?.active() ? binding : null; };

/** A native adapter scaffold, not a React wrapper around imperative children.
 * Each existing field/output controller receives its own untouched native target. */
export function bindStudyPlanShell(container: HTMLElement, value: unknown, actions: { onPrint: () => void }, ports: ShellPorts) {
  const data = studyPlanShellSchema.parse(value), doc = container.ownerDocument, anchor = container.querySelector('.route-result-grid');
  if (!anchor) throw Error('Study plan needs a result layout');
  if (container.querySelector('.study-plan')) throw Error('Study plan is already mounted');
  const node = <K extends keyof HTMLElementTagNameMap,>(tag: K, cls = '') => { const el = doc.createElement(tag); if (cls) el.className = cls; return el; };
  const section = node('section', 'study-plan'); section.id = 'study-plan';
  const header = node('header'), form = node('form', 'study-config'); form.noValidate = true;
  const basic = node('fieldset'), basicLegend = node('legend'), basicFields = node('div', 'study-fields');
  const school = node('span'), timing = node('span'); school.dataset.studySchoolSlot = ''; timing.dataset.studyTimingSlot = '';
  const housing = node('label'); housing.htmlFor = 'study-housing'; basicFields.append(school, timing, housing);
  const course = node('p'), schoolLink = node('a', 'study-school-link'); schoolLink.target = '_blank'; schoolLink.rel = 'noopener noreferrer'; schoolLink.hidden = true;
  const receipt = node('div', 'study-quick-receipt'), calendar = node('section', 'route-academic-calendar'); calendar.setAttribute('aria-live', 'polite');
  basic.append(basicLegend, basicFields, course, schoolLink, receipt, calendar);
  const expenses = node('fieldset'), expensesLegend = node('legend'), first = node('div', 'study-fields'), second = node('div', 'study-fields'), third = node('div', 'study-fields');
  const residence = data.residence ? node('label') : null; if (residence) { residence.htmlFor = 'study-residenceCity'; first.append(residence); }
  for (const name of ['tuition', 'rent', 'living', 'flight', 'setup', 'funds', 'reserve']) {
    const slot = node('span'); slot.dataset.studyMoneySlot = name;
    if (name === 'tuition') { const wide = node('div', 'study-wide'); wide.append(slot); first.append(wide); }
    else (['rent', 'living'].includes(name) ? first : ['flight', 'setup'].includes(name) ? second : third).append(slot);
  }
  const estimate = node('p', 'study-hint'), setup = node('p', 'study-hint'), housingHost = node('div');
  expenses.append(expensesLegend, first, estimate, second, setup, third, housingHost); form.append(basic, expenses);
  const budget = node('div', 'study-budget'); budget.setAttribute('aria-live', 'polite'); budget.setAttribute('aria-atomic', 'true');
  const timeline = node('section', 'study-timeline'), sources = node('div', 'study-sources'), disclaimer = node('p'), tools = node('div', 'study-tools'), host = node('span');
  host.hidden = true; host.dataset.studyPlanShellRoot = '';
  const slots = { header, basic: basicLegend, expenses: expensesLegend, housing, residence, course, schoolLink, estimate, setup, sources, disclaimer, tools };
  for (const target of Object.values(slots)) if (target) { target.dataset.summaryRoot = ''; target.dataset.studyPlanSlot = ''; }
  section.append(header, form, budget, timeline, sources, disclaimer, tools, host); anchor.before(section);
  let retired = false, view = { chosen: false, confirmed: false }, basicTitle = data.copy.basic, linkLabel = data.copy.schoolLink;
  let dates:DatesCardData|null=null,quote:CourseQuoteData|null=null,inquiry:SchoolInquiryController|null=null;
  const inquiryTargets={section,budget};
  const datesTargets:StudyDatesTargets={basic,fields:basicFields,course,schoolLink,receipt,calendar,tariff:()=>basic.querySelector<HTMLElement>('.study-tariff')?.closest<HTMLElement>('.flow-details')??null};
  const retirements = new Set<() => void>();
  const active = () => !retired && host.isConnected && section.contains(host) && container.contains(section);
  const paint = () => { if (active()) ports.render(host, <StudyPlanShell data={data} slots={slots} view={view} basic={basicTitle} linkLabel={linkLabel} datesTargets={datesTargets} dates={dates} quote={quote} inquiry={inquiry} inquiryTargets={inquiryTargets} onPrint={() => { if (active() && view.chosen && view.confirmed && tools.isConnected && container.contains(tools) && !tools.closest('[inert],fieldset[disabled]')) actions.onPrint(); }} />); };
  const prevent = (event: SubmitEvent) => event.preventDefault(); form.addEventListener('submit', prevent);
  const binding = {
    section, form, receipt, calendar, housingHost, active,
    onRetire(callback: () => void) { if (retired) { callback(); return () => {}; } retirements.add(callback); return () => { retirements.delete(callback); }; },
    dates(value:unknown) {if(!active())return false;dates=datesCardSchema.parse(value);paint();return true;},
    courseQuote(value:unknown) {if(!active())return false;quote=courseQuoteSchema.parse(value);paint();return true;},
    inquiry(config:SchoolInquiryConfig) {if(!active())return null;if(inquiry)return inquiry;inquiry=createSchoolInquiry(config,{active,paint,scope:container});paint();inquiry.update();return inquiry;},
    placeHousing() { if (!active()) return false; expenses.append(housingHost); return true; },
    update(value: unknown) { if (!active()) return false; view = studyPlanViewSchema.parse(value); paint(); return true; },
    basicTitle(value: string) { if (!active()) return false; if (typeof value !== 'string') throw Error('Invalid study heading'); basicTitle = value; paint(); return true; },
    schoolLink(value: unknown) {
      if (!active()) return false;
      const next = studyPlanLinkSchema.parse(value), href = resultHref(next.href); linkLabel = next.label;
      schoolLink.hidden = !next.visible || !href; if (href) schoolLink.href = href; else schoolLink.removeAttribute('href'); paint(); return true;
    },
  };
  ports.cleanup(host, () => { retired = true; inquiry?.retire(); for (const callback of retirements) callback(); retirements.clear(); form.removeEventListener('submit', prevent); if (bindings.get(form) === binding) bindings.delete(form); });
  bindings.set(form, binding); paint(); return binding;
}
