import {createElement,useRef,useLayoutEffect} from 'react';
import {accountHousingCopy} from './housing-copy';
import type {AccountHousingPresentation,AccountHousingStep} from './housing-contract';
function RoutePicker({p}:{p:AccountHousingPresentation}){
 const ref=useRef<HTMLSelectElement>(null),c=accountHousingCopy[p.language];
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const change=()=>p.actions.select(node);node.addEventListener('change',change);return()=>node.removeEventListener('change',change);},[p.actions]);
 return <label className="account-field">{c.route}<select ref={ref} data-housing-focus="route" disabled={p.ui.busy} value={p.ui.selected} onChange={()=>{}}>{[{itemKey:'general',title:c.general},...p.routes].map((route,index)=><option key={`${route.itemKey}:${index}`} value={route.itemKey}>{route.title}</option>)}</select></label>;
}
function Check({p,step,main=false}:{p:AccountHousingPresentation;step:AccountHousingStep;main?:boolean}){
 const ref=useRef<HTMLInputElement>(null),c=accountHousingCopy[p.language];
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const change=()=>p.actions.toggle(step,main,node);node.addEventListener('change',change);return()=>node.removeEventListener('change',change);},[p.actions,step,main]);
 return <label className="housing-check"><input ref={ref} type="checkbox" checked={Boolean(step.task?.completed)} disabled={p.ui.busy} data-housing-focus={main?'next':step.key} onChange={event=>p.actions.toggle(step,main,event.currentTarget)}/><span>{main?c.done:p.ports.text(step.title,p.language)}</span></label>;
}
function Guide({p}:{p:AccountHousingPresentation}){
 const ref=useRef<HTMLElement>(null),api=p.ports.guide();
 if(!api)return null;
 return <section ref={ref} className="housing-guide" data-housing-guide-owned="" data-summary-root="">{createElement(api.View,{context:p.guideContext,ports:p.ports.guidePorts,host:()=>ref.current,active:p.guideActive})}</section>;
}
export function HousingPanel({p}:{p:AccountHousingPresentation}){
 const c=accountHousingCopy[p.language],m=p.model,text=(value:string)=>p.ports.text(value,p.language),photo=p.ports.photo(m.city),rail=p.ports.steps(m.steps.map(step=>Boolean(step.task?.completed))),next=m.steps.find(step=>!step.task?.completed),missing=m.steps.filter(step=>!step.task);
 const href=p.route?`personal-route.html?saved=${p.route.metadata.goal}${m.state?'&edit=study':''}#result`:'personal-route.html';
 const link=(label:string,url:string)=><a className="planner-link" href={url} {...(url.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}>{text(label)}</a>;
 const indices=m.state?[['dorm','share','apartment','other'].indexOf(String(m.state.housing))]:m.work?[1,2]:[0,1,2];
 return [
  <article key="context" className="account-panel planner-card housing-context">
   {photo&&<img className="housing-city-image" src={photo.src} alt="" width={photo.width} height={photo.height}/>}<RoutePicker p={p}/>
   {p.route?[<p key="caption" className="planner-muted">{text(c.context)}</p>,<dl key="facts" className="housing-facts"><div><dt>{text(c.city)}</dt><dd>{m.city&&m.city!=='any'?String(p.ports.cityLabel(m.city,p.language)||m.city):c.unknown}</dd></div><div><dt>{text(c.arrival)}</dt><dd>{p.ports.month(m.start)??c.unknown}</dd></div></dl>]:<p className="planner-muted">{text(c.empty)}</p>}
   {link(c.edit,href)}
  </article>,
  <Guide key={`guide:${p.language}:${p.ui.selected}`} p={p}/>,
  <article key="next" className="account-panel planner-card housing-next">
   <p className="planner-muted">{`${c.progress} · ${m.done} / ${m.steps.length}`}</p><progress className="planner-progress" max={m.steps.length} value={m.done} aria-label={c.progress}/>
   {rail&&<div className="account-step-rail" aria-hidden="true">{rail.map((item,index)=><span key={index} data-state={item.state}>{item.label}</span>)}</div>}
   {next?[<span key="kicker" className="account-panel-kicker">{text(c.next)}</span>,<h2 key="title">{text(next.title)}</h2>,<p key="body">{text(next.body)}</p>]:<h2>{text(c.complete)}</h2>}
   {missing.length>0&&<button type="button" className="btn btn-primary" disabled={p.ui.busy} data-housing-focus="add" onClick={event=>p.actions.add(event.currentTarget)}>{text(c.start)}</button>}
   {next?.task&&<Check p={p} step={next} main/>}
   <details data-housing-all="" open={p.ui.expanded} onToggle={event=>p.actions.expanded(event.currentTarget)}><summary>{text(c.all)}</summary>{m.steps.map(step=><div key={step.key} className="housing-step">{step.task?<Check p={p} step={step}/>:<h3>{text(step.title)}</h3>}<p className="planner-muted">{text(step.body)}</p></div>)}</details><p className="planner-scope">{text(c.scope)}</p>
  </article>,
  <article key="tips" className="account-panel planner-card housing-tips"><h2>{text(c.compare)}</h2>
   {p.route?.metadata.goal==='travel'?<p>{text(c.travelHint)}</p>:indices.filter(index=>index>=0).map(index=><details key={index}><summary>{text(c.types[index]!)}</summary><p>{text(c.hints[index]!)}</p></details>)}
   <details><summary>{text(c.costs)}</summary><p>{text(c.costNote)}</p><ul>{c.costList.map(value=><li key={value}>{text(value)}</li>)}</ul>
    {m.state&&[...(['rent','setup'] as const).map(key=>{const amount=m.state![key],label=key==='rent'?c.rent:c.setup,value=amount!==null&&amount!==''&&amount!==undefined&&Number.isFinite(Number(amount))&&Number(amount)>=0?p.ports.money(Number(amount),'JPY'):c.unknown;return <p key={key}>{`${label}: ${value}`}</p>;}),<p key="estimate" className="planner-scope">{text(c.estimate)}</p>]}
   </details>
   <details><summary>{text(c.sources)}</summary><div className="housing-links">{link(c.guide,'move.html#student-life')}{link(c.videos,'videos.html#rent-apartment')}{link(c.official,'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000017.html')}{link(c.student,'https://studyinjapan.go.jp/en/life/accomodation/')}</div></details><p className="planner-scope">{text(c.notice)}</p>
  </article>
 ];
}
