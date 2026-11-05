import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {NavigationSidebar,NavigationHeading,NavigationNotice} from './NavigationPanels';
import {normalizeAccountView} from './navigation-contract';
import type {AccountNavigation,NavigationPorts,NavigationPresentation} from './navigation-contract';

type BrowserWindow=Window & typeof globalThis;
const owners=new WeakMap<Document,AccountNavigation>();
/** URL, focus and host placement are effects. The only selected-view value is
 * still plannerUi.view; this owner never copies account records or persists data. */
export function createAccountNavigation(doc:Document,win:BrowserWindow,ports:NavigationPorts):AccountNavigation {
 if(doc!==win.document)throw Error('Cannot bind navigation to another document');
 const existing=owners.get(doc);if(existing)return existing;
 const roots=new Map<string,{host:HTMLElement;root:Root}>();
 let retired=false,prepared=false,ready=false,more=false,owner:string|null=null;
 let override:NavigationPresentation['heading']=null,timer:number|undefined,noticeText='';
 const active=()=>!retired&&win.document===doc;
 const live=()=>active()&&prepared&&[...roots.values()].every(row=>row.host.isConnected);
 function enabled(node:HTMLElement) {return live()&&Boolean(ports.user())&&node.ownerDocument===doc&&node.isConnected&&[...roots.values()].some(row=>row.host.contains(node))&&!node.matches(':disabled,[readonly]')&&!node.closest('[hidden],[inert],fieldset[disabled]');}
 function paint() {
  if(!live())return;
  const p:NavigationPresentation={ports,view:normalizeAccountView(ports.view()),ready,more,heading:override,go:(value,node)=>{if(enabled(node))setView(value,true);},toggle:node=>{if(live()&&node===doc.getElementById('plannerMore'))more=node.open;}};
  for(const[key,{root}]of roots)flushSync(()=>root.render(key==='sidebar'?createElement(NavigationSidebar,{p}):key==='heading'?createElement(NavigationHeading,{p}):createElement(NavigationNotice,{text:noticeText})));
 }
 function prepare() {
  if(!active()||prepared)return;
  const targets=[['sidebar','.planner-sidebar'],['heading','.planner-page-heading'],['notice','#accountNotice']].map(([key,selector])=>({key:key!,host:doc.querySelector<HTMLElement>(selector!)}));
  if(targets.some(row=>!row.host?.isConnected||row.host.hasAttribute('data-account-navigation-owned')))return;
  for(const{key,host}of targets){host!.dataset.accountNavigationOwned='';host!.dataset.summaryRoot='';roots.set(key,{host:host!,root:createRoot(host!)});}
  prepared=true;more=['housing','neighborhood'].includes(ports.view());paint();
  observer.observe(doc.body,{childList:true,subtree:true});
 }
 function setView(value:unknown,focus=false) {
  if(!active())return;prepare();if(!live())return;
  const view=normalizeAccountView(value);ports.setView(view);ready=true;owner=ports.user()?.id??null;override=null;more=['housing','neighborhood'].includes(view);
  doc.querySelectorAll<HTMLElement>('.planner-view').forEach(section=>{section.hidden=section.id!=='view-'+view;});
  paint();
  if(ports.user())win.history.replaceState(null,'',win.location.pathname+win.location.search+'#'+view);
  if(focus)doc.getElementById('plannerViewTitle')?.focus();
  ports.arrival();if(view==='neighborhood')ports.neighborhood();ports.admissions();
 }
 function render(){if(!active())return;prepare();setView(ports.view());}
 function heading(arrived:boolean,copy:{title:string;overview:string}) {if(!live()||ports.view()!=='overview')return;override=arrived?{title:copy.title,description:copy.overview}:null;paint();}
 function hideNotice(){win.clearTimeout(timer);timer=undefined;noticeText='';const notice=roots.get('notice')?.host;if(notice){notice.hidden=true;notice.classList.remove('is-error');notice.setAttribute('role','status');}paint();}
 function notice(message:string,error=false) {
  if(!active())return;prepare();if(!live())return;
  win.clearTimeout(timer);noticeText=message;const node=roots.get('notice')!.host;
  (doc.querySelector('.planner-dialog[open]')??doc.getElementById('accountNoticeHost'))?.prepend(node);
  node.setAttribute('role',error?'alert':'status');node.classList.toggle('is-error',error);node.hidden=false;paint();
  timer=win.setTimeout(()=>{timer=undefined;if(live())node.hidden=true;},6500);
 }
 function clearPrivate(){if(!active())return;const hadOwner=owner??ports.user()?.id;owner=null;ready=false;override=null;if(hadOwner)hideNotice();else paint();}
 function changed(){if(!live())return;paint();}
 /** Retained integrations dispatch non-bubbling change events. React handles
  * normal browser events; this narrow bridge handles only that native command. */
 function nativeChange(event:Event){const node=event.target;if(!event.bubbles&&node instanceof win.HTMLSelectElement&&node.id==='plannerSectionSelect'&&enabled(node))setView(node.value,true);}
 function hashChanged(){if(live()&&ports.user())setView(win.location.hash.slice(1),true);}
 function hide(event:PageTransitionEvent){if(!event.persisted)retire();}
 function retire() {
  if(retired)return;win.clearTimeout(timer);timer=undefined;noticeText='';owner=null;ready=false;override=null;retired=true;observer.disconnect();
  doc.removeEventListener('change',nativeChange,true);win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('hashchange',hashChanged);win.removeEventListener('pagehide',hide);
  for(const{host,root}of roots.values()){flushSync(()=>root.unmount());host.removeAttribute('data-account-navigation-owned');host.removeAttribute('data-summary-root');}roots.clear();prepared=false;
 }
 const observer=new win.MutationObserver(()=>{if(prepared&&!live())retire();});
 doc.addEventListener('change',nativeChange,true);win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('hashchange',hashChanged);win.addEventListener('pagehide',hide);
 const api=Object.freeze({prepare,render,setView,heading,notice,clearPrivate,retire,active});owners.set(doc,api);return api;
}
