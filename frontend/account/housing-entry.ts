import {createAccountHousing} from './housing-controller';
import type {AccountHousing,AccountHousingState} from './housing-contract';
import type {AccountDashboard} from './dashboard-contract';
import type {AccountReactRuntime} from './runtime';
import type {RouteModels} from './route-contract';
import type {HousingDataApi} from '../housing/model';
import type {HousingGuideApi,HousingPorts} from '../housing/contract';
import type {VisitorApi} from '../visitor/binding';
import type {Language} from '../lib/preferences';
import type {accountCityPhoto,accountStepStates} from './visuals-model';
declare const accountState:AccountHousingState;declare const currentLanguage:Language;
declare function formatMoney(value:number,currency:'JPY'):string;declare function accountLocale():string;
declare function showAccountNotice(message:string,error?:boolean):void;
type HousingWindow=Window & typeof globalThis & {JSGAccountRoute?:import('./route-contract').AccountRoute;JSGAccountHousing?:AccountHousing;JSGAccountReact?:AccountReactRuntime;JSGAccountDashboard:AccountDashboard;JSGHousingGuide?:HousingGuideApi;JSGHousingData:HousingDataApi;JSGGuideCatalog:RouteModels['catalogue'];JSGStudyPlan:RouteModels['study'];JSGWorkBudget?:RouteModels['workBudget'];JSGAccountVisuals?:{photo:typeof accountCityPhoto;states:typeof accountStepStates};JSGVisitorTools?:VisitorApi};
const host=window as HousingWindow;if(host.JSGAccountHousing)throw Error('An account housing owner is already installed');
const guidePorts:HousingPorts={window:host,data:host.JSGHousingData,now:()=>host.Date.now(),cityLabel:(value,language)=>host.JSGGuideCatalog.cityLabel(value,language),text:(value,language)=>host.JSGAccountReact!.readText(value,language),price:text=>{const api=host.JSGVisitorTools,values=api?.parseYen(text);return values&&api?.priceLabel?{label:api.priceLabel(),amount:values.at(-1)!,low:values[0]!,range:values.length===2}:null;},convert:(source,text)=>host.dispatchEvent(new host.CustomEvent('jsg:convert-yen',{detail:{text,trigger:source}}))};
host.JSGAccountHousing=createAccountHousing(document,host,{
 title:(route,lang)=>route.metadata.answers?.studyPlan?host.JSGAccountRoute?.displayTitle?.(route,lang)??route.title:route.title,
 state:()=>accountState,language:()=>currentLanguage,ready:()=>Boolean(host.JSGAccountReact),work:(value,answers)=>host.JSGWorkBudget?.normalize(value,answers)??null,
 money:(value,currency)=>formatMoney(value,currency),month:value=>/^20\d{2}-(0[1-9]|1[0-2])$/.test(String(value))?new Intl.DateTimeFormat(accountLocale(),{year:'numeric',month:'long'}).format(new host.Date(`${String(value)}-01T12:00:00`)):null,
 cityLabel:(value,language)=>host.JSGGuideCatalog.cityLabel(value,language),schools:()=>host.JSGStudyPlan.schools(host.JSGGuideCatalog),photo:city=>host.JSGAccountVisuals?.photo(city)??null,steps:values=>host.JSGAccountVisuals?.states(values)??null,
 text:(value,language)=>host.JSGAccountReact!.readText(value,language),guide:()=>host.JSGHousingGuide,guidePorts,
 importTasks:items=>host.JSGAccountDashboard.importTasks(items),updateTask:(id,changes)=>host.JSGAccountDashboard.updateTask(id,changes),notice:(message,error)=>showAccountNotice(message,error)
});
