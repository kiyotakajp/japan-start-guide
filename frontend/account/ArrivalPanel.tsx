import type {ReactNode} from 'react';
import {useRef} from 'react';
import {readVisitorText} from '../visitor/ReadVisitorText';
import {visitorReadingText} from '../visitor/readings';
import type {ArrivalPresentation,ArrivalField} from './arrival-contract';

function Link({href,className,children}:{href:string;className?:string;children:ReactNode}){
  return <a href={href} className={className} {...(/^https:/.test(href)?{target:'_blank',rel:'noopener noreferrer'}:{})}>{children}</a>;
}
/** The actual account-backed arrival UI. No HTML strings, ledger calculations,
 * request/cache owner or second checklist lives inside this view. */
export function ArrivalPanel(p:ArrivalPresentation){
  const {copy:c,model,state,actions:a,pending}=p;
  const button=(text:string,key:string,run:(source:HTMLButtonElement)=>void,className='btn btn-secondary')=>
    <button type="button" className={className} data-arrival-focus={key} disabled={pending} onClick={event=>run(event.currentTarget)}>{text}</button>;
  const hero=<div className={`arrival-hero ${state.enabled?'is-arrived':''}`}><div>
    <span className="arrival-kicker">{state.enabled?'WELCOME TO JAPAN':'YOUR NEXT CHAPTER'}</span>
    <h2>{state.enabled?c.welcome:c.startTitle}</h2><p>{model?state.enabled?c.intro:c.startHint:c.noRoute}</p>
  </div>{model?button(state.enabled?c.disable:c.enable,'mode',a.mode,state.enabled?'btn btn-secondary':'btn btn-primary'):<Link href="personal-route.html" className="btn btn-primary">{c.create}</Link>}</div>;
  if(!model)return hero;
  const done=model.steps.filter(step=>step.task?.completed).length,progress=c.progress.replace('{done}',String(done)).replace('{total}',String(model.steps.length));
  let include:HTMLInputElement|null=null;
  return <>{hero}{p.notice&&<div className="arrival-feedback" role={p.notice.error?'alert':'status'}>{c[p.notice.key]}{p.notice.key==='conflict'&&button(c.reload,'reload',a.reload)}</div>}
    {state.enabled&&<>
      <div className="arrival-route-bar arrival-card"><label className="account-field"><span>{c.choose}</span>
        <select data-arrival-focus="route" value={model.route.itemKey??''} disabled={pending} onChange={event=>a.select(event.currentTarget)}>{p.routes.map(route=><option key={route.id} value={route.itemKey}>{visitorReadingText(route.title,p.language)}</option>)}</select>
      </label><div><small>{c.city}</small><strong>{readVisitorText(model.city,p.language)}</strong></div>
        {model.schoolName&&<div><small>{c.school}</small><strong>{readVisitorText(model.schoolName,p.language)}</strong>{model.schoolUrl&&<Link href={model.schoolUrl}>{c.official}</Link>}<small>{c.schoolHint}</small>{p.neighborhood&&button(p.neighborhood,'neighborhood',a.neighborhood,'btn btn-secondary account-neighborhood-entry')}</div>}
      </div>
      <div className="arrival-columns"><div className="arrival-main"><section className="arrival-card arrival-tasks"><h3>{c.tasks}</h3><p className="arrival-progress-text">{progress}</p>
        <progress max={model.steps.length} value={done} aria-label={progress}/>
        {(['first','next'] as const).map(group=><TaskGroup key={group} group={group} presentation={p}/>)}
        <p className="arrival-muted">{c.taskHint}</p>
        {model.steps.some(step=>!step.task)&&button(model.steps.some(step=>step.task)?c.restore:c.add,'add-tasks',a.add,'btn btn-primary')}
        {button(c.openTasks,'all-tasks',a.tasks,'planner-link')}
        {model.route.metadata?.goal!=='travel'&&<div className="arrival-legal"><p>{c.legal}</p><Link href={p.sources.isa}>{c.guidance}</Link></div>}
      </section></div><aside className="arrival-side"><section className="arrival-card arrival-help"><h3>{c.help}</h3>
        {p.contacts.map(item=><Link key={item.number} href={`tel:${item.number}`} className="arrival-contact"><span>{item.title}</span><strong>{item.number}</strong></Link>)}
        <p className="arrival-muted">{c.hotlineHint}</p><Link href={p.sources.jnto} className="arrival-source">{c.checked}</Link>
      </section><section className="arrival-card"><h3>{c.guides}</h3>{p.guides.map(item=><Link key={item.href} href={item.href} className="arrival-guide">{`${item.title} →`}</Link>)}</section></aside></div>
      <ArrivalDetails key={p.formKey} presentation={p}/>
      <section className="arrival-card arrival-offline"><h3>{c.offline}</h3><p>{c.offlineHint}</p><label className="arrival-task"><input key={p.offlineKey} type="checkbox" id="arrivalIncludePrivate" ref={node=>{include=node;}} disabled={pending}/><span>{c.includePrivate}</span></label>
        {button(c.download,'download',source=>a.download(source,include?.checked===true),'btn btn-primary')}<p className="arrival-muted">{c.offlinePrivacy}</p>
      </section>
    </>}
  </>;
}
function ArrivalDetails({presentation:p}:{presentation:ArrivalPresentation}){
  // Native editing buffers belong to these uncontrolled inputs. A locale or
  // task refresh must not rewrite their defaults; explicit save/reload changes
  // formKey and supplies the new confirmed values.
  const initial=useRef({...p.values}).current,c=p.copy,a=p.actions;
  const fields:readonly (readonly [ArrivalField,number|null])[]=[['arrivalDate',null],['accommodationAddress',400],['schoolAddress',400],['contactNote',600]];
  return <form className="arrival-details arrival-card" onSubmitCapture={event=>{event.preventDefault();a.submit(event.currentTarget);}}><h3>{c.details}</h3><p className="arrival-muted">{c.privacy}</p>
    <div className="arrival-fields">{fields.filter(([name])=>name!=='schoolAddress'||p.model!.schoolName||p.state.schoolAddress).map(([name,max])=><label key={name} className="account-field"><span>{c[name]}</span>
      {max===null?<input name={name} data-arrival-focus={name} type="date" max={p.today} defaultValue={initial[name]??''} disabled={p.pending} onInputCapture={event=>a.edit(name,event.currentTarget)}/>
        :<textarea name={name} data-arrival-focus={name} maxLength={max} rows={2} defaultValue={initial[name]??''} disabled={p.pending} onInputCapture={event=>a.edit(name,event.currentTarget)}/>}</label>)}</div>
    <button type="submit" className="btn btn-primary" data-arrival-focus="save" disabled={p.pending}>{c.save}</button>
  </form>;
}
function TaskGroup({group,presentation:p}:{group:'first'|'next';presentation:ArrivalPresentation}){
  return <><h4>{p.copy[group]}</h4>{p.model!.steps.filter(step=>step.group===group).map(step=><label key={step.key} className="arrival-task">
    <input type="checkbox" checked={step.task?.completed===true} disabled={p.pending||!step.task} data-arrival-focus={`task-${step.key}`} data-arrival-task={step.key} onChange={event=>p.actions.complete(step.key,event.currentTarget)}/>
    <span>{readVisitorText(step.title,p.language)}{!step.task?<small>{p.copy.missing}</small>:step.task.dueDate?<small>{p.formatDate(step.task.dueDate)}</small>:null}</span>
  </label>)}</>;
}
