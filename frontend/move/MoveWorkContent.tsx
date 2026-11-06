import {useState} from 'react';
import {flushSync} from 'react-dom';
import type {ReactNode} from 'react';
import type {Language} from '../route/languages';
import {WorkGuideEntry} from '../work/WorkGuideEntry';
import {workGuideCopy,workGuideSources} from '../work/guide-copy';
import type {MoveModel} from './model';
import type {WorkPath} from './types';
import {moveWorkText} from './copy';
import {RoutePriceAction} from '../route/RouteVisitorText';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
import {moveRead} from './read';

function WorkExpand({title,extra,words,children}:{title:ReactNode;extra:string;words:(key:string)=>ReactNode;children:ReactNode}){
 const [open,setOpen]=useState(false);
 return <section className={`work-expand-card ${extra}${open?' is-expanded':''}`}>
  <button className="work-expand-card-button" type="button" aria-expanded={open} onClick={()=>flushSync(()=>setOpen(!open))}>
   <span className="work-expand-card-copy"><span className="work-expand-card-title">{title}</span></span>
   <span className="work-expand-open-pill">{words(open?'closeAction':'openAction')}</span>
  </button>
  <div className="work-expand-card-content" hidden={!open}><div className="work-expand-card-inner">{children}</div></div>
 </section>;
}
function WorkCheck({text}:{text:ReactNode}){
 const [done,setDone]=useState(false);
 return <button className={`work-checklist-button${done?' is-done':''}`} type="button" aria-pressed={done} onClick={()=>flushSync(()=>setDone(!done))}><span className="work-check-icon">✓</span>{text}</button>;
}
/** Key the parent by native render revision. An ordinary state update must not
 * reset a user's independent disclosures or their transient work checklist. */
export function MoveWorkContent({model,path,language,visitor=null}:{model:MoveModel;path:WorkPath;language:Language;visitor?:RouteVisitorApi|null}){
 const data=model.getLocalizedWorkPathData(path),glossary=model.getWorkGlossary(path),words=(key:string)=>text(moveWorkText(model,language,key));
 const copy=workGuideCopy[language],target=path==='career'?'company':path;
 const text=(value:string)=>moveRead(value,language,visitor);
 return <>
  <div className="work-detail-warning work-route-entry"><WorkGuideEntry data={{target,heading:copy.heading,note:copy.note,choose:copy.choose,sswLanguage:copy.sswLanguage,foodWarning:copy.foodWarning,source:workGuideSources.food}} read={text}/></div>
  <div className="work-detail-card">
   <div className="work-detail-head"><h3>{text(data.title)}</h3><p>{text(data.lead)}</p></div>
   <div className="work-detail-warning"><strong>{words('important')}</strong><span>{text(data.warning)}</span></div>
   {glossary.terms.length>0&&<details className="simple-term-box work-term-guide term-drawer">
    <summary className="simple-term-summary"><span className="simple-term-icon">🧩</span><h4>{text(glossary.title)}</h4><span className="term-drawer-hint">{words('openAction')}</span></summary>
    <div className="term-drawer-content"><div className="simple-term-grid">{glossary.terms.map(item=><article className="simple-term-item" key={item.term}><span className="simple-term-word">{text(item.term)}</span><p>{text(item.text)}</p></article>)}</div></div>
   </details>}
   {data.salary&&<section className="work-salary-card">
    <div className="work-salary-head"><h4>{text(data.salary.title)}</h4><p>{text(data.salary.note)}</p></div>
    <div className="work-salary-grid">{data.salary.stats.map((item,index)=><article className="work-salary-stat" key={index}><span>{text(item.label)}</span><strong>{text(item.value)}<RoutePriceAction text={item.value} api={visitor} disabled={false}/></strong><p>{text(item.text)}</p></article>)}</div>
    <ul className="work-salary-tips">{data.salary.tips.map((tip,index)=><li key={index}>{text(tip)}</li>)}</ul>
   </section>}
   <div className="work-expand-card-grid">
    {data.sections.map((section,index)=><WorkExpand title={text(section.title)} extra="work-info-card" words={words} key={index}><ul>{section.items.map((item,itemIndex)=><li key={itemIndex}>{text(item)}</li>)}</ul></WorkExpand>)}
    {data.links.length>0&&<WorkExpand title={words('usefulLinks')} extra="work-links work-expand-card-wide" words={words}><div className="work-links-grid">{data.links.map((link,index)=><a className="work-link-button" href={link.url} target="_blank" rel="noopener noreferrer" key={index}>{text(link.label)}</a>)}</div></WorkExpand>}
    <WorkExpand title={words('miniChecklist')} extra="work-checklist work-expand-card-wide" words={words}><p className="work-checklist-note">{words('checklistNote')}</p><div className="work-checklist-items">{data.checklist.map((item,index)=><WorkCheck text={text(item)} key={index}/>)}</div></WorkExpand>
   </div>
  </div>
 </>;
}
