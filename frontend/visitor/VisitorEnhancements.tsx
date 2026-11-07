/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as ReactTypes from 'react';
import type {VisitorRuntime} from './view';
import type {VisitorEnhancementView,VisitorPriceHandle,VisitorTermHandle} from './enhancement-view';

interface Frame {key:number;target:HTMLElement|DocumentFragment;node:HTMLElement|null;view:ReactTypes.ReactNode;retired:boolean}

/** Complete JSX for unowned text decorations, borrowing the page's renderer.
 * Placement/restore effects move only whole committed targets. */
export function createVisitorEnhancementView(main:HTMLElement,React:VisitorRuntime):VisitorEnhancementView|null {
  const doc=main.ownerDocument,scope=doc.createElement('span');scope.hidden=true;scope.dataset.visitorEnhancementsRoot='';doc.body.append(scope);
  const frames=new Map<number,Frame>();let serial=0,retired=false;
  const restore=(frame:Frame)=>{if(frame.node&&frame.node.parentNode!==frame.target)frame.target.appendChild(frame.node);};
  const owner=React.joinTravelTree(scope,()=>{if(retired)return;retired=true;for(const frame of frames.values()){frame.retired=true;restore(frame);}scope.remove();});
  if(!owner){scope.remove();return null;}
  const active=()=>!retired&&owner.active()&&main.isConnected;
  const paint=()=>owner.render([...frames.values()].map(frame=>frame.view));
  const draw=(frame:Frame,element:ReactTypes.ReactNode)=>{frame.view=React.createPortal(element,frame.target,frame.key);frames.set(frame.key,frame);paint();};
  const committed=(frame:Frame)=>{if(!frame.node)throw Error('Missing enhancement target');return frame.node;};
  const remove=(frame:Frame,preserve=false)=>{
    if(frame.retired)return;frame.retired=true;
    const node=frame.node,parent=preserve?node?.parentNode:null,next=node?.nextSibling;
    restore(frame);frames.delete(frame.key);paint();
    // External authors may have edited this unowned source. Retiring its frame
    // must leave that exact edited wrapper/children in place, not delete it.
    if(preserve&&node&&parent)parent.insertBefore(node,next?.parentNode===parent?next:null);
  };
  const create=(target:Frame['target']):Frame=>({key:++serial,target,node:null,view:null,retired:false});
  return {
    price(parent,value):VisitorPriceHandle|null {
      if(!active()||parent.ownerDocument!==doc)return null;
      const frame=create(parent);let current=value;
      const paintPrice=()=>draw(frame,<button type="button" className="visitor-price" data-amount={current.amount} data-low={current.low} title={current.title} ref={node=>{if(node)frame.node=node;}}>{current.label}</button>);
      paintPrice();const button=committed(frame) as HTMLButtonElement;
      return {node:button,active:()=>active()&&!frame.retired,update(value){if(!active()||frame.retired)return;current=value;paintPrice();},retire:()=>remove(frame)};
    },
    term(text,reading):VisitorTermHandle|null {
      if(!active())return null;
      const target=doc.createDocumentFragment(),frame=create(target);
      draw(frame,<span className="visitor-term" ref={node=>{if(node)frame.node=node;}}><span className="visitor-term-original" lang="ja">{text}</span>{' '}<span className="visitor-term-reading">{`(${reading})`}</span></span>);
      return {node:committed(frame) as HTMLSpanElement,retire:preserve=>remove(frame,preserve)};
    },
    retire:()=>owner.retire(),
  };
}
