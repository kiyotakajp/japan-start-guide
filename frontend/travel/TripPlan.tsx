import {Fragment,useLayoutEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import type {TripPlanFrame,TripFieldView} from './trip-plan-owner';
import {TripPlanSummaryContent} from './TripPlanSummary';
import {ResultSummary,resultCopy} from '../route/result-summary';
import {useRouteVisitor,RouteText,RoutePriceAction} from '../route/RouteVisitorText';
function Field({field:f,epoch}:{field:TripFieldView;epoch:number}){
 const ref=useRef<HTMLInputElement|HTMLSelectElement|null>(null);
 useLayoutEffect(()=>{if(ref.current&&ref.current.value!==f.value)ref.current.value=f.value;},[f.value,epoch]);
 const attach=(node:HTMLInputElement|HTMLSelectElement|null)=>{ref.current=node;f.attach(node);};
 return <label className={`trip-field${f.key==='routeId'?' trip-wide':''}`} hidden={f.hidden||undefined}><span>{f.label}</span>{f.type==='select'?<select ref={attach} name={f.key} id={`journey-${f.key}`} disabled={f.disabled} aria-invalid={f.invalid?'true':undefined}>{f.options.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select>:<input ref={attach} name={f.key} id={`journey-${f.key}`} type={f.type} min={f.min} max={f.max} step={f.type==='number'?'1':undefined} inputMode={f.type==='number'?'numeric':undefined} disabled={f.disabled} aria-invalid={f.invalid?'true':undefined}/>}</label>;
}
/** Complete two-screen planner, not a native form mounted inside React. */
export function TripPlan({frame:f}:{frame:TripPlanFrame}){
 const {config:{copy:c,language},elements:e}=f,api=useRouteVisitor(f.parent.ownerDocument,f.visitor);
 useLayoutEffect(()=>{f.place();return f.restore;},[e]);useLayoutEffect(f.layout,[f.step,e]);
 const text=(value:string)=><RouteText text={value} language={language} api={api}/>;
 const field=(key:TripFieldView['key'])=><Field field={f.fields.find(field=>field.key===key)!} epoch={f.epoch}/>;
 const route=f.budget.route;
 return createPortal(<section ref={f.attach.section} className="trip-plan" id="trip-plan" data-trip-step={f.step} data-trip-plan-owned="">
  <div className="trip-heading"><img alt="" width={1200} height={800} ref={node=>{if(node)node.decoding='async';}} src={f.image.src} hidden={f.image.hidden}/><div><p className="trip-eyebrow">{text(c.title)}</p><h2 ref={f.attach.title} tabIndex={f.titleFocusable?-1:undefined}>{text(f.title)}</h2><p>{text(f.timing)}</p></div></div>
  <nav className="trip-tabs" aria-label={c.title}>{[c.settings,c.plan].map((label,index)=><button type="button" aria-current={index===f.step?'step':'false'} disabled={f.busy} onClick={()=>f.go(index)} key={index}>{`${index+1}. ${label}`}</button>)}</nav>
  <form className="trip-form" ref={f.attach.form} hidden={f.step===1} noValidate onSubmit={event=>{event.preventDefault();f.go(1);}}><fieldset disabled={f.busy}><legend>{c.settings}</legend><div className="trip-fields">
   {field('city')}{field('routeId')}<p className="trip-note trip-wide">{text(f.routeNote)}</p>{field('start')}{field('end')}<p className="trip-note trip-wide">{text(c.dates)}</p>{field('days')}{field('travelers')}{field('country')}{field('origin')}{field('arrival')}{field('housing')}<p className="trip-note trip-wide" hidden={f.arrivalNoteHidden}>{text(c.arrivalNote)}</p>
  </div><details className="trip-options" ref={f.attach.advanced}><summary>{c.optional}</summary><div className="trip-fields">{f.fields.filter(field=>field.group==='advanced').map(field=><Field key={field.key} field={field} epoch={f.epoch}/>)}<p className="trip-note trip-wide">{text(c.otherNote)}</p><p className="trip-note trip-wide">{text(c.assumptions)}</p></div></details><button className="btn btn-primary" type="submit" disabled={false}>{c.next}</button></fieldset></form>
  <div ref={f.attach.brief} data-summary-root="" hidden={f.step===0}><ResultSummary {...f.summary}/></div>
  <details className="result-details" open={f.step===0}><summary hidden={f.step===0}>{resultCopy[language].costDetails}</summary><div className="trip-estimate">{f.estimateInvalid?<p className="trip-error">{c.invalidField}</p>:<Fragment key={f.revision}><TripPlanSummaryContent data={f.budget} copy={c} language={language} text={value=>text(value)} price={value=><RoutePriceAction text={value} api={api} disabled={f.busy}/>}/>{f.refinements.length>0&&<div className="trip-refinements">{f.refinements.map(item=><button type="button" className="btn btn-secondary" data-trip-refine={item.key} disabled={f.busy} onClick={()=>f.refine(item.key)} key={item.key}>{item.label}</button>)}</div>}</Fragment>}</div></details>
  <div className="trip-itinerary" hidden={f.step===0}><Fragment key={f.revision}>{route&&<><h3>{text(route.title[language])}</h3><details><summary>{c.itinerary}</summary><ol>{route.plan[language].map((item,index)=><li key={index}><strong>{text(item.day)}</strong><p>{text(item.text)}</p></li>)}</ol></details><a className="btn btn-secondary" href={`travel.html?route=${encodeURIComponent(route.id)}#readyRoutes`}>{c.routeLink}</a></>}<details><summary>{c.tasks}</summary><ol>{c.taskList.map((title,index)=><li key={index}>{text(title)}</li>)}</ol></details></Fragment></div>
  <button className="btn btn-secondary" type="button" hidden={f.step===0} onClick={f.print}>{c.print}</button>
 </section>,f.parent,'trip-plan');
}
