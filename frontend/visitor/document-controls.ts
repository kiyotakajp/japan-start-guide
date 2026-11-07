import type {VisitorActions,VisitorControls,VisitorRefs} from './view';

/** Preserve non-bubbling classic field events without another view or model.
 * JSX owns every visible element; this adapter only hands off control values. */
export function documentVisitorControls(refs:VisitorRefs,actions:VisitorActions){
 const listeners=new Map<keyof VisitorControls,()=>void>(),initialized=new WeakSet<HTMLInputElement>();
 let manual:HTMLInputElement|null=null;
 function wire<T extends HTMLElement>(key:keyof VisitorControls,node:T|null,original:(node:T|null)=>void,event:string,work:()=>void){
  listeners.get(key)?.();listeners.delete(key);original(node);if(!node)return;
  node.addEventListener(event,work);listeners.set(key,()=>node.removeEventListener(event,work));
 }
 const controls:VisitorRefs={
  dialog:node=>wire('dialog',node,refs.dialog,'close',actions.closed),
  yen:node=>{wire('yen',node,refs.yen,'input',()=>{if(node)actions.input('yen',node);});if(node&&!initialized.has(node)){initialized.add(node);node.value='100000';}},
  currency:node=>wire('currency',node,refs.currency,'change',()=>{if(node)actions.currency(node);}),
  manual:node=>{manual=node;wire('manual',node,refs.manual,'change',()=>{if(node)actions.manual(node);});},
  rate:node=>wire('rate',node,refs.rate,'input',()=>{if(node)actions.input('rate',node);}),
  close:node=>wire('close',node,refs.close,'click',()=>{if(node)actions.close(node);}),
  retry:node=>wire('retry',node,refs.retry,'click',()=>{if(node)actions.retry(node);}),
 };
 const noop=()=>{},quiet:VisitorActions={input:noop,currency:noop,manual:noop,close:noop,retry:noop,cancel:noop,closed:noop};
 return{refs:controls,actions:quiet,present(checked:boolean){if(manual)manual.checked=checked;},dispose(){for(const off of listeners.values())off();listeners.clear();manual=null;}};
}
