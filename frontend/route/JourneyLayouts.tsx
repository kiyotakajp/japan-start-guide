import {createPortal} from 'react-dom';
import {useLayoutEffect} from 'react';
import type {SchoolLayoutFrame,NextLayoutFrame} from './journey-layouts';
function Next({frame:f}:{frame:NextLayoutFrame}) {
 const e=f.elements;
 useLayoutEffect(()=>{
  const {main,workMain,sidebar,controls,cities,left,panel,choices,workChoices,empty,guides,heading,hint}=e;
  if(!main||!workMain||!sidebar||!controls||!cities||!left||!panel||!choices||!workChoices||!empty||!guides||!heading||!hint)throw Error('Journey layout targets are not mounted');
  const title=f.parent.querySelector<HTMLElement>('.flow-heading'),intro=f.parent.querySelector<HTMLElement>('.flow-hint'),status=f.parent.querySelector<HTMLElement>('.flow-status'),facts=f.parent.querySelector('.route-facts')?.closest<HTMLElement>('details');
  if(!title||!intro||!status||!facts)throw Error('Journey layout needs the existing navigation and answers');
  const homes=new Map<HTMLElement,Comment>();
  const move=(node:HTMLElement,parent:HTMLElement,before?:HTMLElement)=>{if(!homes.has(node)){const home=node.ownerDocument.createComment('Journey layout return position');node.before(home);homes.set(node,home);}if(before)parent.insertBefore(node,before);else parent.append(node);};
  f.parent.insertBefore(f.future,f.parent.querySelector(':scope > .flow-controls'));
  for(const node of f.retained)move(node,main,empty);
  f.future.append(main,sidebar);title.before(left);for(const node of [title,intro,status,facts])move(node,left);
  left.append(main,workMain,cities);f.guideParent.append(guides);
  return()=>{
   for(const[node,home]of homes){if(node.isConnected&&home.isConnected)home.replaceWith(node);else home.remove();}
   // React removes direct portal children from their original parent.
   for(const node of [main,workMain,sidebar,left,cities,guides])if(node.parentElement!==f.parent)f.parent.append(node);
  };
 },[f,e]);
 const off=(stage:number)=>f.stage!==stage?' flow-off':'';
 return createPortal(<>
  <div ref={f.attach.main} className={'next-main next-study-main'+off(2)} data-flow-at="2" data-flow-frame-owned=""><h3 ref={f.attach.heading} data-flow-at="2" className={off(2).trim()} data-flow-frame-owned=""/><p ref={f.attach.hint} data-flow-at="2" className={off(2).trim()} data-flow-frame-owned=""/><div ref={f.attach.choices} className="next-choices" role="group" aria-label={f.choose}/><p ref={f.attach.empty} className="next-study-empty" hidden={f.eligible}/></div>
  <div ref={f.attach.workMain} className={'next-main next-work-main'+off(3)} data-flow-at="3" data-flow-frame-owned=""><div ref={f.attach.workChoices} className="next-choices next-work-choices"/></div>
  <aside ref={f.attach.sidebar} className="next-sidebar"><section ref={f.attach.panel} className="next-route-panel"/><div ref={f.attach.controls} data-flow-at="3" className={off(3).trim()} hidden={!f.careerEnabled} data-flow-frame-owned=""/></aside>
  <div ref={f.attach.cities} className={'next-cities'+off(3)} data-flow-at="3" hidden={!f.careerEnabled} data-flow-frame-owned=""/>
  <div ref={f.attach.left} className="next-left"/><div ref={f.attach.guides} style={{display:'contents'}}/>
 </>,f.parent);
}
/** Actual school columns and help card in the existing result React tree. */
export function JourneyLayouts({school:s,next}:{school:SchoolLayoutFrame|null;next:NextLayoutFrame|null}) {
 return <>{next&&<Next frame={next}/ >}{s&&createPortal(<><div ref={s.attach.main} className="school-step-main" hidden={!s.visible} data-flow-frame-owned=""/><aside ref={s.attach.side} className="school-step-side" hidden={!s.visible} data-flow-frame-owned=""><section ref={s.attach.help} className="school-step-help"><div className="school-help-art" aria-hidden="true"/><h3>{s.copy.question}</h3><p>{s.copy.help}</p><a className="btn btn-secondary" href="guide.html">{s.copy.guide}</a></section></aside></>,s.parent)}</>;
}

