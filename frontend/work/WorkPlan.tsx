import {useLayoutEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import type {WorkPlanFrame,PlanFieldView} from './plan-owner';
import {WorkPlanSummary} from './WorkPlanSummary';
import {WorkReadiness} from './WorkReadiness';
import {WorkRegionPicker} from './WorkRegionPicker';
import {ResultSummary,resultCopy} from '../route/result-summary';
import {GuideLinks} from '../guide/GuideLinks';
import {useRouteVisitor,RouteText,RoutePriceAction} from '../route/RouteVisitorText';

/** Native change commits once. JSX owns the input/attributes, and this ref
 * preserves the original property-only value semantics and uncommitted drafts. */
function Field({field:f,epoch}:{field:PlanFieldView;epoch:number}){
  const ref=useRef<HTMLInputElement|HTMLSelectElement|null>(null);
  useLayoutEffect(()=>{if(ref.current&&ref.current.value!==f.value)ref.current.value=f.value;},[f.value,epoch]);
  const attach=(node:HTMLInputElement|HTMLSelectElement|null)=>{ref.current=node;f.attach(node);};
  return <label className="trip-field"><span>{f.label}</span>{f.type==='select'?<select ref={attach} name={f.key} id={`work-plan-${f.key}`} disabled={f.disabled} aria-invalid={f.invalid?'true':undefined}>
    {f.options?.map(([value,label])=><option value={value} key={value}>{label}</option>)}
  </select>:<input ref={attach} name={f.key} id={`work-plan-${f.key}`} type={f.type} min={f.type==='month'?'2000-01':'0'} max={f.type==='month'?'2099-12':'100000000'} step={f.type==='number'?'1':undefined} inputMode={f.type==='number'?'numeric':undefined} disabled={f.disabled} aria-invalid={f.invalid?'true':undefined}/>}</label>;
}

/** The whole production work-plan scaffold belongs to the existing result tree.
 * Other typed owners lend only complete movable targets with return positions. */
export function WorkPlan({frame:f}:{frame:WorkPlanFrame}){
  const {config:{copy:c,help,language,models,answers},elements:e}=f,api=useRouteVisitor(f.parent.ownerDocument,f.visitor);
  useLayoutEffect(()=>{f.place();return f.restore;},[e]);
  const text=(value:string)=><RouteText text={value} language={language} api={api}/>;
  const fields=(group:PlanFieldView['group'])=>f.fields.filter(field=>field.group===group).map(field=><Field key={field.key} field={field} epoch={f.epoch}/>);
  const summary=<WorkPlanSummary data={f.budget} copy={c} language={language} text={value=>text(value)} price={value=><RoutePriceAction text={value} api={api} disabled={f.busy}/>}/>;
  const refinements=f.refinements.length>0&&<div className="trip-refinements" aria-label={help.costs}>{f.refinements.map(field=><button type="button" className="btn btn-secondary" data-work-refine={field.key} disabled={f.busy} onClick={()=>f.refine(field.key)} key={field.key}>{`${help.revise}: ${field.baseLabel}`}</button>)}</div>;
  const housingManual=f.fields.find(field=>field.key==='housingMode')?.value==='manual';
  const rents=models.JSGHousingData.cities.flatMap(city=>models.JSGHousingData.get(city).examples).filter(item=>item.type==='apartment'&&item.high!==null).map(item=>({...item,high:item.high!,area:item.area[({ru:0,en:1,jp:2} as const)[language]]}));
  return createPortal(<section ref={f.attach.section} className="work-plan" id="work-plan" data-work-step={f.step} data-work-plan-owned="" data-summary-root="">
    <div className="trip-heading"><img alt="" width={1200} height={800} ref={node=>{if(node)node.decoding='async';}} src={f.image.src} hidden={f.image.hidden}/><div>
      <p className="trip-eyebrow">{text(c.title)}</p><h2 ref={f.attach.title} tabIndex={-1}>{text(models.JSGWorkExplorer.pathLabel(answers.workTarget,language))}</h2><p>{text(f.destination)}</p>
    </div></div>
    <nav className="trip-tabs" aria-label={c.title}>{c.tabs.map((label,index)=><button type="button" aria-current={index===f.step?'step':'false'} disabled={f.busy} onClick={()=>f.go(index)} key={index}>{`${index+1}. ${label}`}</button>)}</nav>
    <p className="trip-error" role="alert" hidden={!f.alert}>{f.alertText}</p>
    <div className="work-plan-screen" hidden={f.step!==0}>
      <div data-work-regions-root=""><WorkRegionPicker language={language} value={f.picker.value} city={f.picker.city} profile={answers} rents={rents} disabled={f.busy} lockAll onChange={f.picker.onChange} onPick={f.picker.onPick}/></div>
      <details className="work-plan-fold"><summary>{help.answers}</summary><dl className="work-plan-profile">{f.profile.map((item,index)=><div key={index}><dt>{item.label}</dt><dd>{text(item.value)}</dd></div>)}</dl></details>
      <section ref={f.attach.readiness} className="work-readiness" data-summary-root="" data-work-readiness-root=""><WorkReadiness host={f.parent} data={{language,copy:help,items:f.readiness.items}} disabled={f.busy} onOpen={f.readinessOpen}/></section>
      <details ref={f.attach.language} className="work-plan-fold" hidden={f.languageHidden}><summary>{help.language}</summary></details>
      {f.cautions.map((value,index)=><p className="work-caution" key={index}>{text(value)}</p>)}
      <details ref={f.attach.guide} className="work-plan-fold" open={answers.workTarget==='undecided'}><summary>{help.guide}</summary></details>
      <button type="button" className="btn btn-primary" disabled={f.busy} onClick={()=>f.go(1)}>{c.next}</button>
    </div>
    <div className="work-plan-screen" hidden={f.step!==1}><div className="work-plan-costs">
      <form className="trip-form" ref={f.attach.form} noValidate onSubmit={event=>{event.preventDefault();f.go(2);}}><fieldset disabled={f.busy}><legend>{c.tabs[1]}</legend>
        <div className="trip-fields">{fields('main')}<div className="trip-fields trip-wide" hidden={!housingManual}>{fields('housing')}</div>{fields('extra')}<p className="trip-note trip-wide">{text(c.missingNote)}</p></div>
        <details className="trip-options" ref={f.attach.advanced}><summary>{c.amounts}</summary><div className="trip-fields">{fields('advanced')}<p className="trip-note trip-wide">{text(c.assumptions)}</p></div></details>
        <button className="btn btn-primary" type="submit" disabled={f.busy}>{c.finish}</button>
      </fieldset></form>
      <div>{f.estimateInvalid?<p className="trip-error">{c.invalid}</p>:<>{summary}{refinements}</>}</div>
    </div></div>
    <div className="work-plan-screen" hidden={f.step!==2}>
      <div ref={f.attach.save} data-summary-root=""><ResultSummary {...f.summary}/></div>
      <div data-summary-root=""><GuideLinks language={language} kind="work"/></div>
      <details className="result-details"><summary>{help.next}</summary><div className="work-plan-next"><h3>{help.next}</h3><strong>{text(f.readiness.first.title)}</strong><p>{text(f.readiness.first.body)}</p><button className="btn btn-secondary" type="button" data-work-first={f.readiness.first.target} disabled={f.busy} onClick={()=>f.readinessOpen(f.readiness.first.target)}>{help.open}</button></div></details>
      {answers.workTarget==='baito'&&<><p className="trip-note">{text(c.baito)}</p><a href="move.html#study" className="btn btn-secondary">{c.study}</a></>}
      <details className="result-details"><summary>{resultCopy[language].costDetails}</summary><div>{summary}{refinements}</div><button type="button" className="btn btn-primary" disabled={f.busy} onClick={()=>f.go(1)}>{c.edit}</button></details>
      <details className="result-details"><summary>{c.preparation}</summary><ol>{f.tasks.map(task=><li key={task.itemKey}>{text(task.title)}</li>)}</ol></details>
      <div ref={f.attach.resources}/>
    </div>
  </section>,f.parent,'work-plan');
}
