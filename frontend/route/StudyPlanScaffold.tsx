import { createPortal } from 'react-dom';
import {useEffect} from 'react';
import type {ReactNode,Ref} from 'react';

/** React deletes only its layout frame; the adapter returns the recorded empty
 * skeleton and independently owned receipt/field targets after that deletion. */
export function StudyLayoutLifetime({release,children}:{release:()=>void;children:ReactNode}){
  useEffect(()=>release,[release]);return children;
}

export const studyLayoutTags = {
  section: 'section', header: 'header', form: 'form', basic: 'fieldset', basicLegend: 'legend', basicFields: 'div',
  housing: 'label', residence: 'label', course: 'p', schoolLink: 'a', receipt: 'div', calendar: 'section',
  expenses: 'fieldset', expensesLegend: 'legend', housingHost: 'div', budget: 'div', timeline: 'section',
  estimate: 'p', setup: 'p', sources: 'div', disclaimer: 'p', tools: 'div', host: 'span',
} as const;
export type StudyLayoutKey = keyof typeof studyLayoutTags;
export type StudyLayoutRefs = { [K in StudyLayoutKey]: Ref<HTMLElementTagNameMap[typeof studyLayoutTags[K]]> };
const target = { 'data-summary-root': '', 'data-study-plan-slot': '' };

/** Static semantic layout. Its element identity is retained while the existing
 * field/flow controllers adopt whole targets; only the portal contents repaint. */
export function StudyPlanScaffold({ container, residence, refs }: { container: HTMLElement; residence: boolean; refs: StudyLayoutRefs }) {
  const money = (name: string) => <span data-study-money-slot={name} />;
  return createPortal(<section className="study-plan" id="study-plan" ref={refs.section}>
    <header {...target} ref={refs.header} />
    <form className="study-config" noValidate ref={refs.form}>
      <fieldset ref={refs.basic}>
        <legend {...target} ref={refs.basicLegend} />
        <div className="study-fields" ref={refs.basicFields}>
          <span data-study-school-slot="" /><span data-study-timing-slot="" />
          <label htmlFor="study-housing" {...target} ref={refs.housing} />
        </div>
        <p {...target} ref={refs.course} />
        <a className="study-school-link" target="_blank" rel="noopener noreferrer" hidden {...target} ref={refs.schoolLink} />
        <div className="study-quick-receipt" ref={refs.receipt} />
        <section className="route-academic-calendar" aria-live="polite" ref={refs.calendar} />
      </fieldset>
      <fieldset ref={refs.expenses}>
        <legend {...target} ref={refs.expensesLegend} />
        <div className="study-fields">
          {residence ? <label htmlFor="study-residenceCity" {...target} ref={refs.residence} /> : null}
          <div className="study-wide">{money('tuition')}</div>{money('rent')}{money('living')}
        </div>
        <p className="study-hint" {...target} ref={refs.estimate} />
        <div className="study-fields">{money('flight')}{money('setup')}</div>
        <p className="study-hint" {...target} ref={refs.setup} />
        <div className="study-fields">{money('funds')}{money('reserve')}</div>
        <div ref={refs.housingHost} />
      </fieldset>
    </form>
    <div className="study-budget" aria-live="polite" aria-atomic="true" ref={refs.budget} />
    <section className="study-timeline" ref={refs.timeline} />
    <div className="study-sources" {...target} ref={refs.sources} />
    <p {...target} ref={refs.disclaimer} /><div className="study-tools" {...target} ref={refs.tools} />
    <span hidden data-study-plan-shell-root="" ref={refs.host} />
  </section>, container, 'study-layout');
}
