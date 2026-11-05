import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {AccountLoading,AccountLoadError} from './StatusPanels';
import type {AccountStatus,StatusPorts} from './status-contract';

type BrowserWindow=Window & typeof globalThis;
const owners=new WeakMap<Document,AccountStatus>();
/** Owns only transient loading/error presentation, never a second session or
 * account cache. The canonical account service performs requests and reports
 * current-session errors; this controller cannot start another retry in flight. */
export function createAccountStatus(doc:Document,win:BrowserWindow,ports:StatusPorts):AccountStatus {
 if(doc!==win.document)throw Error('Cannot bind account status to another document');
 const previous=owners.get(doc);if(previous)return previous;
 const roots=new Map<string,{host:HTMLElement;root:Root}>();
 let retired=false,prepared=false,loading=true,failed=false,pending=false,epoch=0;
 const active=()=>!retired&&win.document===doc;
 const live=()=>active()&&prepared&&[...roots.values()].every(row=>row.host.isConnected);
 function retry(source:HTMLButtonElement) {
  if(!live()||pending||!failed||source!==doc.getElementById('retryAccountBtn')||!roots.get('error')?.host.contains(source)||!source.isConnected||source.ownerDocument!==doc||source.matches(':disabled')||source.closest('[hidden],[inert],fieldset[disabled]'))return;
  pending=true;const generation=epoch;
  void(async()=>{try{await ports.retry();}catch{/* The canonical session service reports only current-session errors. */}finally{if(live()&&epoch===generation)pending=false;}})();
 }
 function paint() {
  if(!live())return;
  for(const[key,{host,root}]of roots){host.hidden=key==='loading'?!loading:!failed;flushSync(()=>root.render(key==='loading'?createElement(AccountLoading,{ports}):createElement(AccountLoadError,{ports,retry})));}
 }
 function prepare() {
  if(!active()||prepared||!ports.ready())return;
  const targets=[['loading','accountLoading'],['error','accountLoadError']].map(([key,id])=>({key:key!,host:doc.getElementById(id!)}));
  if(targets.some(row=>!row.host?.isConnected||row.host.hasAttribute('data-account-status-owned')))return;
  for(const{key,host}of targets){host!.dataset.accountStatusOwned='';host!.dataset.summaryRoot='';roots.set(key,{host:host!,root:createRoot(host!)});}prepared=true;paint();observer.observe(doc.body,{childList:true,subtree:true});
 }
 function render(){if(active()){prepare();paint();}}
 function start(){if(active()){epoch++;pending=false;loading=true;failed=false;render();}}
 function fail(){if(active()){failed=true;render();}}
 function finish(){if(active()){loading=false;render();}}
 function reset(){epoch++;pending=false;loading=false;failed=false;if(active())render();}
 function changed(){if(prepared)render();}
 function hide(event:PageTransitionEvent){if(!event.persisted)retire();}
 function retire(){if(retired)return;retired=true;epoch++;pending=false;loading=failed=false;observer.disconnect();win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('pagehide',hide);for(const{host,root}of roots.values()){flushSync(()=>root.unmount());host.removeAttribute('data-account-status-owned');host.removeAttribute('data-summary-root');}roots.clear();prepared=false;}
 const observer=new win.MutationObserver(()=>{if(prepared&&!live())retire();});
 win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('pagehide',hide);
 const api=Object.freeze({prepare,start,fail,finish,reset,render,retire,active});owners.set(doc,api);return api;
}
