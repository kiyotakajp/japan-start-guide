import {createPortal} from 'react-dom';
import {useLayoutEffect,useRef} from 'react';
import type {StudyCareerFrame} from './study-career-controller';
import {WorkPathPicker} from './WorkPathPicker';
import {WorkRegionPicker} from '../work/WorkRegionPicker';
import {JourneyFlowIcon} from './JourneyNavigation';
import {WorkGuideInline} from './WorkGuide';
import {resultHref} from './ResultIntroduction';

export function StudyCareer({frame:f}:{frame:StudyCareerFrame}) {
 const c=f.config.copy,n=f.config.next,v=f.view,e=f.elements,Tag=f.config.modern?'section':'details',initialOpen=useRef(v.state.enabled);
 useLayoutEffect(()=>{
  const future=e.future,host=e.host;if(!future||!host)return;
  const actions=f.parent.querySelector<HTMLElement>('.route-result-actions');actions?.after(future);
  const continuation=f.parent.querySelector('.study-continuation')?.closest<HTMLElement>('.next-static-panel,details')??f.parent.querySelector<HTMLElement>('.study-continuation');
  const home=continuation?f.parent.ownerDocument.createComment('Career continuation return position'):null;
  if(continuation&&home){continuation.before(home);future.insertBefore(continuation,host);}
  if(!f.config.modern)(host as HTMLDetailsElement).open=initialOpen.current;
  return()=>{
   if(continuation&&home){if(continuation.isConnected&&home.isConnected)home.replaceWith(continuation);else home.remove();}
   if(host.parentElement!==future)future.append(host);
   if(future.parentElement!==f.parent)f.parent.append(future);
  };
 },[f,e]);
 useLayoutEffect(()=>{
  const toggle=e.toggle as HTMLInputElement|null,sector=e.sector as HTMLSelectElement|null;
  if(toggle)toggle.checked=v.state.enabled;if(sector)sector.value=v.state.workSector;
 });
 useLayoutEffect(()=>{
  const host=e.host;if(!host)return;
  const change=(event:Event)=>{if(event.target===e.toggle)f.actions.toggle();else if(event.target===e.sector)f.actions.sector();};host.addEventListener('change',change);return()=>host.removeEventListener('change',change);
 },[f,e]);
 const link=(href:string,title:string)=><a href={resultHref(href,false)??undefined} target="_blank" rel="noopener noreferrer">{title}</a>;
 return createPortal(<section ref={f.attach.future} className={v.futureClasses.join(' ')} data-flow-at={f.config.journey?'2 3':'2'} hidden={!v.chosen} data-study-career-owned="" data-summary-root="">
  {!f.config.modern&&<><h3 data-study-career-owned="" data-flow-at={f.config.journey?'2':undefined} className={f.config.journey?(v.stage!==2?'flow-off':''):undefined}>{n.title}</h3><p data-study-career-owned="" data-flow-at={f.config.journey?'2':undefined} className={f.config.journey?(v.stage!==2?'flow-off':''):undefined}>{n.hint}</p></>}
  <Tag ref={f.attach.host} className={v.hostClasses.join(' ')} id="study-career" data-flow-at={f.config.modern?'3':'2'} hidden={!v.chosen} data-study-career-owned="" data-summary-root="">
   {f.config.modern?<h3 className="next-panel-heading"><JourneyFlowIcon kind="work"/>{n.career}</h3>:<summary>{n.career}</summary>}
   <div className="study-career-body"><label className="career-toggle"><input ref={f.attach.toggle} type="checkbox" data-career-enabled="" disabled={v.busy||!v.chosen}/><span>{c.enable}</span></label><p>{c.intro}</p>
    <div className="career-content" hidden={!v.state.enabled}><p className="career-after">{v.after}</p>
     {!f.config.modern&&<details ref={f.attach.choices} className="career-choices" open={v.choiceOpen} onToggle={event=>f.actions.inspect('choice',event.currentTarget.open)}><summary ref={f.attach.choiceSummary}>{v.choiceTitle}</summary><div className="quiz-options work-explorer" data-career-choices="" role="group" aria-label={c.choice} data-work-choices-root=""><WorkPathPicker data={f.config.choices} value={v.state.workTarget} language={f.config.language} compact disabled={v.busy} onChoose={f.actions.choose}/></div></details>}
     <label hidden={v.state.workTarget!=='ssw'}>{c.field}<select ref={f.attach.sector} data-work-sector="" disabled={v.busy}>{f.config.sectorOptions.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>
     <p className="work-note" hidden={v.state.workTarget!=='ssw'}>{n.sector}</p>
     <div ref={f.attach.regions} className="career-region-host" data-work-regions-root="">{v.regions&&<WorkRegionPicker {...v.regions}/>}</div>
     {!f.config.modern&&<><details className="career-context"><summary>{f.config.contextTitle}</summary><p>{c.timing}</p><p className="work-note">{c.planned}</p><p className="work-caution" hidden={!v.languageOnly}>{c.languageOnly}</p><p className="work-note">{f.config.budgetNote}</p><p>{c.changeStatus}</p><div className="work-links">{link(f.config.sources.employment,c.sources)}{link(f.config.sources.status,c.statusSource)}</div><p className="work-note">{c.partTime}{' '}{link(f.config.sources.baito,'JASSO')}</p></details>
      <details ref={f.attach.guideDetails} className="career-guide-details" open={v.guideOpen} onToggle={event=>f.actions.inspect('guide',event.currentTarget.open)}><summary>{n.details}</summary><div ref={f.attach.guide}>{v.guideData&&<WorkGuideInline key={v.guideKey} data={v.guideData} disabled={v.busy} onChange={f.actions.guide}/>}</div></details></>}
    </div>
   </div>
  </Tag>
 </section>,f.parent);
}
