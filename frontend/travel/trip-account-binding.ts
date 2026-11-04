import type { ChecklistItem } from '../route/route-save-payload';
import type { Language } from '../lib/i18n';
import type { TripCalculatorRuntime } from './calculator';
import type { PreviousTrip, TripAccountModels, TripCalculation, TripSaveItem } from './trip-account-model';
import type { TripAccountMessage } from './trip-account-copy';
import { tripAccountLanguage, tripFingerprint, readTripSnapshot, readPreviousTrip, prepareTripAccountItem, readTripTasks } from './trip-account-model';
import { availableTravelControl } from './controls';
import { renderTripAccount,renderTripAccountContent } from './TripAccount';
import {readTravelComposition} from './composition-contract';

export interface TripAccountApi {
  ready: unknown;
  findPersonalRoute: (goal:'travel') => PromiseLike<unknown>;
  saveConfirmedTrip: (item:TripSaveItem, expected:PreviousTrip|null) => PromiseLike<unknown>;
  saveChecklistItems: (items:ChecklistItem[]) => PromiseLike<boolean>;
}
export interface TripAccountPorts {
  account: TripAccountApi; snapshot: () => unknown; models: TripAccountModels;
  tasks: (language:Language) => unknown; language: () => unknown;
}
export interface TripAccountReview { trip:TripCalculation; previous:PreviousTrip|null; resolve:(approved:boolean)=>void }
export interface TripAccountBinding { active:()=>boolean; refresh:()=>boolean; retire:()=>void }
export interface TripAccountState {
  language:Language; busy:boolean; message:TripAccountMessage; retry:boolean; disabled:boolean; link:''|'login'|'account';
  review:TripAccountReview|null; models:TripAccountModels;
  save:(source:HTMLButtonElement)=>void; confirm:(source:HTMLButtonElement)=>void; cancel:(source?:HTMLButtonElement)=>void;
  dialogRef:(node:HTMLDialogElement|null)=>void; cancelRef:(node:HTMLButtonElement|null)=>void; saveRef:(node:HTMLButtonElement|null)=>void;
}
export interface TripAccountPresentation extends TripAccountState { panelHost:HTMLElement; root:HTMLElement }
const bindings = new WeakMap<HTMLElement,TripAccountBinding>();
export function bindTripAccount(root:HTMLElement, ports:TripAccountPorts, runtime:TripCalculatorRuntime):TripAccountBinding|null {
  const previous = bindings.get(root); if (previous) return previous.active() && previous.refresh() ? previous : null;
  const win = root.ownerDocument.defaultView, exchange = root.querySelector<HTMLElement>('.tb-exchange');
  if (!win || !root.isConnected || !exchange || root.querySelector('.tb-account-save') || !ports || !ports.account || !ports.models
    || [ports.account.findPersonalRoute,ports.account.saveConfirmedTrip,ports.account.saveChecklistItems,ports.models.calculate,ports.models.normalize,ports.snapshot,ports.tasks,ports.language].some(value=>typeof value !== 'function')) return null;
  const pageHost=root.querySelector<HTMLElement>('[data-travel-account-host]');
  const panelHost = pageHost??root.ownerDocument.createElement('span'); panelHost.style.display='contents'; panelHost.dataset.travelAccountOwned='';panelHost.dataset.summaryRoot='';if(!pageHost)exchange.after(panelHost);
  let busy=false, message:TripAccountMessage='', savedFingerprint='', link:TripAccountPresentation['link']='', review:TripAccountReview|null=null;
  let pendingTasks:{items:ChecklistItem[]|null;fingerprint:string}|null=null, dialog:HTMLDialogElement|null=null, cancelButton:HTMLButtonElement|null=null, saveButton:HTMLButtonElement|null=null, generation=0;
  const dispose=()=>{
    generation++; win.removeEventListener('jsg:trip-budget-updated',updated);win.removeEventListener('languageChanged',render);
    settleReview(false);pendingTasks=null;if(!pageHost)panelHost.remove();
  };
  const content=readTravelComposition(root.ownerDocument)?.join('account',panelHost,dispose),owner=content?.owner??runtime.joinTravelTree(panelHost,dispose);
  if(!owner){if(!pageHost)panelHost.remove();return null;}
  const active=()=>owner.active() && root.isConnected && root.contains(panelHost) && root.contains(exchange);
  const enabled=(source:HTMLElement)=>active() && availableTravelControl(source) && (panelHost.contains(source) || Boolean(dialog?.contains(source)));
  const language=()=>{try{return tripAccountLanguage(ports.language());}catch{return 'ru';}};
  const snapshot=()=>{try{return readTripSnapshot(ports.snapshot());}catch{return null;}};
  function render():boolean {
    if(!active())return false;
    const state:TripAccountPresentation={language:language(),busy,message,retry:Boolean(pendingTasks),disabled:busy || Boolean(savedFingerprint && savedFingerprint===tripFingerprint(snapshot()) && !pendingTasks),link,review,panelHost,root,models:ports.models,
      save:source=>{void save(source);},confirm:source=>{if(enabled(source))settleReview(true);},cancel:source=>{if(!source || enabled(source))settleReview(false);},
      dialogRef:node=>{dialog=node;},cancelRef:node=>{cancelButton=node;},saveRef:node=>{saveButton=node;}};
    const parts=renderTripAccountContent(runtime,state);
    if(content&&!content.render(parts.panel))return false;
    owner!.render(renderTripAccount(runtime,state,!content,parts));return true;
  }
  function settleReview(approved:boolean) {
    const pending=review;if(!pending)return;review=null;
    const node=dialog;dialog=null;cancelButton=null;
    try{if(node?.open)node.close();}catch{approved=false;message='failed';}finally{if(active())render();pending.resolve(approved);}
  }
  function askReview(trip:TripCalculation, previous:PreviousTrip|null):Promise<boolean> {
    return new Promise((resolve,reject)=>{
      review={trip,previous,resolve};
      try{
        render();
        // React owns the dialog/content. Only the native modal/focus APIs live here.
        const node=dialog as HTMLDialogElement|null;
        if(!node || typeof node.showModal !== 'function')throw Error('Trip review dialog unavailable');
        node.showModal();(cancelButton as HTMLButtonElement|null)?.focus();
      }catch(error){review=null;if(active())render();reject(error);}
    });
  }
  async function save(source:HTMLButtonElement) {
    if(busy || !enabled(source))return;
    const trip=snapshot();
    if(!trip){message='invalid';render();root.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();return;}
    const tripPrint=tripFingerprint(trip);
    if(pendingTasks && pendingTasks.fingerprint!==tripPrint){pendingTasks=null;savedFingerprint='';message='changed';render();return;}
    busy=true;message='';render();const operation=++generation;
    const live=()=>active() && operation===generation;
    let routeWritten=false;
    try{
      if(!await ports.account.ready){if(live()){message='login';link='login';}return;}
      if(!live())return;
      if(!pendingTasks){
        let previous:PreviousTrip|null;
        try{previous=readPreviousTrip(await ports.account.findPersonalRoute('travel'));}catch{if(live())message='before';return;}
        if(!live() || !await askReview(trip,previous) || !live())return;
        if(tripPrint!==tripFingerprint(snapshot())){message='changed';return;}
        const result=await ports.account.saveConfirmedTrip(prepareTripAccountItem(trip,previous,language(),ports.models),previous);
        if(!live())return;
        const response=result && typeof result==='object' ? result as Record<string,unknown> : {};
        if(response.ok!==true){message=response.code==='SAVED_ROUTE_CONFLICT'?'conflict':response.code==='SAVED_LIMIT_REACHED'?'limit':response.code==='AUTH_REQUIRED'?'login':'failed';if(message==='login')link='login';return;}
        routeWritten=true;pendingTasks={items:null,fingerprint:tripPrint};link='account';
      }
      const pending=pendingTasks;
      if(!pending.items)pending.items=readTripTasks(ports.tasks(language()));
      if(!live())return;
      const saved=await ports.account.saveChecklistItems(pending.items);
      if(!live())return;
      if(saved===true){savedFingerprint=pending.fingerprint;pendingTasks=null;message=savedFingerprint===tripFingerprint(snapshot())?'done':'older';}
      else message='partial';
    }catch{if(live())message=routeWritten || pendingTasks?'partial':'failed';}
    finally{
      busy=false;
      if(live()){
        render();const button=saveButton as HTMLButtonElement|null;
        if(button && !button.disabled)button.focus({preventScroll:true});
        else panelHost.querySelector<HTMLAnchorElement>('a:not([hidden])')?.focus({preventScroll:true});
      }
    }
  }
  function updated(){
    if(!active())return;
    if(!busy && (savedFingerprint || pendingTasks) && tripFingerprint(snapshot())!==(pendingTasks?.fingerprint || savedFingerprint)){
      pendingTasks=null;savedFingerprint='';message='changed';
    }
    render();
  }
  const binding={active,refresh:render,retire:owner.retire};bindings.set(root,binding);
  win.addEventListener('jsg:trip-budget-updated',updated);win.addEventListener('languageChanged',render);render();return binding;
}
export function unmountTripAccount(root:HTMLElement|null){if(root)bindings.get(root)?.retire();}
