import {budgetCopyKey,budgetLanguage,currencyAmountIds,currencyStorageName,currencyPresentation,isCurrency,lineSymbols,readRateState} from './budget-currency';
import type {BudgetCurrencyState,CurrencyRuntime} from './CurrencyView';
import type {TravelViewOwner} from './view-tree';

export interface TravelCurrencyApi {getRateState:()=>unknown;parseYen:(text:string)=>unknown;requestRates:(force?:boolean)=>unknown}
export interface BudgetCurrencyBinding {refresh:()=>boolean;retire:()=>void;active:()=>boolean}
export interface CurrencySetup {
  root:HTMLElement;find:<T extends HTMLElement>(id:string)=>T;
  oldSelect:HTMLSelectElement;oldManual:HTMLInputElement;manual:HTMLDetailsElement;
  manualSummary:HTMLElement;manualLabel:HTMLElement;manualHint:HTMLElement;
  status:HTMLElement;date:HTMLElement;oldRetry:HTMLButtonElement;
  copyKey:typeof budgetCopyKey;amountIds:typeof currencyAmountIds;symbols:typeof lineSymbols;
}
export interface CurrencyPresenter {owner:TravelViewOwner;active:()=>boolean;render:(state:BudgetCurrencyState)=>boolean;dispose:()=>void}
export type PrepareCurrency=(setup:CurrencySetup,runtime:CurrencyRuntime,dispose:()=>void)=>CurrencyPresenter|null;
const bindings=new WeakMap<HTMLElement,BudgetCurrencyBinding>();
const budgetEvents=['languageChanged','jsg:trip-budget-updated','jsg:trip-draft-updated','jsg:exchange-rates-updated','pageshow'] as const;
type Control=HTMLSelectElement|HTMLInputElement|HTMLButtonElement;

/** One controller for both strategies: requests, edits and storage precedence
 * must not acquire a second owner when the markup moves inline. */
export function bindBudgetCurrency(root:HTMLElement,api:TravelCurrencyApi,language:()=>unknown,prepare:PrepareCurrency,runtime:CurrencyRuntime):BudgetCurrencyBinding|null {
  if(!root.isConnected)return null;
  const previous=bindings.get(root);
  if(previous)return previous.active()&&previous.refresh()?previous:null;
  const doc=root.ownerDocument,nativeWindow=doc.defaultView;
  if(!nativeWindow)return null;
  const win=nativeWindow;
  const find=<T extends HTMLElement>(id:string)=>{
    const target=doc.getElementById(id);
    if(!target||!root.contains(target))throw Error(`Missing travel budget target: ${id}`);
    return target as T;
  };
  // Validate the complete native scaffold before a presenter can mutate it.
  const oldSelect=find<HTMLSelectElement>('tripCurrencySelect'),oldManual=find<HTMLInputElement>('tripManualRateInput');
  const manual=find<HTMLDetailsElement>('tripManualRate'),status=find('tripCurrencyStatus'),date=find('tripDateBadge');
  const oldRetry=find<HTMLButtonElement>('tripCurrencyRetry'),details=find<HTMLDetailsElement>('tripBudgetDetails');
  const form=find<HTMLFormElement>('tripBudgetForm'),start=find<HTMLInputElement>('tripStartDate'),end=find<HTMLInputElement>('tripEndDate');
  const manualSummary=manual.querySelector<HTMLElement>('summary'),manualLabel=find('tripManualLabel');
  const manualHint=manual.querySelector<HTMLElement>('[data-budget-copy="rateHint"]');
  if(!manualSummary||!manualHint)throw Error('Missing manual rate text targets');
  const focusCurrency=doc.activeElement===oldSelect,focusRetry=doc.activeElement===oldRetry;
  let currency=isCurrency(oldSelect.value)?oldSelect.value:'USD';
  try{
    const saved=win.localStorage.getItem(currencyStorageName);
    if(oldSelect.value===[...oldSelect.options].find(option=>option.defaultSelected)?.value&&isCurrency(saved))currency=saved;
  }catch{/* Optional preference only. */}
  const defaults:BudgetCurrencyState['defaults']={currency,disabled:oldSelect.disabled};
  const presentation=prepare({root,find,oldSelect,oldManual,manual,manualSummary,manualLabel,manualHint,status,date,oldRetry,copyKey:budgetCopyKey,amountIds:currencyAmountIds,symbols:lineSymbols},runtime,dispose);
  if(!presentation)return null;
  const active=presentation.active;
  let requestFailed=false;
  const controls=()=>({currency:find<HTMLSelectElement>('tripCurrencySelect'),manual:find<HTMLInputElement>('tripManualRateInput')});
  const enabled=(control:Control)=>active()&&control.isConnected&&root.contains(control)&&!control.disabled&&!control.closest('[inert],fieldset[disabled]');
  const parse=(raw:string)=>{try{return api.parseYen(raw);}catch{return null;}};
  function refresh(){
    if(!active())return false;
    let state;
    try{state=readRateState(api.getRateState());}catch{state=readRateState(null);}
    if(requestFailed)state={...state,failed:true};
    const input=doc.getElementById('tripManualRateInput') as HTMLInputElement|null;
    const choice=doc.getElementById('tripCurrencySelect') as HTMLSelectElement|null;
    const code=choice&&root.contains(choice)&&isCurrency(choice.value)?choice.value:defaults.currency;
    const amounts:Record<string,unknown>={};
    for(const id of currencyAmountIds){const yen=doc.getElementById(id);if(yen&&root.contains(yen))amounts[id]=parse(yen.textContent??'');}
    let lang;
    try{lang=budgetLanguage(language());}catch{lang=budgetLanguage(null);}
    const view=currencyPresentation({language:lang,currency:code,state,amounts,
      manual:input&&root.contains(input)?input.value:oldManual.value,badInput:input?.validity.badInput??false,
      start:start.value,end:end.value,draftStatus:form.dataset.draftStatus});
    return presentation!.render({language:lang,view,defaults});
  }
  function load(force=false){
    if(!active())return;
    const fields=controls();
    if(fields.currency.value==='JPY'||fields.manual.value!=='')return;
    requestFailed=false;
    try{
      const requested=api.requestRates(force);
      if(requested&&(typeof requested==='object'||typeof requested==='function')&&'then' in requested&&typeof requested.then==='function'){
        Promise.resolve(requested).then(()=>{if(active())refresh();},()=>{if(active()){requestFailed=true;refresh();}});
      }
    }catch{requestFailed=true;refresh();}
  }
  const edit=(event:Event)=>{
    if(!active())return;
    const fields=controls(),target=event.target;
    if(event.type==='change'&&target===fields.currency&&enabled(fields.currency)&&isCurrency(fields.currency.value)){
      fields.manual.value='';manual.open=false;
      try{win.localStorage.setItem(currencyStorageName,fields.currency.value);}catch{/* Optional preference only. */}
      refresh();load();
    }else if(event.type==='input'&&target===fields.manual&&enabled(fields.manual)&&!fields.manual.readOnly)refresh();
  };
  const retryLoad=(event:Event)=>{
    if(!active())return;
    const button=doc.getElementById('tripCurrencyRetry');
    if(button instanceof win.HTMLButtonElement&&event.target===button&&enabled(button))load(true);
  };
  const toggle=()=>{if(active()&&details.open){refresh();load();}};
  function dispose(){
    // Retain the weak retired handle: late mounts must not inspect removed UI.
    root.removeEventListener('change',edit,true);root.removeEventListener('input',edit,true);root.removeEventListener('click',retryLoad,true);
    details.removeEventListener('toggle',toggle);
    for(const name of budgetEvents)win.removeEventListener(name,refresh);
    presentation?.dispose();
  }
  const binding={refresh,retire:presentation.owner.retire,active};
  bindings.set(root,binding);
  root.addEventListener('change',edit,true);root.addEventListener('input',edit,true);root.addEventListener('click',retryLoad,true);
  details.addEventListener('toggle',toggle);
  for(const name of budgetEvents)win.addEventListener(name,refresh);
  refresh();
  if(focusCurrency)controls().currency.focus({preventScroll:true});
  if(focusRetry)find<HTMLButtonElement>('tripCurrencyRetry').focus({preventScroll:true});
  if(details.open)load();
  return binding;
}
export function unmountBudgetCurrency(root:HTMLElement){bindings.get(root)?.retire();}
