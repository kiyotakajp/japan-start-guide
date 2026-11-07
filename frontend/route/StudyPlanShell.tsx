import { createPortal } from 'react-dom';
import { useRef } from 'react';
import {StudyDatesCard,StudyCourseQuote} from './StudyDatesCard';
import type {StudyDatesTargets,DatesCardData,CourseQuoteData} from './StudyDatesCard';
import { z } from 'zod';
import {SchoolInquiry} from './SchoolInquiry';
import type {SchoolInquiryTargets} from './SchoolInquiry';
import type {SchoolInquiryController} from './school-inquiry-controller';

const text = z.string();
export const studyPlanShellSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']), housing: z.enum(['dorm', 'share', 'apartment', 'other']),
  copy: z.object({ selected: text, school: text, title: text, intro: text, basic: text, expenses: text, housing: text, housingOptions: z.tuple([text, text, text, text]),
    courseNote: text, schoolLink: text, estimate: text, setupNote: text, source: text, feesSource: text, disclaimer: text, print: text, saveNote: text }),
  residence: z.object({ label: text, follow: text, value: text, options: z.array(z.object({ value: text.min(1), label: text })) }).nullable(),
});
export type StudyPlanShellData = z.infer<typeof studyPlanShellSchema>;
export const studyPlanViewSchema = z.object({ chosen: z.boolean(), confirmed: z.boolean() }).strict();
export const studyPlanLinkSchema = z.object({ label: text, href: text, visible: z.boolean() }).strict();
export type StudyPlanView = z.infer<typeof studyPlanViewSchema>;
export interface StudyPlanSlots {
  header: HTMLElement; basic: HTMLElement; expenses: HTMLElement; housing: HTMLElement; residence: HTMLElement | null;
  course: HTMLElement; schoolLink: HTMLElement; estimate: HTMLElement; setup: HTMLElement; sources: HTMLElement; disclaimer: HTMLElement; tools: HTMLElement;
}
function Housing({ data }: { data: StudyPlanShellData }) {
  const first = useRef(data.housing);
  return <>{data.copy.housing}<select id="study-housing" name="housing" defaultValue={first.current}>
    {(['dorm', 'share', 'apartment', 'other'] as const).map((value, i) => <option key={value} value={value}>{data.copy.housingOptions[i]}</option>)}
  </select></>;
}
function Residence({ data }: { data: NonNullable<StudyPlanShellData['residence']> }) {
  const first = useRef(data.value);
  return <>{data.label}<select id="study-residenceCity" name="residenceCity" defaultValue={first.current}><option value="">{data.follow}</option>{data.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></>;
}
/** Dynamic portal contents share the document renderer with the complete JSX
 * scaffold. Integration effects may still adopt whole committed targets. */
export function StudyPlanShell({ data, slots, view, basic, linkLabel, onPrint, datesTargets, dates, quote, inquiry, inquiryTargets }: { data: StudyPlanShellData; slots: StudyPlanSlots; view: StudyPlanView; basic: string; linkLabel: string; onPrint: () => void; datesTargets:StudyDatesTargets;dates:DatesCardData|null;quote:CourseQuoteData|null;inquiry:SchoolInquiryController|null;inquiryTargets:SchoolInquiryTargets }) {
  const c = data.copy;
  return <>
    {inquiry&&<SchoolInquiry controller={inquiry} targets={inquiryTargets}/>}
    {dates?<StudyDatesCard targets={datesTargets} value={dates} quote={quote}/>:quote&&<StudyCourseQuote targets={datesTargets} value={quote}/>}
    {createPortal(<><span className="route-result-kicker">04 · {view.chosen ? c.selected : c.school}</span><h3>{c.title}</h3><p>{c.intro}</p></>, slots.header, 'header')}
    {createPortal(basic, slots.basic, 'basic')}{createPortal(c.expenses, slots.expenses, 'expenses')}
    {createPortal(<Housing data={data} />, slots.housing, 'housing')}
    {data.residence && slots.residence && createPortal(<Residence data={data.residence} />, slots.residence, 'residence')}
    {createPortal(c.courseNote, slots.course, 'course')}{createPortal(linkLabel, slots.schoolLink, 'school-link')}
    {createPortal(c.estimate, slots.estimate, 'estimate')}{createPortal(c.setupNote, slots.setup, 'setup')}
    {createPortal(<><a href="https://www.studyinjapan.go.jp/en/life/cost-of-living/" target="_blank" rel="noopener noreferrer">{c.source}</a><a href="https://www.studyinjapan.go.jp/en/planning/academic-fees/" target="_blank" rel="noopener noreferrer">{c.feesSource}</a></>, slots.sources, 'sources')}
    {createPortal(c.disclaimer, slots.disclaimer, 'disclaimer')}
    {createPortal(<><button type="button" className="btn btn-secondary" data-print-plan disabled={!view.chosen || !view.confirmed} onClick={onPrint}>{c.print}</button><p>{c.saveNote}</p></>, slots.tools, 'tools')}
  </>;
}
