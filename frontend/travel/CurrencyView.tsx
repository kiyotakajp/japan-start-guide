/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag Contents */
import type * as React from 'react';
import type {createPortal} from 'react-dom';
import type {joinTravelTree} from './view-tree';
import {currencies} from './budget-currency';
import type {budgetText,Currency,CurrencyPresentation} from './budget-currency';
import type {BudgetCopyKey} from './budget-copy';
import type {Language} from '../lib/i18n';
import type {CurrencyDecoration,CurrencyComposition} from './composition-contract';
import type {lineSymbols} from './budget-currency';

export interface CurrencyRuntime {
  createElement:typeof React.createElement;createPortal:typeof createPortal;
  joinTravelTree:typeof joinTravelTree;budgetText:typeof budgetText;
}
type CurrencyFactories=Pick<CurrencyRuntime,'createElement'|'budgetText'>;
interface Target {key:string;host:Element}
export interface CurrencyTargets {
  labels:(Target&{copy:BudgetCopyKey})[];amounts:(Target&{amount:string})[];icons:(Target&{symbol:string})[];
  controls:Record<keyof CurrencyContent,HTMLElement>;
}
export interface BudgetCurrencyState {
  language:Language;view:CurrencyPresentation;defaults:{currency:Currency;disabled:boolean};
}
export interface BudgetCurrencyProps extends BudgetCurrencyState {targets:CurrencyTargets}
const Contents=({children}:{children?:React.ReactNode})=>children;
const currencySymbols=['¥','$','₽','€','₸','₴','£','¥','₩'] as const;

/** Shared authored content; classic entries borrow the existing React runtime. */
export function renderCurrencyContent(React:CurrencyFactories,{language,view,defaults}:BudgetCurrencyState){
  const text=(key:BudgetCopyKey)=>React.budgetText(key,language);
  return {
    currency:<select id="tripCurrencySelect" defaultValue={defaults.currency} disabled={defaults.disabled}>
      {currencies.map((code,index)=><option key={code} value={code}>{code} · {currencySymbols[index]}</option>)}
    </select>,
    'manual-summary':text('ownRate'),'manual-label':view.manualLabel,'manual-hint':text('rateHint'),
    status:<>{view.message}{view.source&&<> · <a href="https://frankfurter.dev/" target="_blank" rel="noopener noreferrer">{text('source')}</a></>}</>,
    retry:<button type="button" id="tripCurrencyRetry" data-budget-copy="retry" hidden={view.retryHidden} disabled={view.retryDisabled}>{text('retry')}</button>,
    date:view.dateBadge,
  };
}
export type CurrencyContent=ReturnType<typeof renderCurrencyContent>;

/** Already-calculated presentation only: no request, parsing or cache here. */
export function renderCurrencyDecoration(React:CurrencyFactories,state:BudgetCurrencyState,symbols:typeof lineSymbols):CurrencyDecoration{
  return {hidden:state.view.manualHidden,copy:key=>key==='private'?state.view.draft:React.budgetText(key,state.language),
    amount:id=>state.view.converted[id]??'—',icon:id=><use href={`#${id==='info'?'tb-info':Reflect.get(symbols,id)??''}`}/>};
}

export function renderCurrencyComposition(React:CurrencyFactories,state:BudgetCurrencyState,symbols:typeof lineSymbols):CurrencyComposition{
  const parts=renderCurrencyContent(React,state),wrap=(node:typeof parts.currency,root?:string)=>React.createElement('span',{style:{display:'contents'},'data-travel-currency-owned':'','data-travel-currency-root':root},node);
  return{...renderCurrencyDecoration(React,state,symbols),content:{...parts,currency:wrap(parts.currency,''),retry:wrap(parts.retry)},invalid:state.view.manualInvalid};
}

/** Only target routing lives here; portal keys remain stable across updates. */
export function renderBudgetCurrency(React:CurrencyRuntime,{targets,language,view,defaults}:BudgetCurrencyProps,includeControls=true){
  const parts=renderCurrencyContent(React,{language,view,defaults});
  return [
    ...targets.labels.map(target=>React.createPortal(target.copy==='private'?view.draft:React.budgetText(target.copy,language),target.host,target.key)),
    ...targets.amounts.map(target=>React.createPortal(view.converted[target.amount]??'—',target.host,target.key)),
    ...targets.icons.map(target=>React.createPortal(<use href={`#${target.symbol}`}/>,target.host,target.key)),
    ...(includeControls?(Object.keys(parts) as (keyof CurrencyContent)[]).map(key=>React.createPortal(parts[key],targets.controls[key],key)):[]),
  ];
}
