import type { ReactNode } from 'react';
import { StudyPlanShell, studyPlanShellSchema, studyPlanViewSchema, studyPlanLinkSchema } from './StudyPlanShell';
import {datesCardSchema,courseQuoteSchema} from './StudyDatesCard';
import type {DatesCardData,CourseQuoteData,StudyDatesTargets} from './StudyDatesCard';
import { resultHref } from './ResultIntroduction';
import {createSchoolInquiry} from './school-inquiry-controller';
import type {SchoolInquiryConfig,SchoolInquiryController} from './school-inquiry-controller';
import { StudyPlanScaffold, StudyLayoutLifetime, studyLayoutTags } from './StudyPlanScaffold';
import type { StudyLayoutKey, StudyLayoutRefs } from './StudyPlanScaffold';

interface ShellPorts { render: (host: HTMLElement, content: ReactNode) => void; unmount: (host: HTMLElement) => void; cleanup: (host: HTMLElement, retire: () => void) => void }
const bindings = new WeakMap<HTMLFormElement, ReturnType<typeof bindStudyPlanShell>>();
export const studyPlanShellFor = (form: HTMLFormElement) => { const binding = bindings.get(form); return binding?.active() ? binding : null; };

/** One JSX layout plus the existing dynamic portals, using the document renderer.
 * Native effects place/adopt whole committed targets, never build visible UI. */
export function bindStudyPlanShell(container: HTMLElement, value: unknown, actions: { onPrint: () => void }, ports: ShellPorts) {
  const data = studyPlanShellSchema.parse(value), doc = container.ownerDocument, anchor = container.querySelector('.route-result-grid');
  if (!anchor) throw Error('Study plan needs a result layout');
  if (container.querySelector('.study-plan')) throw Error('Study plan is already mounted');
  const owner = doc.createElement('span'), targets = new Map<StudyLayoutKey, HTMLElement>();
  const refs = Object.fromEntries(Object.keys(studyLayoutTags).map(key => [key, (node: HTMLElement | null) => { if (node) targets.set(key as StudyLayoutKey, node); }])) as StudyLayoutRefs;
  const get = <K extends StudyLayoutKey,>(key: K): HTMLElementTagNameMap[typeof studyLayoutTags[K]] => {
    const target = targets.get(key);
    if (!target || target.localName !== studyLayoutTags[key]) throw Error('Missing committed study layout target: ' + key);
    return target as HTMLElementTagNameMap[typeof studyLayoutTags[K]];
  };
  let retired=false,ownNodes:{parent:Node;children:ChildNode[]}[]=[];
  const release=()=>{if(retired){for(const {parent,children}of ownNodes)for(const child of children)parent.appendChild(child);container.appendChild(get('section'));}};
  const layout = <StudyPlanScaffold container={container} residence={!!data.residence} refs={refs} />;
  ports.render(owner, <StudyLayoutLifetime release={release}>{layout}{null}</StudyLayoutLifetime>);
  const section = get('section'), header = get('header'), form = get('form'), basic = get('basic'), basicLegend = get('basicLegend'), basicFields = get('basicFields');
  const housing = get('housing'), residence = data.residence ? get('residence') : null, course = get('course'), schoolLink = get('schoolLink'), receipt = get('receipt'), calendar = get('calendar');
  const expenses = get('expenses'), expensesLegend = get('expensesLegend'), estimate = get('estimate'), setup = get('setup'), housingHost = get('housingHost');
  const budget = get('budget'), sources = get('sources'), disclaimer = get('disclaimer'), tools = get('tools'), host = get('host');
  anchor.before(section);
  ownNodes = [section, ...section.querySelectorAll('*')].map(parent => ({ parent, children: [...parent.childNodes] }));
  const slots = { header, basic: basicLegend, expenses: expensesLegend, housing, residence, course, schoolLink, estimate, setup, sources, disclaimer, tools };
  let view = { chosen: false, confirmed: false }, basicTitle = data.copy.basic, linkLabel = data.copy.schoolLink;
  let dates:DatesCardData|null=null,quote:CourseQuoteData|null=null,inquiry:SchoolInquiryController|null=null;
  const inquiryTargets={section,budget};
  const datesTargets:StudyDatesTargets={basic,fields:basicFields,course,schoolLink,receipt,calendar,tariff:()=>basic.querySelector<HTMLElement>('.study-tariff')?.closest<HTMLElement>('.flow-details')??null};
  const retirements = new Set<() => void>();
  const active = () => !retired && host.isConnected && section.contains(host) && container.contains(section);
  const paint = () => { if (active()) ports.render(owner, <StudyLayoutLifetime release={release}>{layout}<StudyPlanShell data={data} slots={slots} view={view} basic={basicTitle} linkLabel={linkLabel} datesTargets={datesTargets} dates={dates} quote={quote} inquiry={inquiry} inquiryTargets={inquiryTargets} onPrint={() => { if (active() && view.chosen && view.confirmed && tools.isConnected && container.contains(tools) && !tools.closest('[inert],fieldset[disabled]')) actions.onPrint(); }} /></StudyLayoutLifetime>); };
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
  const retire = () => {
    if (retired) return;
    retired = true; inquiry?.retire(); for (const callback of retirements) callback(); retirements.clear(); form.removeEventListener('submit', prevent);
    if (bindings.get(form) === binding) bindings.delete(form);
    // Retire dynamic portals/effects before restoring only our own recorded
    // layout nodes. Field drafts and foreign descendants are never rewritten.
    ports.render(owner, <StudyLayoutLifetime release={release}>{layout}{null}</StudyLayoutLifetime>);
    for (const {parent, children} of ownNodes) for (const child of children) parent.appendChild(child);
    container.appendChild(section);
  };
  ports.cleanup(owner, retire);
  ports.cleanup(host, () => { retire(); ports.unmount(owner); });
  bindings.set(form, binding); paint(); return binding;
}
