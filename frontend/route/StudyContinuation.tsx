import { EducationNotice } from './education';
import type { EducationAnswers } from './education';
import { InstitutionFacts, ReceiptAmount, ReceiptSource } from './TuitionReceipt';
import type { TuitionReceiptData } from './tuition-receipt';
import type { Language } from './languages';
import type { ContinuationState, calculateStudyContinuation } from './continuation-model';
import {useEffect} from 'react';
import type {Ref} from 'react';
import {createPortal} from 'react-dom';

/** Complete semantic target, with contents portalled into its committed node
 * so native whole-target adoption retains real React events and field refs. */
export function StudyContinuationFrame({section,target,release}:{section:HTMLElement;target:Ref<HTMLElement>;release:()=>void}){
  useEffect(()=>release,[release]);
  return createPortal(<section className="study-continuation" id="study-continuation" data-continuation-root="" data-summary-root="" ref={target}/>,section,'continuation-layout');
}
export const continuationCopyKeys = ['title','enable','intro','type','college','university','city','school','choose','months','unit','start','suggest','calendarNote','empty','costs','feeNote','sampleNote','unknown','fullTuition','laterAnnual','rent','living','transition','requirements','collegeAdvice','universityAdvice','official','invalid','overlap','incomplete','firstMissing','gapMissing','first','pause','second','total','partial','missing','monthBoundary','gapNote','fees','firstYear','scenario','source','checked','planNote','saved','storage','later'] as const;
export type ContinuationCopy = Record<typeof continuationCopyKeys[number], string> & { actions: string[] };
export interface ContinuationView {
  language: Language; copy: ContinuationCopy; state: ContinuationState; compact: boolean; automatic: boolean;
  cities: string[]; schools: { id: string; title: string }[]; empty: string; blocked: boolean;
  education: EducationAnswers | null; invalid: string[]; message: string | null; budget: ReturnType<typeof calculateStudyContinuation>;
  contact: { title: string; href: string | null; note: string } | null; official: string;
  facts: TuitionReceiptData['facts']; record: { url: string; checked: string; edition: string } | null;
  firstStart: string; firstEnd: string | null; housingNote: string; housingIntro: string; transitionLabel: string;
  confirm: boolean; confirmHidden: boolean; confirmDisabled: boolean; confirmLabel: string;
}
export interface ContinuationActions { review: () => void; suggest: () => void; confirm: () => void }
/** Native values remain authoritative; React owns all options, labels, evidence and report children. */
export function StudyContinuation({ data: d, actions }: { data: ContinuationView; actions: ContinuationActions }) {
  const c=d.copy,s=d.state,b=d.budget, money=(value:number|null)=>value===null?c.unknown:new Intl.NumberFormat(d.language==='jp'?'ja-JP':d.language==='en'?'en-US':'ru-RU',{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value);
  const amount=(low:number|null,high:number|null)=>low===high?money(high):`${money(low)} – ${money(high)}`;
  const costKeys=['fullTuition','laterAnnual','rent','living','transition'] as const;
  const costs=<><p>{d.confirm?d.housingIntro:c.feeNote}</p><div className="study-fields">{costKeys.map(key=><label key={key} hidden={d.confirm&&(key==='rent'||key==='living')}>{key==='transition'&&d.confirm?d.transitionLabel:c[key]}<input name={`continuation-${key}`} type="number" min="0" max="100000000" step="1" inputMode="numeric" defaultValue={s[key]??''} placeholder={c.unknown} disabled={d.compact} aria-invalid={d.invalid.includes(key)}/>{key==='transition'&&d.confirm&&<button type="button" className="btn btn-secondary" data-housing-confirm-extras="" hidden={d.confirmHidden} disabled={d.confirmDisabled} onClick={actions.confirm}>{d.confirmLabel}</button>}</label>)}</div><p>{c.sampleNote}</p></>;
  const missing=b?.status==='ready'?[...(!b.firstBudget.complete?[c.firstMissing]:[]),...b.missing.map(key=>c[key as keyof typeof c]).filter((value):value is string=>typeof value==='string'),...(b.gapCost===null?[c.gapMissing]:[])]:[];
  return <><h3>{c.title}</h3><fieldset className="continuation-toggle"><label><input type="checkbox" name="continuation-enabled" defaultChecked={s.enabled} disabled={d.blocked}/> {c.enable}</label></fieldset>
    <div data-continuation-education="">{d.education&&<EducationNotice answers={d.education} language={d.language} onAction={action=>{if(action==='review')actions.review();}}/>}</div>
    <div data-continuation-content="" hidden={!s.enabled}><p>{c.intro}</p><fieldset><div className="study-fields">
      <label>{c.type}<select name="continuation-type" defaultValue={s.type}><option value="college">{c.college}</option><option value="university">{c.university}</option></select></label>
      <label>{c.city}<select name="continuation-city" defaultValue={s.city}><option value="">{c.choose}</option>{d.cities.map(city=><option key={city} value={city}>{city}</option>)}</select></label>
      <div className="study-wide"><label>{c.school}<select name="continuation-school" defaultValue={s.school} disabled={!d.schools.length}><option value="">{c.choose}</option>{d.schools.map(school=><option key={school.id} value={school.id}>{school.title}</option>)}</select></label></div>
      <label>{c.months}<select name="continuation-months" defaultValue={String(s.months)}>{(d.automatic?[s.type==='university'?48:24]:[12,24,36,48,60,72]).map(months=><option key={months} value={months}>{months} {c.unit}</option>)}</select></label>
      <label>{c.start}<input name="continuation-start" type="month" min="2000-01" max="2099-12" defaultValue={s.start} aria-invalid={d.invalid.includes('start')}/></label>
    </div><button type="button" className="btn btn-secondary" data-continuation-april="" onClick={actions.suggest}>{c.suggest}</button><p>{c.calendarNote}</p><p data-continuation-empty="">{d.empty}</p>
      {d.compact?<section className="continuation-costs next-static-panel" hidden><h4 className="next-panel-heading">{c.costs}</h4>{costs}</section>:<details className="continuation-costs"><summary>{c.costs}</summary>{costs}</details>}
    </fieldset><div className="continuation-result" aria-live="polite" hidden={d.compact&&!d.message}>{d.message??(b?.status==='ready'?(d.automatic?`${s.start} → ${b.end} · ${s.months} ${c.unit}. ${d.housingNote}`:<>
      <ol className="continuation-timeline"><li><strong>{c.first}</strong><span>{d.firstStart} → {b.firstBudget.end}</span><b><ReceiptAmount text={amount(b.firstBudget.totalLow,b.firstBudget.total)} language={d.language}/></b></li><li><strong>{c.pause} · {b.gapMonths} {c.unit}</strong><span><ReceiptAmount text={money(b.gapCost)} language={d.language}/></span></li><li><strong>{c.second} · {b.name}</strong><span>{s.start} → {b.end}</span><b><ReceiptAmount text={amount(b.secondLow,b.second)} language={d.language}/></b></li></ol>
      <div className="continuation-total"><span>{b.complete?c.total:c.partial}</span><strong><ReceiptAmount text={amount(b.totalLow,b.total)} language={d.language}/></strong></div>{missing.length>0&&<p className="study-missing">{c.missing}: {missing.join(' · ')}</p>}<p>{c.monthBoundary}</p>{b.gapMonths!==0&&<p>{c.gapNote}</p>}
      <details><summary>{c.fees}</summary><p>{c.firstYear}: {b.reference.status==='estimate'?amount(b.reference.low,b.reference.high):c.unknown}</p>{b.hypothetical&&<p>{c.scenario}</p>}<p>{c.feeNote}</p>{d.record&&<><ReceiptSource href={d.record.url}>{c.source}</ReceiptSource><small>{c.checked}: {d.record.checked} · {d.record.edition}</small></>}</details><p>{c.planNote}</p>
    </>):null)}</div>
    <div className={`continuation-requirements${d.compact?' continuation-contact':''}`} hidden={d.compact&&!d.contact}>{d.compact?d.contact&&<>{d.contact.href&&<ReceiptSource href={d.contact.href}>{d.contact.title}</ReceiptSource>}<p>{d.contact.note}</p></>:<><details><summary>{c.requirements}</summary><p>{s.type==='college'?c.collegeAdvice:c.universityAdvice}</p><ol>{c.actions.map((action,index)=><li key={index}>{action}</li>)}</ol><ReceiptSource href={d.official}>{c.official}</ReceiptSource></details>{d.facts&&<InstitutionFacts facts={d.facts}/>}</>}</div>
    </div></>;
}
