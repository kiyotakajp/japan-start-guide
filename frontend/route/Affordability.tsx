import {useLayoutEffect} from 'react';
import type {AffordabilityFrame} from './affordability-controller';
import {resultHref} from './ResultIntroduction';
import {useRouteVisitor,RouteText,RoutePrice} from './RouteVisitorText';
/** Native event delegation also works when the complete JSX section is moved
 * from its borrowed holder into the overview. There is no second React root. */
export function Affordability({frame:f}:{frame:AffordabilityFrame}){
 const {view:v,config:{copy:c},elements:e}=f;
 const api=useRouteVisitor(f.parent.ownerDocument,f.config.visitor),text=(value:string|undefined)=><RouteText text={value} language={f.config.language} api={api}/>;
 useLayoutEffect(()=>{
  const section=e.section;if(!section)return;
  const click=(event:Event)=>{const button=(event.target as Element|null)?.closest('button');if(!button||!section.contains(button))return;if(button.classList.contains('afford-toggle'))f.actions.toggle();else if(button.classList.contains('afford-review')){const kind=button.closest<HTMLElement>('[data-afford-kind]')?.dataset.affordKind;if(kind==='same'||kind==='city'||kind==='later')f.actions.inspect(kind);}else if(button.closest('.afford-confirm')){if(button.classList.contains('btn-primary'))f.actions.confirm();else if(button.classList.contains('btn-secondary'))f.actions.cancel();}};
  const key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&(event.target as Element|null)?.closest('.afford-confirm')){event.preventDefault();f.actions.cancel();}};
  section.addEventListener('click',click);section.addEventListener('keydown',key);
  return()=>{section.removeEventListener('click',click);section.removeEventListener('keydown',key);if(section.parentElement!==f.parent)f.parent.append(section);};
 },[f,e]);
 useLayoutEffect(()=>{if(v.review&&e.review){e.review.focus();e.review.scrollIntoView({block:'nearest',behavior:'auto'});}},[v.review,e]);
 return <section ref={f.attach.section} className="route-affordability" hidden={v.hidden} data-affordability-owned="" data-summary-root="">
  <button ref={node=>f.attach.button('toggle',node)} type="button" className="afford-toggle" aria-expanded={!v.panelHidden} aria-controls="afford-options" disabled={v.busy}>{c.title}</button>
  <div className="afford-panel" id="afford-options" hidden={v.panelHidden}>
   {v.notice&&<p>{v.notice}</p>}{v.revision>0&&<><p className="afford-intro">{c.intro}</p><p className="afford-note">{c.scope}</p><div className="afford-grid" key={v.revision}>
    {v.cards.map(card=><article className="afford-card" data-afford-kind={card.item.kind} key={card.item.kind}>
     <span className="afford-kicker">{text(c[card.item.kind])}</span><h3>{text(card.name)}</h3><p className="afford-place">{text(card.place)}</p><p className="afford-metric">{text(c[card.item.metric])}</p>
     <dl className="afford-amounts">{(['before','after'] as const).map(key=><div key={key}><dt>{c[key]}</dt><dd><span>{card[key]}</span></dd></div>)}</dl><p className="afford-saving">{card.saving}</p><p className="afford-note">{card.note}</p>
     {card.firstYear&&<p className="afford-note">{c.firstYear}</p>}
     {card.item.sources.length>0&&<details className="afford-sources"><summary>{c.source}</summary>{card.item.reference&&<p>{c.reference}</p>}{card.statistic&&<p>{card.statistic}</p>}{card.area&&<p>{card.area}</p>}{card.item.sources.map((source,index)=>{const href=resultHref(source.url,false);return href?<Source key={index} href={href} label={c.source} checked={source.checked?`${c.checked}: ${source.checked}`:null}/>:null;})}</details>}
     <button ref={node=>f.attach.button(card.item.kind,node)} type="button" className="btn btn-secondary afford-review" disabled={v.busy}>{c.inspect}</button>
    </article>)}
   </div>{!v.cards.length&&<p>{c.empty}</p>}{v.reasons.length>0&&<ul className="afford-empty">{v.reasons.map((text,index)=><li key={index}>{text}</li>)}</ul>}</>}
   {v.review&&<section ref={f.attach.review} className="afford-confirm" tabIndex={-1} aria-label={c.review}><h3>{c.review}</h3><dl className="afford-changes">{v.review.changes.map((change,index)=><div key={index}><dt>{change.label}</dt><dd><RoutePrice text={change.value} api={api} disabled={v.busy}/></dd></div>)}</dl><p>{v.review.note}</p><p>{c.resets}</p>{v.review.resets.length>0&&<p>{`${c.resetList}: ${v.review.resets.join(' · ')}.`}</p>}<p>{c.retained}</p><p className="afford-note">{c.local}</p><div className="afford-actions"><button ref={node=>f.attach.button('confirm',node)} type="button" className="btn btn-primary" disabled={v.busy}>{c.confirm}</button><button ref={node=>f.attach.button('cancel',node)} type="button" className="btn btn-secondary" disabled={v.busy}>{c.cancel}</button></div></section>}
  </div>
 </section>;
}
function Source({href,label,checked}:{href:string;label:string;checked:string|null}){return <><a href={href} target="_blank" rel="noopener noreferrer">{label}</a>{checked&&<small>{checked}</small>}</>;}
