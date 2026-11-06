import {budgetLanguage,currencyStorageName} from '../travel/budget-currency';
import {availableTravelControl} from '../travel/controls';
import {visitorCopy} from './data';
import type {VisitorCurrency} from './data';
import {isVisitorCurrency,parseVisitorYen,visitorPresentation} from './model';
import {createVisitorRates} from './rates';
import type {VisitorRates} from './rates';
import {enhanceVisitorContent} from './enhancements';
import type {VisitorActions,VisitorControls,VisitorRefs,VisitorView,VisitorViewFactory} from './view';

export interface VisitorApi {parseYen:typeof parseVisitorYen;getRateState:VisitorRates['snapshot'];requestRates:VisitorRates['request'];priceLabel?:()=>string}
export type VisitorWindow=Window & typeof globalThis & {appI18n?:{getLanguage:()=>unknown};JSGVisitorTools?:VisitorApi};
export interface VisitorBinding {active:()=>boolean;retire:()=>void;readonly api:VisitorApi}
const documents=new WeakMap<Document,VisitorBinding>();

/** One document, one dialog/controller/cache. Its view is selected at the entry
 * boundary; all calculations, validation and lifecycle are shared. */
export function bindVisitorTools(doc:Document,win:VisitorWindow,factory:VisitorViewFactory):VisitorBinding|null {
  const previous=documents.get(doc);if(previous)return previous.active()?previous:null;
  const main=doc.querySelector<HTMLElement>('main');
  if(doc!==win.document||!doc.body||!main||!main.isConnected||doc.getElementById('currencyConverter')||win.JSGVisitorTools)return null;
  const language=()=>{let value:unknown;try{value=win.appI18n?.getLanguage();}catch{/* Use the document language. */}return budgetLanguage(value||({ja:'jp',en:'en'} as Record<string,string>)[doc.documentElement.lang]);};
  let currency:VisitorCurrency=language()==='ru'?'RUB':'USD';
  try{const saved=win.localStorage.getItem(currencyStorageName);if(isVisitorCurrency(saved))currency=saved;}catch{/* Optional preference only. */}
  let disposed=false,manual=false,low:number|null=null,high:number|null=null,opener:HTMLButtonElement|null=null;
  let view:VisitorView|null=null,enhancer:ReturnType<typeof enhanceVisitorContent>|null=null,observer:MutationObserver|null=null;
  const controls:VisitorControls={dialog:null,yen:null,currency:null,manual:null,rate:null,close:null,retry:null};
  const refs:VisitorRefs={dialog:node=>{controls.dialog=node;},yen:node=>{controls.yen=node;},currency:node=>{controls.currency=node;},
    manual:node=>{controls.manual=node;},rate:node=>{controls.rate=node;},close:node=>{controls.close=node;},retry:node=>{controls.retry=node;}};
  const active=()=>!disposed&&main.isConnected&&Boolean(view?.active());
  const enabled=(node:HTMLElement)=>active()&&node.ownerDocument===doc&&availableTravelControl(node,false);
  // Existing planner price clients can issue a quote from a retained, folded
  // page. Do not confuse an ancestor's hidden page with a disabled trigger.
  const quoteEnabled=(node:HTMLButtonElement)=>active()&&node.ownerDocument===doc&&node.isConnected&&!node.matches(':disabled,[hidden],[inert]')&&!node.closest('[inert],fieldset[disabled]');
  function paint(){
    if(!active())return false;
    const lang=language(),s=visitorPresentation({language:lang,currency,manual,amount:controls.yen?.value??'100000',rate:controls.rate?.value??'',state:rates.snapshot(),low,high});
    const drawn=view!.draw({...s,language:lang,currency,manual,refs,actions});
    if(drawn)win.dispatchEvent(new win.Event('jsg:exchange-rates-updated'));return drawn;
  }
  const rates=createVisitorRates({fetch:(path,options)=>win.fetch(path,options),now:()=>win.Date.now(),controller:()=>new win.AbortController(),
    later:(work,ms)=>win.setTimeout(work,ms),cancel:id=>win.clearTimeout(id),changed:()=>{if(active())paint();}});
  function closed(){if(active()&&opener?.isConnected&&availableTravelControl(opener,false))opener.focus();}
  function close(){if(active()&&controls.dialog?.open)controls.dialog.close();}
  function open(source:HTMLButtonElement,value:number,lower:number){
    if(!quoteEnabled(source)||!controls.dialog||!controls.yen||!Number.isFinite(value))return;
    opener=source;controls.yen.value=String(value);high=value;low=Number.isFinite(lower)?lower:null;
    paint();if(!controls.dialog.open)controls.dialog.showModal();controls.yen.focus();rates.open();
  }
  const actions:VisitorActions={
    input(kind,node){if(controls[kind]===node&&enabled(node)&&!node.readOnly)paint();},
    currency(node){if(controls.currency!==node||!enabled(node)||!isVisitorCurrency(node.value))return;
      currency=node.value;manual=false;if(controls.rate)controls.rate.value='';
      try{win.localStorage.setItem(currencyStorageName,currency);}catch{/* Optional preference only. */}paint();},
    manual(node){if(controls.manual!==node||!enabled(node))return;manual=node.checked;
      if(manual&&controls.rate&&!controls.rate.value)controls.rate.value=String(rates.snapshot().rates[currency]?.rate??'');paint();},
    close(node){if(node===controls.close&&enabled(node))close();},
    retry(node){if(node!==controls.retry||!enabled(node))return;manual=false;paint();void rates.request(true);},
    cancel:close,closed
  };
  function convert(event:Event){
    if(!active()||!(event instanceof win.CustomEvent))return;
    const value:unknown=event.detail;if(!value||typeof value!=='object')return;
    const detail=value as {text?:unknown;trigger?:unknown},source=detail.trigger;
    if(typeof detail.text!=='string'||detail.text.length>1000||!(source instanceof win.HTMLButtonElement)||!quoteEnabled(source)||
      !source.closest('[data-summary-root],[data-work-regions-root],[data-housing-currency-root],[data-move-page-owned]'))return;
    const values=parseVisitorYen(detail.text);if(values)open(source,values.at(-1)!,values[0]!);
  }
  function localized(){if(active()){paint();enhancer?.refresh();}}
  // The shared converter may contain an amount copied from private account UI.
  // Keep public exchange rates/preferences, never retain that quote after logout.
  function accountCleared(){
    if(!active()||!doc.body.classList.contains('account-page'))return;
    opener=null;low=null;high=null;manual=false;
    if(controls.dialog?.open)controls.dialog.close();
    if(controls.yen)controls.yen.value='100000';
    if(controls.rate)controls.rate.value='';
    paint();
  }
  function hide(event:PageTransitionEvent){if(!event.persisted)retire();}
  function dispose(){
    if(disposed)return;disposed=true;rates.dispose();observer?.disconnect();enhancer?.dispose();opener=null;
    win.removeEventListener('languageChanged',localized);win.removeEventListener('jsg:convert-yen',convert);win.removeEventListener('pagehide',hide);
    win.removeEventListener('jsg:account-cleared',accountCleared);
    try{if(controls.dialog?.open)controls.dialog.close();}finally{for(const key of Object.keys(controls) as (keyof VisitorControls)[])controls[key]=null;}
  }
  function retire(){if(disposed)return;dispose();view?.retire();}
  view=factory(main,refs,actions,dispose);if(!view)return null;
  const api:VisitorApi=Object.freeze({parseYen:parseVisitorYen,getRateState:rates.snapshot,requestRates:rates.request,priceLabel:()=>visitorCopy[language()].price});
  const binding:VisitorBinding=Object.freeze({active,retire,api});documents.set(doc,binding);win.JSGVisitorTools=api;
  try{
    paint();enhancer=enhanceVisitorContent(main,{language,price:()=>visitorCopy[language()].price,active,open});
    win.addEventListener('languageChanged',localized);win.addEventListener('jsg:convert-yen',convert);win.addEventListener('pagehide',hide);
    win.addEventListener('jsg:account-cleared',accountCleared);
    observer=new win.MutationObserver(()=>{if(!active())retire();});observer.observe(doc.body,{childList:true,subtree:true});
    return binding;
  }catch(error){retire();throw error;}
}
