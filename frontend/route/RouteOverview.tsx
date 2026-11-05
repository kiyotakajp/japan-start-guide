import {Fragment,useLayoutEffect} from 'react';
import {createPortal} from 'react-dom';
import {ResultSummary} from './result-summary';
import type {OverviewFrame} from './overview-controller';
import {Affordability} from './Affordability';
import {useRouteVisitor,RoutePrice,RouteText} from './RouteVisitorText';
import {resultHref} from './ResultIntroduction';
export function RouteOverview({frame:f}:{frame:OverviewFrame}){
 const {config:c,view:v,elements:e}=f,p=v.presentation,api=useRouteVisitor(f.parent.ownerDocument,c.visitor),text=(value:string|undefined)=><RouteText text={value} language={c.language} api={api}/>;
 useLayoutEffect(()=>{if(e.section)f.parent.prepend(e.section);return()=>{const afford=f.affordability?.snapshot();if(afford?.elements.section&&afford.elements.section.parentElement!==afford.parent)afford.parent.append(afford.elements.section);if(e.section&&e.section.parentElement!==f.parent)f.parent.append(e.section);};},[f,e]);
 // Moving an already-positioned section would blur its focused confirmation.
 // Reparent only when a regenerated overview supplies a different anchor.
 useLayoutEffect(()=>{const afford=f.affordability?.snapshot(),section=afford?.elements.section;if(!afford||!section)return;if(v.showAffordability&&e.affordabilityAfter){if(section.nextSibling!==e.affordabilityAfter)e.affordabilityAfter.before(section);}else if(section.parentElement!==afford.parent)afford.parent.append(section);});
 const actions=<div className="overview-actions"><button ref={f.attach.next} type="button" className={c.controller?'btn btn-secondary':'btn btn-primary'} data-overview-next="" disabled={v.busy} onClick={f.actions.next}>{p?.actionText??''}</button><button type="button" className="btn btn-secondary" data-overview-print="" disabled={v.busy} onClick={f.actions.print}>{c.copy.print}</button></div>;
 const content=<div ref={f.attach.content} className="overview-content">{p&&<Fragment key={v.revision}>
  <p className="overview-purpose">{text(p.purpose)}</p>{p.tripDays&&<p>{text(p.tripDays)}</p>}
  <ol className="overview-legs" aria-label={c.visual.stages} data-count={p.legs.length}>{p.legs.map((leg,index)=><li className={`overview-leg${leg.career?' overview-career':''}`} key={index}>
   <span className="overview-station" aria-hidden="true">{String(index+1).padStart(2,'0')}</span><div className="overview-leg-card">
    {leg.image&&<img ref={image=>{if(image){image.loading='lazy';image.decoding='async';}}} className="overview-city-image" src={leg.image} alt="" width={1200} height={800}/>}
    <div className="overview-leg-body"><span className="overview-leg-type">{text(leg.typeLabel)}</span><h3>{text(leg.name)}</h3><p className="overview-city">{text(leg.city)}</p>
     {leg.career?<>{leg.career.sector&&<p className="overview-sector">{text(leg.career.sector)}</p>}<p className="overview-dates">{text(leg.career.dates)}</p><p className="overview-intention">{text(c.visual.intention)}</p><details className="overview-career-timing"><summary>{text(c.copy.when)}</summary><p>{text(leg.career.timing)}</p></details></>:<><p className="overview-dates"><time dateTime={leg.start.dateTime}>{text(leg.start.text)}</time>{leg.end&&<>{' → '}<time dateTime={leg.end.dateTime}>{text(leg.end.text)}</time></>}</p>{leg.duration&&<p className="overview-duration">{text(leg.duration)}</p>}</>}
     {(leg.edit||leg.url)&&<div className="overview-leg-links">{leg.edit&&<button type="button" className="overview-edit" data-overview-edit={leg.edit} aria-label={`${c.visual.edit}: ${leg.name}`} disabled={v.busy} onClick={()=>f.actions.edit(leg.edit!)}>{c.visual.edit}</button>}{leg.url&&<a href={resultHref(leg.url,false)??undefined} target="_blank" rel="noopener noreferrer">{{ru:'Сайт учебного заведения ↗',en:'Institution website ↗',jp:'学校公式サイト ↗'}[c.language]}</a>}</div>}
    </div>
   </div>
  </li>)}</ol>
  {p.preliminary&&<><strong className="overview-note">{text(p.preliminary.title)}</strong><p className="overview-note">{text(p.preliminary.note)}</p></>}
  <dl className="overview-money">{p.costs.map((cost,index)=><div key={index}><dt>{text(cost.label)}</dt><dd><RoutePrice text={cost.value} api={api} disabled={v.busy}/></dd></div>)}</dl>
  {p.missingTuition&&<p className="overview-note overview-missing-tuition">{text(p.missingTuition)}</p>}
  {p.clarity&&<p ref={f.attach.affordabilityAfter} className="overview-note">{text(p.clarity)}</p>}{p.note&&<p className="overview-note">{text(p.note)}</p>}
  {p.moves&&<section className="journey-transitions"><h3>{text(p.moves.title)}</h3><ol>{p.moves.rows.map((move,index)=><li key={index}>{typeof move==='string'?text(move):<><strong>{text(move.title)}</strong><p>{text(move.note)}</p></>}</li>)}</ol></section>}
  {p.groups.length>0&&<section className="overview-breakdown" aria-labelledby="overview-breakdown-heading"><h3 id="overview-breakdown-heading">{text(c.visual.breakdown)}</h3>{p.groups.some(group=>group.high>0)&&<><div className="overview-cost-bar" aria-hidden="true">{p.groups.filter(group=>group.high>0).map(group=><span key={group.key} className={`overview-tone-${group.key}`} style={{flexGrow:String(group.high)}}/>)}</div><p className="overview-chart-note">{text(c.visual.shares)}</p></>}<dl className="overview-cost-legend">{p.groups.map(group=><div className={`overview-tone-${group.key}`} data-budget-group={group.key} data-incomplete={group.incomplete} key={group.key}><dt>{text(group.label)}</dt><dd>{group.known?<>{text(group.value)}<small>{text(group.known)}</small></>:<RoutePrice text={group.value} api={api} disabled={v.busy}/>}</dd></div>)}</dl>{p.insurance&&<p className="overview-note overview-insurance-note">{text(p.insurance)}</p>}</section>}
  {p.startup&&<p className="overview-note">{text(p.startup)}</p>}{p.gap&&<p className="overview-note">{text(p.gap)}</p>}
  <details className="overview-clarifications" open={p.clarifyOpen}><summary>{text(c.copy.clarify)}</summary><ul className="overview-issues">{p.issues.map((issue,index)=><li key={index}>{text(issue)}</li>)}</ul></details><h3>{text(c.copy.next)}</h3><p className="overview-next-print">{text(p.actionText)}</p>
 </Fragment>}</div>;
 return <>{createPortal(<section ref={f.attach.section} className={v.classes.join(' ')} id="route-overview" aria-labelledby="route-overview-heading" hidden={v.hidden} data-flow-at={v.flowAt} data-overview-owned="" data-summary-root=""><h2 id="route-overview-heading" tabIndex={-1}>{text(c.copy.title)}</h2>{c.summary?<><div data-summary-root="">{p&&<ResultSummary {...p.summary}/>}</div><details ref={f.attach.details} className="result-details" data-plan-detail={v.planDetail}><summary>{c.compact.details}</summary>{content}{actions}</details></>:<>{content}{actions}</>}</section>,f.parent)}{f.affordability&&createPortal(<Affordability frame={f.affordability.snapshot()}/>,f.affordability.snapshot().parent)}</>;
}
