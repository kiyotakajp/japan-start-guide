import {bindVisitorTools} from './binding';
import type {VisitorBinding,VisitorWindow} from './binding';
import {reactVisitorView} from './VisitorCurrency';
import type {VisitorRuntime} from './view';
interface RuntimePort {documentChromeRuntime?:VisitorRuntime}
export interface VisitorEntry {readonly version:1;readonly document:Document;active:()=>boolean;mount:(doc:Document)=>VisitorBinding|null;retire:()=>void}
export type VisitorEntryWindow=VisitorWindow & {
 JSGTravelView?:VisitorRuntime;JSGMoveView?:VisitorRuntime;
 JSGRouteLanguages?:{housingReactRuntime?:RuntimePort};JSGAccountReact?:RuntimePort;JSGVisitorToolsModule?:VisitorEntry;
};
const valid=(runtime:VisitorRuntime|undefined):runtime is VisitorRuntime=>!!runtime&&[runtime.createElement,runtime.createPortal,runtime.joinTravelTree].every(value=>typeof value==='function');
/** Resolve the document's existing renderer and readiness/lifetime only. All
 * documents share the same JSX view and sole rate/cache/preference controller. */
export function installVisitorEntry(doc:Document,win:VisitorEntryWindow):VisitorEntry|null {
 if(doc!==win.document||!doc.body||!doc.querySelector('main'))return null;
 const previous=win.JSGVisitorToolsModule;
 if(previous)return previous.version===1&&previous.document===doc&&[previous.active,previous.mount,previous.retire].every(value=>typeof value==='function')?previous:null;
 if(win.JSGVisitorTools||doc.getElementById('currencyConverter'))return null;
 const main=doc.querySelector('main')!;let retired=false,binding:VisitorBinding|null=null;
 const pending=new Set<HTMLScriptElement>(),active=()=>!retired&&doc===win.document&&main.isConnected;
 function clear(){for(const script of pending){script.removeEventListener('load',loaded);script.removeEventListener('error',failed);}pending.clear();}
 function loaded(){clear();mount(doc);}
 function failed(event:Event){const script=event.currentTarget as HTMLScriptElement;script.removeEventListener('load',loaded);script.removeEventListener('error',failed);pending.delete(script);}
 function mount(target:Document):VisitorBinding|null {
  if(target!==doc||!active())return null;if(binding)return binding.active()?binding:null;
  const travel=doc.body.classList.contains('travel-page'),move=Boolean(doc.querySelector('[data-move-page-owned]'));
  const runtime=move?win.JSGMoveView:travel?win.JSGTravelView:
   doc.body.classList.contains('account-page')?win.JSGAccountReact?.documentChromeRuntime:
   win.JSGRouteLanguages?.housingReactRuntime?.documentChromeRuntime??win.JSGAccountReact?.documentChromeRuntime??win.JSGMoveView??win.JSGTravelView;
  if(!valid(runtime)){
   for(const script of doc.querySelectorAll<HTMLScriptElement>('script[src]'))if(/\/(?:route-languages|travel-view|account-arrival-react|move-page-react)\.js(?:\?|$)/.test(script.getAttribute('src')!)&&!pending.has(script)){
    pending.add(script);script.addEventListener('load',loaded);script.addEventListener('error',failed);
   }
   return null;
  }
  clear();binding=bindVisitorTools(doc,win,reactVisitorView(runtime,{documentTarget:!move&&!travel}));return binding;
 }
 function retire(){if(retired)return;retired=true;clear();binding?.retire();win.removeEventListener('pagehide',hide);}
 function hide(event:PageTransitionEvent){if(!event.persisted)retire();}
 const api:VisitorEntry=Object.freeze({version:1,document:doc,active,mount,retire});Object.defineProperty(win,'JSGVisitorToolsModule',{value:api,configurable:true});
 win.addEventListener('pagehide',hide);return api;
}
