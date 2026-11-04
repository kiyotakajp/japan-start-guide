import {createAccountSaved} from './saved-controller';
import type {AccountSaved,SavedPorts,SavedState} from './saved-contract';
import type {AccountReactRuntime} from './runtime';
import type {AccountRoute,RouteModels} from './route-contract';
import type {accountCityPhoto} from './visuals-model';
import type {AccountDashboard} from './dashboard-contract';
import type {VisitorApi} from '../visitor/binding';
import type {Language} from '../lib/preferences';
declare const accountState:SavedState;declare const currentLanguage:Language;declare const plannerUi:{view:unknown};
declare function accountT(key:string,replacements?:Record<string,unknown>):string;
declare function accountApi(path:string,options?:{method?:string;body?:unknown}):Promise<unknown>;
declare function showAccountNotice(message:string,error?:boolean):void;declare function localizedError(error:unknown):string;declare function renderChecklist():void;
type SavedWindow=Window & typeof globalThis & {JSGAccountSaved?:AccountSaved;JSGSavedNotes?:Pick<AccountSaved,'sync'|'reset'|'hasUnsaved'|'confirmLeave'>;JSGAccountReact?:AccountReactRuntime;JSGAccountRoute?:AccountRoute;JSGAccountVisuals:{photo:typeof accountCityPhoto};JSGGuideCatalog:RouteModels['catalogue'];JSGPlanner:{saved:SavedPorts['filter'];safeLink:SavedPorts['safeLink']};JSGWorkBudget:{normalize:(value:unknown,answers:Record<string,unknown>)=>{city:unknown}};JSGTripBudget:{normalize:(value:unknown,answers:Record<string,unknown>)=>{city:unknown}};JSGAccountDashboard?:AccountDashboard;JSGAccountGuideTools?:{render:()=>void};JSGVisitorTools?:VisitorApi};
const host=window as SavedWindow;if(host.JSGAccountSaved||host.JSGSavedNotes)throw Error('A saved controller is already installed');
const api=createAccountSaved(document,host,{
 state:()=>accountState,language:()=>currentLanguage,view:()=>plannerUi.view,ready:()=>Boolean(host.JSGAccountReact),t:(key,values)=>accountT(key,values),api:(path,options)=>accountApi(path,options),notice:(value,error)=>showAccountNotice(value,error),error:value=>localizedError(value),
 filter:(items,filter,search)=>host.JSGPlanner.saved(items,filter,search),safeLink:value=>host.JSGPlanner.safeLink(value),displayTitle:(item,language)=>host.JSGAccountRoute?.displayTitle({...item,itemKey:item.itemKey??''},language)??item.title,
 cityLabel:(value,language)=>host.JSGGuideCatalog?.cityLabel(value,language)??'',workCity:(value,answers)=>host.JSGWorkBudget.normalize(value,answers).city,tripCity:(value,answers)=>host.JSGTripBudget.normalize(value,answers).city,
 photo:city=>host.JSGAccountVisuals.photo(city),text:(value,language)=>host.JSGAccountReact!.readText(value,language),price:text=>{const api=host.JSGVisitorTools,values=api?.parseYen(text);return values&&api?.priceLabel?{label:api.priceLabel(),amount:values.at(-1)!,low:values[0]!,range:values.length===2}:null;},convert:(source,text)=>host.dispatchEvent(new host.CustomEvent('jsg:convert-yen',{detail:{text,trigger:source}})),
 taskImport:items=>host.JSGAccountDashboard!.importTasks(items),metrics:()=>host.JSGAccountDashboard?.renderMetrics(),checklist:()=>renderChecklist(),route:()=>host.JSGAccountRoute?.render(),guide:()=>host.JSGAccountGuideTools?.render()
});host.JSGAccountSaved=api;host.JSGSavedNotes=Object.freeze({sync:api.sync,reset:api.reset,hasUnsaved:api.hasUnsaved,confirmLeave:api.confirmLeave});
