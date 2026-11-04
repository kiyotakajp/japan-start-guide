import type {ReactNode} from 'react';
import type {LandingContent} from './TravelLanding';
import type {TravelViewOwner} from './view-tree';
import type {CurrencyContent} from './CurrencyView';
import type {CalculatorSummaryContent} from './TripCalculator';
import type {BudgetCopyKey} from './budget-copy';

export interface LandingComposition {content:LandingContent;modeLabel:string;shortcutsLabel:string}
export interface CurrencyDecoration {hidden:boolean;copy:(key:BudgetCopyKey)=>string;amount:(id:string)=>string;icon:(id:string)=>ReactNode}
export interface CurrencyComposition extends CurrencyDecoration {content:CurrencyContent;invalid:boolean}
export interface CalculatorContent {form:ReactNode;summary:CalculatorSummaryContent}
export type CalculatorComposition=ReactNode|((currency?:CurrencyDecoration)=>CalculatorContent);
/** Presentation values only. The existing controllers remain the state owners. */
export interface TravelCompositionContent {calculator:CalculatorComposition;landing:LandingComposition;account:ReactNode;currency:CurrencyComposition}
export interface TravelContentChannel<T> {owner:TravelViewOwner;render:(content:T)=>boolean}
export interface TravelComposition {
  readonly document:Document;readonly root:HTMLElement;
  active:()=>boolean;read:()=>Readonly<Partial<TravelCompositionContent>>;retire:()=>void;
  join:<K extends keyof TravelCompositionContent>(group:K,scope:HTMLElement,dispose:()=>void)=>TravelContentChannel<TravelCompositionContent[K]>|null;
}
/** Compatibility entries may be separately compiled. Borrow the checked owner
 * for this exact document/root, never a second module-local presentation cache. */
export function readTravelComposition(doc:Document):TravelComposition|null {
  try{
    const win=doc.defaultView,value=win&&Reflect.get(win,'JSGTravelComposition') as unknown;
    if(!win||!value||typeof value!=='object')return null;
    const item=value as TravelComposition;
    return Object.isFrozen(item)&&item.document===doc&&item.root instanceof win.HTMLElement&&item.root.ownerDocument===doc&&
      ['active','read','join','retire'].every(key=>typeof Reflect.get(item,key)==='function')&&item.active()?item:null;
  }catch{return null;}
}
