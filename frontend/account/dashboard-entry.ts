import {createAccountDashboard} from './dashboard-controller';
import {dashboardCopy,dashboardExtraCopy} from './dashboard-copy';
import type {DashboardState,DashboardPorts,AccountDashboard,AccountTask} from './dashboard-contract';
import type {AccountRoute,PersonalRoute} from './route-contract';
import type {AccountReactRuntime} from './runtime';
import type {Language} from '../lib/preferences';
import type {VisitorApi} from '../visitor/binding';
declare const translations:Record<Language,Record<string,string>>;
declare const currentLanguage:Language;declare const accountState:DashboardState;declare const plannerUi:{view:unknown};
declare function accountT(key:string,values?:Record<string,unknown>):string;
declare function accountApi(path:string,options?:{method?:string;body?:unknown}):Promise<unknown>;
declare function showAccountNotice(message:string,error?:boolean):void;declare function localizedError(error:unknown):string;
declare function todayLocal():string;declare function formatDate(value:string):string;declare function formatMoney(value:number,currency?:string):string;
declare function renderChecklist():void;declare function setPlannerView(view:string,focus?:boolean):void;declare function renderSavedItems():void;declare function openPlanDialog(isNew:boolean):void;
type DashboardWindow=Window & typeof globalThis & {JSGAccountDashboard?:AccountDashboard;JSGAccountReact?:AccountReactRuntime;JSGAccountRoute:AccountRoute;JSGAccountHousing?:{model:(route:PersonalRoute,language:Language,tasks:AccountTask[])=>{steps:{task?:AccountTask}[]}};JSGPlanner:Pick<DashboardPorts,'tasks'|'day'|'goal'>;JSGVisitorTools?:VisitorApi};
const host=window as DashboardWindow;if(host.JSGAccountDashboard)throw Error('A dashboard controller is already installed');
for(const lang of ['ru','en','jp'] as const)Object.assign(translations[lang],dashboardCopy[lang],dashboardExtraCopy[lang]);
host.JSGAccountDashboard=createAccountDashboard(document,host,{
 state:()=>accountState,language:()=>currentLanguage,view:()=>plannerUi.view,ready:()=>Boolean(host.JSGAccountReact),t:(key,values)=>accountT(key,values),today:()=>todayLocal(),date:value=>formatDate(value),money:(value,currency)=>formatMoney(value,currency),
 context:()=>host.JSGAccountRoute.currentBudget(),routeTasks:(route,tasks)=>{const result=host.JSGAccountRoute.routeTasks(route,tasks.map(task=>({...task,itemKey:task.itemKey??''})));return{expected:result.expected,items:result.items.map(task=>({...task}))};},housingTasks:(route,tasks,lang)=>host.JSGAccountHousing?.model(route,lang,tasks).steps.map(step=>step.task).filter((task):task is AccountTask=>Boolean(task))??[],title:(route,lang)=>host.JSGAccountRoute.displayTitle(route,lang),selectRoute:key=>host.JSGAccountRoute.selectRoute(key),
 tasks:(items,filter,today)=>host.JSGPlanner.tasks(items,filter,today),day:value=>host.JSGPlanner.day(value),goal:(plan,today)=>host.JSGPlanner.goal(plan,today),api:(path,options)=>accountApi(path,options),notice:(message,error)=>showAccountNotice(message,error),error:value=>localizedError(value),refresh:()=>renderChecklist(),setView:(view,focus)=>setPlannerView(view,focus),
 savedView:filter=>{setPlannerView('saved',true);const select=document.getElementById('savedFilter') as HTMLSelectElement,input=document.getElementById('savedSearch') as HTMLInputElement;select.value=filter;input.value='';renderSavedItems();},
 openBudget:id=>{if(id&&id!==accountState.selectedPlanId){const select=document.getElementById('planSelect') as HTMLSelectElement;select.value=id;select.dispatchEvent(new host.Event('change'));}setPlannerView('budget',true);},
 newBudget:value=>{const owner=accountState.user?.id;if(!owner)return;openPlanDialog(true);if(accountState.user?.id!==owner||!value)return;const form=document.getElementById('planForm') as HTMLFormElement;for(const[key,text]of Object.entries({name:value.name,currency:'JPY',...(value.total!==null?{targetAmount:String(value.total)}:{})})){const field=form.elements.namedItem(key);if(field instanceof host.HTMLInputElement||field instanceof host.HTMLSelectElement)field.value=text;}},
 text:(value,language)=>host.JSGAccountReact!.readText(value,language),price:text=>{const api=host.JSGVisitorTools,values=api?.parseYen(text);return values&&api?.priceLabel?{label:api.priceLabel(),amount:values.at(-1)!,low:values[0]!,range:values.length===2}:null;},convert:(source,text)=>host.dispatchEvent(new host.CustomEvent('jsg:convert-yen',{detail:{text,trigger:source}}))
});
