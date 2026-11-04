import {createElement} from 'react';
import type {ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {GuideSalaryPanel} from './GuideSalaryPanel';
import {parseAccountSalary,accountSalaryStamp} from './guide-tools-model';
import type {Language} from '../lib/preferences';
import type {SavedState} from './saved-contract';
type BrowserWindow=Window & typeof globalThis;
export interface SalaryPorts {state:()=>SavedState;language:()=>Language;ready:()=>boolean;money:(value:number,currency:'JPY')=>string;text:(value:string,language:Language)=>ReactNode;price:(value:string)=>{label:string;amount:number;low:number;range:boolean}|null;convert:(source:HTMLButtonElement,text:string)=>void}
export interface AccountSalary {render:()=>void;reset:()=>void;retire:()=>void;active:()=>boolean}
const owners=new WeakMap<Document,AccountSalary>();
/** One real React root over the retained salary host; read-only account view. */
export function createAccountSalary(doc:Document,win:BrowserWindow,ports:SalaryPorts):AccountSalary{
 if(doc!==win.document)throw Error('Cannot bind salary to another document');const previous=owners.get(doc);if(previous)return previous;
 let host:HTMLElement|null=null,root:Root|null=null,owner:string|null=null,epoch=0,retired=false;
 const active=()=>!retired&&win.document===doc,state=()=>{try{return ports.state();}catch{return null;}};
 function reset(){epoch++;owner=null;if(root)flushSync(()=>root!.render(null));if(host)host.hidden=true;}
 function render(){if(!active()||!ports.ready())return;const current=state(),user=current?.user?.id??null;if(owner!==user){reset();owner=user;}
  const target=doc.getElementById('guideSalaryScenario');if(!target?.isConnected)return;if(host&&host!==target){retire();return;}
  if(!current?.user){reset();target.hidden=true;return;}
  if(!root){if(target.hasAttribute('data-account-guide-tools-owned'))return;host=target;host.dataset.accountGuideToolsOwned='';host.dataset.summaryRoot='';root=createRoot(host);observer.observe(doc.body,{childList:true,subtree:true});}
  const language=ports.language(),saved=current.savedItems.find(row=>row.itemType==='study'&&row.itemKey==='tool:salary'),result=saved?parseAccountSalary(saved.metadata):null,generation=epoch;
  const convert=(source:HTMLButtonElement,text:string)=>{if(active()&&owner===user&&state()?.user?.id===user&&epoch===generation&&source.ownerDocument===doc&&source.isConnected&&host?.contains(source)&&!source.matches(':disabled')&&!source.closest('[hidden],[inert],fieldset[disabled]')&&ports.price(text))ports.convert(source,text);};
  target.hidden=false;flushSync(()=>root!.render(createElement(GuideSalaryPanel,{p:{language,ports,result,hasSaved:Boolean(saved),stamp:result?accountSalaryStamp(saved?.metadata,language):null,convert}})));
 }
 function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('pagehide',hide);if(root)flushSync(()=>root!.unmount());host?.removeAttribute('data-account-guide-tools-owned');host?.removeAttribute('data-summary-root');root=null;}
 const changed=()=>{if(host)render();},hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();},observer=new win.MutationObserver(()=>{if(host&&!host.isConnected)retire();});
 win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('pagehide',hide);
 const api=Object.freeze({render,reset,retire,active});owners.set(doc,api);return api;
}
