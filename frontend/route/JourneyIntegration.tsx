import {createPortal} from 'react-dom';
import {useLayoutEffect} from 'react';
import type {JourneyIntegrationFrame,JourneyIntegrationField} from './journey-integration-controller';
import {resultHref} from './ResultIntroduction';

function LegacyField({field:f,busy,unknown,auto}:{field:JourneyIntegrationField;busy:boolean;unknown:string;auto:string}){
 return <label>{f.label}{f.options?<select ref={f.attach} data-journey-field={`${f.stage}.${f.key}`} disabled={busy}>{f.options.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select>:<input ref={f.attach} data-journey-field={`${f.stage}.${f.key}`} type={f.key==='start'?'month':'number'} min={f.key==='start'?'2000-01':'0'} max={f.key==='start'?'2099-12':'100000000'} step={f.key==='start'?undefined:'1'} inputMode={f.key==='start'?undefined:'numeric'} placeholder={unknown} disabled={busy}/ >}{f.key==='start'&&<small>{auto}</small>}</label>;
}
/** Actual itinerary, study/work explanation and retained legacy fields, all in
 * ResultShell's existing render tree. Modern pages build no unused old editors. */
export function JourneyIntegration({frame:f}:{frame:JourneyIntegrationFrame}){
 const {config:c,view:v,elements:e}=f,copy=c.copy,a=c.answersCopy;
 useLayoutEffect(()=>{
  if(!e.path||!e.legal)return;if(c.modern)c.pathParent.append(e.path);else{c.future.before(e.path);if(e.work)c.future.after(e.work);if(e.second&&c.secondParent)c.secondParent.prepend(e.second);}c.legalParent.prepend(e.legal);
  return()=>{if(e.path&&e.path.parentElement!==c.pathParent)c.pathParent.append(e.path);if(e.legal&&e.legal.parentElement!==c.legalParent)c.legalParent.append(e.legal);if(e.work&&e.work.parentElement!==f.parent)f.parent.append(e.work);if(e.second&&c.secondParent&&e.second.parentElement!==c.secondParent)c.secondParent.append(e.second);};
 },[f,c,e]);
 useLayoutEffect(()=>{
  for(const field of f.fields){const input=field.element;if(!input)continue;const state=v.state[field.stage],value=field.key in state?state[field.key as keyof typeof state]:'';if(input.ownerDocument.activeElement!==input&&(input.value===''||input.checkValidity()))input.value=String(value??'');input.setAttribute('aria-invalid',String(input.value!==''&&!input.checkValidity()));}
 });
 useLayoutEffect(()=>{const change=(event:Event)=>{const field=f.fields.find(field=>field.element===event.target);if(field)f.edit(field);};for(const node of [e.work,e.second])node?.addEventListener('change',change);return()=>{for(const node of [e.work,e.second])node?.removeEventListener('change',change);};},[f,e]);
 const link=(title:string,url:string)=><a href={resultHref(url)??undefined} target="_blank" rel="noopener noreferrer">{title}</a>;
 const date=(value:unknown)=>c.model.month(value)?new Intl.DateTimeFormat(c.language==='jp'?'ja-JP':c.language==='en'?'en-US':'ru-RU',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${value}-01T12:00:00Z`)):a.pending;
 const typeLabel=(type:string|undefined)=>type==='language'?a.language:type==='college'?a.college:type==='university'?a.university:type==='work'?a.work:undefined;
 const legacy=(stage:'second'|'work')=><><div className="study-fields">{f.fields.filter(field=>field.stage===stage).map(field=><LegacyField key={field.key} field={field} busy={v.busy} unknown={copy.unknown} auto={copy.auto}/>)}</div><p className="journey-move" data-journey-move={stage}>{v.moves[stage]}</p><p className="work-note">{copy.note}</p><p className="work-note">{stage==='second'?copy.transitionNote:copy.workNote}</p>{link(copy.sources,'guide.html#rental-help')}</>;
 return <>
  {createPortal(<section ref={f.attach.path} className={v.pathClasses.join(' ')} data-answer-itinerary={c.modern?'':undefined} data-flow-at={c.modern?undefined:'2'} hidden={c.modern?v.pathHidden:undefined} data-journey-integration-owned="" data-summary-root=""><h3>{copy.path}</h3><ol>{c.modern?v.items.map(item=><li key={item.key} data-answer-stage={item.key}><small>{typeLabel(item.type)}</small><strong>{item.type==='work'?c.workLabel((c.getAnswers().careerPlan as {regions?:unknown}|null|undefined)?.regions,c.language)||a.work:item.title}</strong><span>{`${a.city}: ${c.catalogue.cityLabel(item.city,c.language)||a.unknownCity}`}</span>{item.type==='work'?<><span>{`${a.workStart}: ${date(item.start)}`}</span>{item.start&&item.bufferEnd&&<small>{`${a.buffer}: ${date(item.start)} → ${date(item.bufferEnd)} · ${item.months} ${copy.unit}`}</small>}</>:<><span>{`${a.start}: ${date(item.start)}`}</span><span>{`${a.end}: ${date(item.end)} · ${item.months} ${copy.unit}`}</span></>}</li>):v.legacyLines.map((line,index)=><li key={index}><strong>{line.title}</strong><span>{line.context}</span></li>)}</ol>{c.modern&&<p className="journey-answer-note work-note">{a.note}</p>}</section>,c.pathParent)}
  {createPortal(<aside ref={f.attach.legal} className="journey-profession" data-journey-integration-owned="" data-summary-root=""><h4>{copy.profession}</h4><p>{copy.rule}</p><details><summary>{copy.guide}</summary><p>{copy.ruleMore}</p><div className="work-links">{link(copy.guide,'guide.html#visa-work')}{link(copy.afterSchool,'guide.html#after-school')}{link(copy.official,'https://www.moj.go.jp/isa/applications/resources/nyukan_nyukan69.html')}</div><small>{copy.checked}</small></details></aside>,c.legalParent)}
  {!c.modern&&<>{createPortal(<section ref={f.attach.work} className={v.workClasses.join(' ')} data-flow-at="3" hidden={v.workHidden} data-journey-integration-owned="" data-summary-root=""><p className="journey-period">{v.summary}</p><h3>{copy.work}</h3>{legacy('work')}</section>,f.parent)}{c.secondParent&&createPortal(<section ref={f.attach.second} className="journey-home" hidden={v.secondHidden} data-journey-integration-owned="" data-summary-root=""><h4>{copy.second}</h4>{legacy('second')}</section>,c.secondParent)}</>}
 </>;
}
