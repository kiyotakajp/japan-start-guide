import { createPortal } from 'react-dom';
import type {Ref} from 'react';
import { SidebarSaveControls } from './SaveControls';
import type { ResultSaveView } from './ResultShell';
import { journeyNavigationView } from './journey-navigation';
import type { JourneyChoice, JourneyIcon, JourneyNavigationData, JourneyNavigationSlots } from './journey-navigation';

const paths:Record<JourneyIcon,string>={study:'M2 9 12 4l10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6M22 9v8',work:'M8 7V4h8v3M3 7h18v13H3V7Zm0 5c6 3 12 3 18 0M10 13v3h4v-3',book:'M12 5c-3-2-7-2-10-1v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1Zm0 0v15',school:'M5 3h14v18H5V3Zm4 4h6M9 11h6M9 15h6M9 19h6',home:'m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9',flag:'M5 22V3c5-3 9 3 14 0v10c-5 3-9-3-14 0',route:'M5 4h14v16H5V4Zm3 4h8M8 12h5M8 16h8'};
function Icon({kind,elementRef}:{kind:JourneyIcon;elementRef?:Ref<SVGSVGElement>}){return <svg ref={elementRef} className="next-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]}/></svg>;}
export const JourneyFlowIcon=Icon;
const guides={ru:{title:'Полезное о работе',links:['Рабочие статусы и требования','Варианты после учёбы','Где искать работу в Японии']},en:{title:'Work guides',links:['Work statuses and requirements','Options after study','Where to find work in Japan']},jp:{title:'就職ガイド',links:['就労資格と条件','卒業後の選択肢','日本での仕事の探し方']}} as const;
export interface JourneyNavigationProps { slots:JourneyNavigationSlots; data:JourneyNavigationData; disabled:boolean; save:ResultSaveView; onChoose:(choice:JourneyChoice)=>void; onAdvance:()=>void; onSave:()=>void }
/** All seven movable targets belong to the existing result render tree. */
export function JourneyNavigation({slots,data:d,disabled,save,onChoose,onAdvance,onSave}:JourneyNavigationProps){
  const c=d.copy,view=journeyNavigationView(d),guide=guides[d.language];
  const choose=(kind:JourneyChoice)=>{if(!disabled)onChoose(kind);};
  const choice=(kind:JourneyChoice)=><button type="button" className="next-choice" data-next-choice={kind} hidden={kind==='study'&&!d.eligible} disabled={disabled} aria-pressed={kind==='study'?d.studyEnabled:d.careerEnabled} onClick={()=>choose(kind)}><Icon kind={kind}/><span>{c[kind]}</span></button>;
  return <>
    {createPortal(d.pages.study,slots.heading,'journey-heading')}
    {createPortal(d.pages.studyHint,slots.hint,'journey-hint')}
    {createPortal(<>{choice('study')}<a className="next-choice" href="guide.html#after-school" target="_blank" rel="noopener noreferrer"><Icon kind="book"/><span>{c.other}</span></a></>,slots.choices,'journey-choices')}
    {createPortal(choice('work'),slots.workChoice,'journey-work-choice')}
    {createPortal(d.eligible?null:d.pages.studyEmpty,slots.empty,'journey-empty')}
    {createPortal(<><h3><Icon kind="route"/>{c.route}</h3><p className="next-route-note">{c.draft}</p><ol className="next-timeline">{view.rows.map(row=><li key={row.key} data-next-route={row.key} aria-current={view.current===row.key?'step':undefined}><span className="next-route-symbol"><Icon kind={row.icon}/></span><div><strong>{row.heading}{row.key==='first'&&d.stages.some(item=>item.key==='first')&&<small className="next-selected">{c.selected}</small>}</strong>{view.current===row.key&&<small className="next-current-label">{d.currentLabel}</small>}{row.description&&<span>{row.description}</span>}{row.detail&&<small>{row.detail}</small>}</div></li>)}</ol>
      <button type="button" className="btn btn-primary next-continue" data-next-continue="" disabled={disabled} onClick={()=>{if(!disabled)onAdvance();}}>{d.next}</button>
      <div data-save-controls-root="" style={{display:'contents'}}><SidebarSaveControls state={save.state} data={save.data} copy={c} onSave={onSave}/></div>
    </>,slots.panel,'journey-panel')}
    {createPortal(<nav className="next-work-links" aria-label={guide.title}>{(['visa-work','after-school','job-search'] as const).map((id,index)=><a key={id} href={`guide.html#${id}`} target="_blank" rel="noopener noreferrer">{guide.links[index]} ↗</a>)}</nav>,slots.guides,'journey-guides')}
  </>;
}
