import {createPortal} from 'react-dom';
import {useLayoutEffect,useRef} from 'react';
import type {SchoolInquiryController} from './school-inquiry-controller';

export interface SchoolInquiryTargets {section:HTMLElement;budget:HTMLElement}
/** The existing study root owns the entire details/formless letter UI. Only its
 * outer target may be relocated by the retained flow layout. */
export function SchoolInquiry({controller,targets}:{controller:SchoolInquiryController;targets:SchoolInquiryTargets}) {
 const ref=useRef<HTMLDetailsElement>(null),select=useRef<HTMLSelectElement>(null),view=controller.snapshot(),c=view.copy;
 useLayoutEffect(()=>{
  const node=ref.current;if(!node)return;
  controller.attach(node);targets.budget.after(node);
  return()=>{controller.attach(null);if(node.parentElement!==targets.section)targets.section.append(node);};
 },[controller,targets]);
 useLayoutEffect(()=>{if(view.hidden&&ref.current)ref.current.open=false;},[view.hidden]);
 useLayoutEffect(()=>{
  const node=select.current;if(!node)return;
  const change=()=>{controller.language(node.value);};
  node.addEventListener('change',change);return()=>node.removeEventListener('change',change);
 },[controller]);
 return createPortal(<details ref={ref} className="school-inquiry" id="school-inquiry" hidden={view.hidden} data-school-inquiry-owned="" data-summary-root="">
  <summary>{c.title}</summary><p>{c.intro}</p>
  <label>{c.language}<select ref={select} aria-label={c.language} value={view.language} onChange={event=>controller.language(event.currentTarget.value)}>
   <option value="en">English</option><option value="jp">日本語</option><option value="ru">{view.uiLanguage==='ru'?'Русский':view.uiLanguage==='jp'?'ロシア語':'Russian'}</option>
  </select></label>
  <label>{c.combined}<textarea readOnly rows={14} spellCheck={false} lang={view.letterLanguage} value={view.value}/></label>
  <div className="school-inquiry-actions"><button type="button" className="btn btn-primary" disabled={view.disabled} onClick={()=>{void controller.copy();}}>{c.copy}</button><a className="btn btn-secondary" target="_blank" rel="noopener noreferrer" href={view.href??undefined} hidden={view.linkHidden}>{c.website}</a></div>
  <p role="status">{view.status}</p><p>{c.note}</p>
 </details>,targets.section);
}
