import {createAccountRoute} from './route-controller';
import type {AccountRouteState,AccountRoute,RouteModels} from './route-contract';
import type {AccountReactRuntime} from './runtime';
import type {accountCityPhoto,accountStepStates} from './visuals-model';
import type {AccountLedger} from './ledger-contract';
import type {VisitorApi} from '../visitor/binding';
import type {calculateSavedJourneyBudget} from '../route/saved-journey-budget';

declare const accountState:AccountRouteState;
declare const currentLanguage:unknown;
declare const plannerUi:{view:unknown};
declare function renderPlannerOverview():void;
declare function openPlanDialog(isNew:boolean):void;
declare function updateChecklistItem(id:string,changes:{completed:boolean}):Promise<unknown>;
declare function formatMoney(value:number,currency:'JPY'):string;
declare function formatDate(value:string):string;
declare function todayLocal():string;
declare function accountT(key:string):string;
type RouteWindow=Window & typeof globalThis & {JSGAccountRoute?:AccountRoute;JSGAccountLedger:AccountLedger;JSGAccountReact?:AccountReactRuntime;JSGVisitorTools?:VisitorApi;
  JSGSavedJourneyBudget?:{calculateSavedJourneyBudget?:typeof calculateSavedJourneyBudget};
  JSGGuideCatalog:RouteModels['catalogue'];JSGStudyPlan:RouteModels['study'];JSGRouteBudget?:RouteModels['routeBudget'];JSGStudyContinuation?:RouteModels['continuation'];JSGStudyCareer?:RouteModels['career'];JSGWorkBudget?:RouteModels['workBudget'];JSGTripBudget?:RouteModels['tripBudget'];JSGWorkPlan?:RouteModels['workPlan'];JSGTripPlan?:RouteModels['tripPlan'];JSGWorkExplorer?:RouteModels['workExplorer'];JSGWorkGuide?:RouteModels['workGuide'];
  JSGAccountDashboard?:import('./dashboard-contract').AccountDashboard;
  JSGAccountNeighborhood?:{label:()=>string};JSGAccountVisuals:{photo:typeof accountCityPhoto;states:typeof accountStepStates}};
const host=window as RouteWindow;
if(host.JSGAccountRoute)throw Error('An account route controller is already installed');
host.JSGAccountRoute=createAccountRoute(document,host,{
  state:()=>accountState,language:()=>currentLanguage,view:()=>plannerUi.view,ready:()=>Boolean(host.JSGAccountReact),
  models:()=>({catalogue:host.JSGGuideCatalog,study:host.JSGStudyPlan,journey:{calculate:answers=>host.JSGSavedJourneyBudget?.calculateSavedJourneyBudget?.(answers,host)??null},...(host.JSGRouteBudget?{routeBudget:host.JSGRouteBudget}:{}),...(host.JSGStudyContinuation?{continuation:host.JSGStudyContinuation}:{}),...(host.JSGStudyCareer?{career:host.JSGStudyCareer}:{}),...(host.JSGWorkBudget?{workBudget:host.JSGWorkBudget}:{}),...(host.JSGTripBudget?{tripBudget:host.JSGTripBudget}:{}),...(host.JSGWorkPlan?{workPlan:host.JSGWorkPlan}:{}),...(host.JSGTripPlan?{tripPlan:host.JSGTripPlan}:{}),...(host.JSGWorkExplorer?{workExplorer:host.JSGWorkExplorer}:{}),...(host.JSGWorkGuide?{workGuide:host.JSGWorkGuide}:{})}),
  taskTitle:(task,lang)=>host.JSGAccountDashboard?.taskTitle?.(task,lang)??task.title,
  overview:()=>renderPlannerOverview(),neighborhood:()=>host.JSGAccountNeighborhood?.label()??null,money:(value,currency)=>formatMoney(value,currency),date:value=>formatDate(value),today:()=>todayLocal(),taskWord:key=>accountT(key),updateTask:(id,value)=>updateChecklistItem(id,value),
  text:(value,lang)=>host.JSGAccountReact!.readText(value,lang),plainText:(value,lang)=>host.JSGAccountReact!.plainText(value,lang),photo:city=>host.JSGAccountVisuals.photo(city),stepStates:value=>host.JSGAccountVisuals.states(value),
  price:text=>{const api=host.JSGVisitorTools,values=api?.parseYen(text);return values&&api?.priceLabel?{label:api.priceLabel(),amount:values.at(-1)!,low:values[0]!,range:values.length===2}:null;},
  convert:(source,text)=>host.dispatchEvent(new host.CustomEvent('jsg:convert-yen',{detail:{text,trigger:source}})),
  goal:value=>{
    if(accountState.user?.id!==value.owner)return;openPlanDialog(true);if(accountState.user?.id!==value.owner)return;
    host.JSGAccountLedger.prefill({name:value.name,planType:value.planType,currency:'JPY',targetAmount:String(value.total),targetDate:value.date});
  }
});
