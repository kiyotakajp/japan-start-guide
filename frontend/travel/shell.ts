import type {Language} from '../lib/i18n';
import type {TripCalculatorRuntime} from './calculator';
import type {TravelMapController} from './map-controller';
import {calculatorFields} from './calculator-copy';
import {renderTravelShell} from './TravelShell';
import type {TravelComposition} from './composition-contract';
import type {InitialTravelFrame} from './initial-frame';

export const shellCopyKeys=['uiTripBudget','uiTripBudgetHint','tripSummaryLabel','tripSummaryFlight','tripSummaryStay','tripSummaryFood','tripSummaryTransport',
  'tripSummaryActivities','tripSummaryExtras','tripSummaryReserve','tripSummaryNote','mapTitle','mapText','legendVisited','legendWant','legendFavorite',
  'readyRoutesTitle','readyRoutesText','readyRoutesNote','readyRoutesFilterAria'] as const;
type CopyKey=typeof shellCopyKeys[number];
export interface TravelShellView {language:Language;mode:''|'build'|'routes';activeRoute:boolean;copy:Record<CopyKey,string>}
export interface TravelShellInitial {
  manual:{value:string;disabled:boolean;readOnly:boolean};
  budgetDetails:(node:HTMLDetailsElement|null)=>void;manualDetails:(node:HTMLDetailsElement|null)=>void;
  budgetOpen?:boolean;manualOpen?:boolean;
}
export interface TravelShellPorts {language:()=>unknown;translate:(key:CopyKey)=>unknown;state:()=>unknown;compose?:(root:HTMLElement,invalidate:()=>boolean)=>TravelComposition|null;initial?:InitialTravelFrame}
export interface TravelShellBinding {active:()=>boolean;refresh:()=>boolean;manageMap:(controller:TravelMapController,released?:()=>void)=>boolean;retire:()=>void}
const bindings=new WeakMap<Document,TravelShellBinding>();

/** Replace the native fallback with genuine JSX parents, not a wrapper around its
 * HTML. Original unowned controls briefly seed empty integration ports, so the
 * existing React form handoff retains pre-boot edits, validity, flags and focus. */
export function bindTravelShell(doc:Document,ports:TravelShellPorts,runtime:TripCalculatorRuntime):TravelShellBinding|null {
  const previous=bindings.get(doc);if(previous)return previous.active()&&previous.refresh()?previous:null;
  const win=doc.defaultView,old=doc.querySelector<HTMLElement>('main#siteMain.tl-landing');
  const adopted=Boolean(old&&ports?.initial?.root===old.parentElement&&old.parentElement?.dataset.travelSsr==='1');
  if(!win||!doc.body||!old||!adopted&&(old.hasAttribute('data-travel-shell')||doc.querySelector('[data-travel-react-root]'))||!ports||
    [ports.language,ports.translate,ports.state].some(value=>typeof value!=='function')||ports.compose!==undefined&&typeof ports.compose!=='function')return null;
  function read():TravelShellView|null{
    try{
      const language=ports.language(),state=ports.state();
      if((language!=='ru'&&language!=='en'&&language!=='jp')||!state||typeof state!=='object')return null;
      const value=state as {mode?:unknown;activeRoute?:unknown};
      if((value.mode!==''&&value.mode!=='build'&&value.mode!=='routes')||typeof value.activeRoute!=='boolean')return null;
      const copy={} as TravelShellView['copy'];
      for(const key of shellCopyKeys){const value=ports.translate(key);if(typeof value!=='string'||!value.trim()||value.length>12000)return null;copy[key]=value;}
      return{language,mode:value.mode,activeRoute:value.activeRoute,copy};
    }catch{return null;}
  }
  let view=adopted?ports.initial!.view:read();if(!view)return null;
  const find=<T extends HTMLElement>(id:string,kind:{new(...args:never[]):T}):T|null=>{
    const matches=old.querySelectorAll(`[id="${id}"]`),node=matches[0];return matches.length===1&&node instanceof kind?node:null;
  };
  const form=find('tripBudgetForm',win.HTMLFormElement),budgetDetails=find('tripBudgetDetails',win.HTMLDetailsElement),manualDetails=find('tripManualRate',win.HTMLDetailsElement);
  const currency=find('tripCurrencySelect',win.HTMLSelectElement),manual=find('tripManualRateInput',win.HTMLInputElement),retry=find('tripCurrencyRetry',win.HTMLButtonElement),status=find('tripBudgetStatus',win.HTMLParagraphElement);
  if(!form||!budgetDetails||!manualDetails||!currency||!manual||!retry||!status||!adopted&&manual.validity.badInput||old.closest('[hidden],[inert]')||form.closest('[hidden],[inert]'))return null;
  const controls:HTMLElement[]=[];
  for(const id of calculatorFields){const node=doc.getElementById(id);if(!(node instanceof win.HTMLInputElement||node instanceof win.HTMLSelectElement)||!form.contains(node))return null;controls.push(node);}
  const modeNodes=old.querySelectorAll<HTMLButtonElement>('.travel-mode-grid > button');
  if(modeNodes.length!==2||!Array.from(modeNodes).every((node,index)=>node instanceof win.HTMLButtonElement&&node.dataset.travelTarget===(index===0?'buildTripSection':'readyRoutes')))return null;
  const focus=doc.activeElement,focusId=focus instanceof win.HTMLElement&&old.contains(focus)?focus.id:null;
  const focusMode=Array.from(modeNodes).find(node=>node===focus)?.dataset.travelTarget;
  const budgetOpen=budgetDetails.open,manualOpen=manualDetails.open;
  const initial:TravelShellInitial={manual:{value:adopted?'':manual.value,disabled:manual.disabled,readOnly:manual.readOnly},...(adopted?{budgetOpen,manualOpen}:{}),
    budgetDetails:node=>{if(node)node.open=budgetOpen;},manualDetails:node=>{if(node)node.open=manualOpen;}};
  const host=adopted?ports.initial!.root:doc.createElement('div');if(!adopted){host.dataset.travelPage='';old.before(host);}
  let observer:MutationObserver|null=null,main:HTMLElement|null=null,composition:TravelComposition|null=null,disposed=false;
  const maps=new Map<TravelMapController,()=>void>();
  const moving=[...controls,...modeNodes,currency,retry,status].map(node=>({node,parent:node.parentNode!,next:node.nextSibling}));
  const owner=runtime.joinTravelTree(host,()=>{
    disposed=true;
    // If an external navigation removed our main first, restore that exact node
    // just for React's unmount. Never rebuild HTML or mutate its owned children.
    if(main&&host.isConnected&&main.parentNode===null)host.prepend(main);
    bindings.delete(doc);win.removeEventListener('languageChanged',refresh);observer?.disconnect();
    try{composition?.retire();}finally{for(const dispose of maps.values())dispose();maps.clear();}
  });
  if(!owner){if(!adopted)host.remove();return null;}
  const active=()=>owner.active()&&host.querySelector('main#siteMain')?.hasAttribute('data-travel-shell')===true;
  function paint(){const content=composition?.read(),calculator=content?.calculator;return owner!.render(renderTravelShell(runtime,view!,initial,{...(typeof calculator==='function'?calculator(content?.currency):{form:calculator}),landing:content?.landing,account:content?.account,currency:content?.currency}));}
  try{
    composition=ports.compose?.(host,paint)??null;
    if(!paint())throw Error('Travel shell was retired before mounting');
    main=host.querySelector<HTMLElement>('main#siteMain');
    const nextForm=host.querySelector<HTMLFormElement>('#tripBudgetForm'),modes=host.querySelector<HTMLElement>('.travel-mode-grid');
    const currencyHost=host.querySelector<HTMLElement>('[data-travel-currency-seed]'),retryHost=host.querySelector<HTMLElement>('[data-travel-retry-seed]'),statusHost=host.querySelector<HTMLElement>('[data-travel-status-seed]');
    if(!nextForm||!modes||!currencyHost||!retryHost||!statusHost)throw Error('Travel integration ports are missing');
    // These nodes belong to the unowned fallback, never to another React tree.
    // Their consumers synchronously replace them with the existing JSX controls.
    if(!adopted){nextForm.append(...controls);if(form.dataset.draftStatus!==undefined)nextForm.dataset.draftStatus=form.dataset.draftStatus;
      modes.append(...modeNodes);currencyHost.append(currency);retryHost.append(retry);statusHost.append(status);old.remove();}
    const focused=focusId?Array.from(host.querySelectorAll<HTMLElement>('[id]')).find(node=>node.id===focusId):focusMode?Array.from(host.querySelectorAll<HTMLElement>('[data-travel-target]')).find(node=>node.dataset.travelTarget===focusMode):null;
    focused?.focus({preventScroll:true});
  }catch{
    // Restore original controls, not reconstructed values, if a handoff fails.
    if(!adopted){for(const {node,parent,next} of moving.reverse())parent.insertBefore(node,next?.parentNode===parent?next:null);if(!old.isConnected)host.before(old);}
    owner.retire();return null;
  }
  function refresh(){if(!active())return false;const next=read();if(!next)return false;view=next;return paint();}
  const binding:TravelShellBinding={active,refresh,
    manageMap(controller,releasedPort){
      if(!active()||!controller||typeof controller.destroy!=='function'||controller.map&&!host.contains(controller.map.getContainer()))return false;if(maps.has(controller))return true;
      let released=false;const map=controller.map,removed=()=>{released=true;};
      const dispose=()=>{try{if(!released){released=true;map?.off('unload',removed);controller.destroy();map?.remove();}}finally{releasedPort?.();}};
      map?.once('unload',removed);maps.set(controller,dispose);return true;
    },
    retire(){if(!disposed)win.dispatchEvent(new win.PageTransitionEvent('pagehide',{persisted:false}));owner.retire();}
  };
  bindings.set(doc,binding);win.addEventListener('languageChanged',refresh);
  observer=new win.MutationObserver(()=>{if(!active())binding.retire();});observer.observe(doc.body,{childList:true,subtree:true});
  return binding;
}
