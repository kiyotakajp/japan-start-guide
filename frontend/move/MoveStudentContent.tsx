import type {Language} from '../route/languages';
import type {MoveModel} from './model';
import type {StudentTab} from './types';
import {moveStudentText} from './copy';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
import {moveRead} from './read';

export function MoveStudentContent({model,language,tab,visitor=null}:{model:MoveModel;language:Language;tab:StudentTab;visitor?:RouteVisitorApi|null}){
 const data=model.editorial.studentLifeDataByLang[language][tab],words=(key:string)=>text(moveStudentText(model,language,key));
 const text=(value:string)=>moveRead(value,language,visitor);
 return <article className="student-life-panel">
  <div className="student-life-panel-header"><span className="student-life-emoji">{data.emoji}</span><div><h2>{text(data.title)}</h2><p>{text(data.lead)}</p></div></div>
  <div className="student-life-alert"><strong>{text(data.warningTitle)}</strong><p>{text(data.warningText)}</p></div>
  <div className="student-life-layout">
   <div className="student-life-checklist"><h3>{words('stepsTitle')}</h3><ol>{data.steps.map((step,index)=><li key={index}>{text(step)}</li>)}</ol></div>
   <div className="student-life-details">{data.cards.map((card,index)=><details className="student-life-detail" open key={index}><summary>{text(card.title)}</summary><p>{text(card.text)}</p><ul>{card.bullets.map((bullet,bulletIndex)=><li key={bulletIndex}>{text(bullet)}</li>)}</ul></details>)}</div>
  </div>
  {data.links.length>0&&<div className="student-life-links"><h3>{words('linksTitle')}</h3><div>{data.links.map((link,index)=><a href={link.url} target="_blank" rel="noopener noreferrer" key={index}>{text(link.label)} ↗</a>)}</div></div>}
 </article>;
}

/** The full checklist and the four-item preview share these IDs and the same
 * controller/storage owner; neither view creates a second persisted state. */
export function MoveArrivalChecklist({model,language,done,onToggle,onReset,visitor=null}:{model:MoveModel;language:Language;done:readonly unknown[];onToggle:(id:string,checked:boolean)=>void;onReset:()=>void;visitor?:RouteVisitorApi|null}){
 const items=model.editorial.arrivalChecklistDataByLang[language],count=items.filter(item=>done.includes(item.id)).length;
 const text=(value:string)=>moveRead(value,language,visitor),words=(key:string)=>text(moveStudentText(model,language,key));
 return <div className="arrival-checklist-card">
  <div className="arrival-checklist-head"><div><p className="arrival-checklist-kicker">{words('arrivalChecklistProgress')}</p><h3>{words('arrivalChecklistTitle')}</h3><p>{words('arrivalChecklistText')}</p></div><div className="arrival-checklist-score"><strong data-arrival-progress-count="">{count}/{items.length}</strong><span>{words('arrivalChecklistProgress')}</span></div></div>
  <div className="arrival-checklist-progress" aria-hidden="true"><span data-arrival-progress-bar="" style={{width:`${items.length?Math.round(count/items.length*100):0}%`}}/></div>
  <div className="arrival-checklist-grid">{items.map(item=><label className={`arrival-checklist-item${done.includes(item.id)?' checked':''}`} key={item.id}><input type="checkbox" data-arrival-check={item.id} checked={done.includes(item.id)} onChange={event=>onToggle(item.id,event.currentTarget.checked)}/><span className="arrival-checklist-mark" aria-hidden="true"/><span className="arrival-checklist-copy"><strong>{text(item.title)}</strong><small>{text(item.text)}</small></span></label>)}</div>
  <div className="arrival-checklist-footer"><span>{words('arrivalChecklistHint')}</span><button type="button" data-arrival-reset="" onClick={onReset}>{words('arrivalChecklistReset')}</button></div>
 </div>;
}
