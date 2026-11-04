import {createAccountSalary} from './guide-tools-controller';
import type {AccountSalary} from './guide-tools-controller';
import {parseAccountSalary} from './guide-tools-model';
import type {AccountReactRuntime} from './runtime';
import type {SavedState} from './saved-contract';
import type {Language} from '../lib/preferences';
import type {VisitorApi} from '../visitor/binding';
declare const accountState:SavedState;declare const currentLanguage:Language;
declare function formatMoney(value:number,currency:'JPY'):string;
export interface AccountGuideTools extends AccountSalary {parseSalary:typeof parseAccountSalary}
type SalaryWindow=Window & typeof globalThis & {JSGAccountGuideTools?:AccountGuideTools;JSGAccountReact?:AccountReactRuntime;JSGVisitorTools?:VisitorApi};
const host=window as SalaryWindow;if(host.JSGAccountGuideTools)throw Error('A guide-tools owner is already installed');let controller:AccountSalary|undefined,retired=false;
// Keep the early classic URL and pure model API. Renderer/document/state access
// is deferred until the account actually asks the view to render.
function render(){if(retired||!host.JSGAccountReact)return;controller??=createAccountSalary(document,host,{state:()=>accountState,language:()=>currentLanguage,ready:()=>Boolean(host.JSGAccountReact),money:(value,currency)=>formatMoney(value,currency),text:(value,language)=>host.JSGAccountReact!.readText(value,language),price:text=>{const api=host.JSGVisitorTools,values=api?.parseYen(text);return values&&api?.priceLabel?{label:api.priceLabel(),amount:values.at(-1)!,low:values[0]!,range:values.length===2}:null;},convert:(source,text)=>host.dispatchEvent(new host.CustomEvent('jsg:convert-yen',{detail:{text,trigger:source}}))});host.removeEventListener('languageChanged',changed);controller.render();}
function retire(){if(retired)return;retired=true;controller?.retire();host.removeEventListener('languageChanged',changed);host.removeEventListener('pagehide',hide);}
const changed=()=>render(),hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};host.addEventListener('languageChanged',changed);host.addEventListener('pagehide',hide);
host.JSGAccountGuideTools=Object.freeze({render,reset:()=>controller?.reset(),retire,active:()=>!retired&&(controller?.active()??true),parseSalary:parseAccountSalary});
