import {createPortal} from 'react-dom';
import {useLayoutEffect,useRef} from 'react';
import type {CSSProperties} from 'react';
import {FlowSteps,FlowControls} from './FlowNavigation';
import {JourneyFlowIcon} from './JourneyNavigation';
import {JourneyLayouts} from './JourneyLayouts';
import type {FlowFoldFrame,FlowLayoutSnapshot,FlowNavigationFrame} from './flow-layout';

function Fold({frame}:{frame:FlowFoldFrame}) {
 const v=frame.view,Tag=v.kind,Heading=v.kind==='details'?'summary':v.level,focus=useRef<HTMLElement|null>(null);
 useLayoutEffect(()=>{
  const node=frame.node,mountedKind=v.kind;if(!node)return;
  const doc=node.ownerDocument,current=doc.activeElement;
  if(current&&frame.target.contains(current))focus.current=current as HTMLElement;
  if(frame.position){frame.position.replaceWith(node);frame.position=null;}
  node.append(frame.target);
  if(focus.current?.isConnected&&(doc.activeElement===doc.body||doc.activeElement===focus.current))focus.current.focus({preventScroll:true});
  return()=>{const current=doc.activeElement;if(current&&frame.target.contains(current))focus.current=current as HTMLElement;if(node.parentElement!==frame.parent&&(node.parentNode||frame.view.kind===mountedKind))frame.parent.append(node);};
 },[frame,v.kind]);
 const label=v.answers===null?<>{v.icon&&<JourneyFlowIcon kind={v.icon}/>}{v.label}{v.note!==null&&<small className="school-compare-note">{v.note}</small>}</>:<><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="housing-icon"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 7h6M9 11h6M9 15h3"/></svg><span>{v.label}<small>{v.answers}</small></span></>;
 return createPortal(<Tag ref={frame.attach} className={v.classes.join(' ')} data-flow-at={v.flowAt} data-flow-expenses={v.expenses?'':undefined} data-flow-housing={v.housing?'':undefined} data-plan-detail={v.planDetail} hidden={v.hidden} data-flow-layout-owned="" data-summary-root=""><Heading className={v.kind==='section'?'next-panel-heading':undefined}>{label}</Heading></Tag>,frame.parent);
}
function Navigation({frame:f}:{frame:FlowNavigationFrame}) {
 const e=f.elements,placedSubtitle=useRef<HTMLElement|null>(null);
 useLayoutEffect(()=>{
  if(e.navigation&&e.heading&&e.hint&&e.status)f.parent.prepend(e.navigation,e.heading,e.hint,e.status);
  if(e.controls)f.parent.append(e.controls);
  return()=>{for(const node of Object.values(e))if(node&&node.parentElement!==f.parent)f.parent.append(node);};
 },[f,e]);
 useLayoutEffect(()=>{if(e.heading&&e.subtitle&&placedSubtitle.current!==e.subtitle){e.heading.after(e.subtitle);placedSubtitle.current=e.subtitle;}});
 return createPortal(<>
  <nav ref={f.attach.navigation} className="flow-progress" aria-label={f.data.progress} style={{'--route-step-count':String(f.data.steps.length)} as CSSProperties} data-summary-root="" data-flow-navigation-root="" data-flow-frame-owned=""><FlowSteps data={f.data} view={f.view} onNavigate={f.actions.onNavigate}/></nav>
  <h3 ref={f.attach.heading} className="flow-heading" tabIndex={-1} aria-level={f.headingLevel} data-summary-root="" data-flow-navigation-root="" data-flow-frame-owned="">{f.view.heading}</h3>
  <p ref={f.attach.hint} className="flow-hint" data-summary-root="" data-flow-navigation-root="" data-flow-frame-owned="">{f.view.hint}</p>
  <p ref={f.attach.status} className="flow-status" role="status" aria-live="polite" aria-atomic="true" data-summary-root="" data-flow-navigation-root="" data-flow-frame-owned="">{f.message}</p>
  <div ref={f.attach.controls} className="flow-controls" data-summary-root="" data-flow-navigation-root="" data-flow-frame-owned=""><FlowControls data={f.data} view={f.view} {...f.actions}/></div>
  {f.subtitle&&<p ref={f.attach.subtitle} className="plan-heading-note" hidden={f.subtitle.hidden} data-flow-frame-owned="" data-summary-root="">{f.subtitle.text}</p>}
 </>,f.parent);
}
function Decoration({target,kind}:{target:HTMLElement;kind:'study'|'work'|'route'}) {const ref=useRef<SVGSVGElement>(null);useLayoutEffect(()=>{const node=ref.current;if(node&&target.firstChild!==node)target.prepend(node);});return createPortal(<JourneyFlowIcon kind={kind} elementRef={ref}/>,target);}
/** Actual wrapper, heading, navigation and footer JSX in the existing result root. */
export function FlowLayout({view}:{view:FlowLayoutSnapshot}) {return <>{view.folds.map(frame=><Fold key={frame.key} frame={frame}/>)}{view.icons.map((icon,index)=><Decoration key={index} {...icon}/>)}{view.navigation&&<Navigation frame={view.navigation}/>}<JourneyLayouts school={view.school} next={view.next}/></>;}
