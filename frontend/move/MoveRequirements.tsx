import {useState} from 'react';
import {flushSync} from 'react-dom';
import type {MoveModel} from './model';
import type {InstitutionType} from './types';
import type {Language} from '../route/languages';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
import {moveRead} from './read';

export function MoveRequirements({model,type,language='ru',visitor=null}:{model:MoveModel;type:InstitutionType;language?:Language;visitor?:RouteVisitorApi|null}){
 const [open,setOpen]=useState(false),[selected,setSelected]=useState(0),[interacted,setInteracted]=useState(false);
 const requirements=model.getLocalizedRequirements(type),glossary=model.getStudyGlossary(type),text=(value:string|null|undefined)=>moveRead(value,language,visitor),t=(key:string)=>text(model.t(key));
 const item=requirements.items[selected]??requirements.items[0],info=item===undefined?model.getRequirementInfo(undefined):model.getRequirementInfo(item);
 return <>
  <button id="requirementsToggleBtn" className={`requirements-toggle-btn${open?' active':''}`} type="button" aria-expanded={open} onClick={()=>flushSync(()=>setOpen(!open))}>
   <div className="requirements-toggle-main"><span className="requirements-toggle-icon">📄</span><div className="requirements-toggle-copy"><span className="requirements-toggle-kicker">{t('requirementsBadge')}</span><strong>{text(model.getInstitutionTypeLabel(type))}</strong></div></div>
   <span id="requirementsToggleState" className="requirements-toggle-state">{t(open?'requirementsCloseBtn':'requirementsOpenBtn')}</span>
  </button>
  <div id="requirementsToggleContent" className={`requirements-toggle-content${open?'':' hidden-content'}`}>
   <div className="requirements-header"><h3>{t('requirementsBadge')}: {text(model.getInstitutionTypeLabel(type))}</h3><p className="section-text">{t('requirementsText')}</p></div>
   {glossary.terms.length>0&&<section className="simple-term-box study-term-guide"><div className="simple-term-head"><span className="simple-term-icon">🧩</span><h4>{text(glossary.title)}</h4></div><div className="simple-term-grid">{glossary.terms.map((term,index)=><article className="simple-term-item" key={index}><span className="simple-term-word">{text(term.term)}</span><p>{text(term.text)}</p></article>)}</div></section>}
   <div className="requirements-grid">
    <div className="requirements-list"><h4>{t('requirementsMainList')}</h4><div className="requirement-buttons">{requirements.items.map((value,index)=><button className={`requirement-button${index===selected?' active':interacted?'':' '}`} type="button" data-requirement-index={index} onClick={()=>flushSync(()=>{setSelected(index);setInteracted(true);})} key={index}><span>{index+1}</span>{text(model.getLocalizedRequirementTitle(value))}</button>)}</div></div>
    <div id="requirementDetailWrap"><div className="requirement-detail-card"><h4>{text(info.title)}</h4><p>{text(info.description)}</p><ul>{info.bullets.map((bullet,index)=><li key={index}>{text(bullet)}</li>)}</ul></div></div>
   </div>
   <div className="requirements-summary-grid"><div className="requirements-note"><h4>{t('requirementsLanguageTitle')}</h4><p>{text(requirements.language)}</p></div><div className="requirements-note"><h4>{t('requirementsMoneyTitle')}</h4><p>{text(requirements.money)}</p></div></div>
  </div>
 </>;
}
