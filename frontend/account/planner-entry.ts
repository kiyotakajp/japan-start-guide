import {createAccountStatus} from './status-controller';
import type {AccountStatus} from './status-contract';
import {installPlannerCopy} from './planner-copy';
import {createAccountLedger} from './ledger-controller';
import type {AccountNavigation} from './navigation-contract';
import type {AccountAuthentication} from './auth-contract';
import type {AccountLedger,LedgerPorts,LedgerState} from './ledger-contract';
import type {AccountDashboard} from './dashboard-contract';
import type {AccountReactRuntime} from './runtime';
import type {VisitorApi} from '../visitor/binding';
import type {Language} from '../lib/preferences';
declare const translations:Record<string,Record<string,string>>;declare const currentLanguage:Language;declare const accountState:LedgerState;
declare function accountT(key:string,values?:Record<string,unknown>):string;declare function accountApi(path:string,options?:{method?:string;body?:unknown}):Promise<unknown>;
declare function showAccountNotice(text:string,error?:boolean):void;declare function localizedError(error:unknown):string;declare function todayLocal():string;declare function formatDate(value:string):string;declare function formatMoney(value:number,currency?:string):string;
declare function loadAccountData():Promise<void>;declare function renderAccount():void;declare function renderSavedItems():void;declare function renderChecklist():void;declare function showLoggedIn(value:{user:NonNullable<LedgerState['user']>;csrfToken:string}):Promise<void>;
type PlannerWindow=Window & typeof globalThis & {JSGAccountStatus:AccountStatus;JSGAccountNavigation?:AccountNavigation;JSGAccountAuth?:AccountAuthentication;JSGAccountLedger?:AccountLedger;JSGVisitorTools?:VisitorApi;JSGAccountReact?:AccountReactRuntime;JSGPlanner:LedgerPorts['model'];JSGAccountDashboard:AccountDashboard;JSGAccountSaved:{recent:()=>void};JSGAccountGuideTools?:{render:()=>void};JSGAccountRoute?:{render:()=>void};JSGAccountHousing?:{render:()=>void};JSGAccountArrival?:{heading:()=>void;render:()=>void};JSGAccountNeighborhood?:{render:()=>void};JSGAccountAdmissions?:{render:()=>void}};
const host=window as PlannerWindow;if(host.JSGAccountLedger)throw Error('An account ledger owner is already installed');
installPlannerCopy(translations);
const plannerUi={view:'overview'},plannerEl=<T extends HTMLElement=HTMLElement>(id:string)=>{const node=document.getElementById(id);if(!node)throw Error('Missing account host: '+id);return node as T;},plannerText=(id:string,text:string)=>{plannerEl(id).textContent=text;};
host.JSGAccountStatus=createAccountStatus(document,host,{
 ready:()=>Boolean(host.JSGAccountReact),t:key=>accountT(key),text:value=>host.JSGAccountReact!.readText(value,currentLanguage),
 retry:async()=>{const current=accountState as LedgerState & {csrfToken:string};if(!current.user){host.location.reload();return;}await showLoggedIn({user:current.user,csrfToken:current.csrfToken});}
});
const ledger=createAccountLedger(document,host,{
 state:()=>accountState,language:()=>currentLanguage,ready:()=>Boolean(host.JSGAccountReact),t:(key,values)=>accountT(key,values),money:(value,currency)=>formatMoney(value,currency),date:value=>formatDate(value),today:()=>todayLocal(),model:host.JSGPlanner,
 api:(path,options)=>accountApi(path,options),refresh:()=>loadAccountData(),renderAccount:()=>renderAccount(),notice:(text,error)=>showAccountNotice(text,error),error:error=>localizedError(error),
 remember:()=>{try{return host.localStorage.getItem('jsgSelectedServerPlan');}catch{return null;}},rememberPlan:id=>{try{host.localStorage.setItem('jsgSelectedServerPlan',id);}catch{/* Optional selected-plan preference, never a financial record. */}},setView:(view,focus)=>setPlannerView(view,focus),
 text:(value,language)=>host.JSGAccountReact!.readText(value,language),plainText:(value,language)=>host.JSGAccountReact!.plainText(value,language),price:text=>{const api=host.JSGVisitorTools,values=api?.parseYen(text);return values&&api?.priceLabel?{label:api.priceLabel(),amount:values.at(-1)!,low:values[0]!,range:values.length===2}:null;},convert:(source,text)=>host.dispatchEvent(new host.CustomEvent('jsg:convert-yen',{detail:{text,trigger:source}}))
});host.JSGAccountLedger=ledger;
/** Typed compatibility commands for the remaining native account shell. The
 * ledger's actual fields, rendering and actions live in React, not these ports. */
function setPlannerView(value:unknown,focus=false){host.JSGAccountNavigation?.setView(value,focus);}
function switchAuthTab(tab:string,focus=false){host.JSGAccountAuth?.tab(tab,focus);}
function openPlanDialog(isNew=false){ledger.open(isNew);}
function renderSavingsMilestones(){ledger.render();}
function renderPlannerBudget(){ledger.render();}
function renderPlannerOverview(){host.JSGAccountGuideTools?.render();host.JSGAccountRoute?.render();host.JSGAccountHousing?.render();ledger.render();host.JSGAccountDashboard?.render();host.JSGAccountArrival?.render();host.JSGAccountNeighborhood?.render();}
function renderRecentSaved(){host.JSGAccountSaved.recent();}
function filteredPlannerEntries(){return ledger.filtered();}
function exportPlannerEntries(){ledger.export();}
function renderPlanner(){host.JSGAccountNavigation?.render();host.JSGAccountAuth?.render();renderPlannerOverview();renderPlannerBudget();}
function initializePlanner(){
 plannerUi.view=host.location.hash.slice(1)||'overview';
 document.querySelectorAll<HTMLElement>('[data-auth-tab]').forEach(button=>{if(button.closest('[data-account-auth-owned]'))return;button.addEventListener('click',()=>switchAuthTab(button.dataset.authTab??'login'));button.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();switchAuthTab(event.key==='Home'?'login':event.key==='End'?'register':button.dataset.authTab==='login'?'register':'login',true);}});});
 document.querySelectorAll<HTMLElement>('[data-view], [data-go-view]').forEach(button=>{if(button.closest('[data-account-dashboard-owned],[data-account-ledger-owned],[data-account-navigation-owned]'))return;button.addEventListener('click',()=>{setPlannerView(button.dataset.view||button.dataset.goView,true);if(button.dataset.goView==='saved'){plannerEl<HTMLSelectElement>('savedFilter').value=button.dataset.savedFilter||'all';plannerEl<HTMLInputElement>('savedSearch').value='';renderSavedItems();}if(button.dataset.taskFilter){plannerEl<HTMLSelectElement>('taskFilter').value=button.dataset.taskFilter;renderChecklist();}if(button.dataset.focus){const input=document.getElementById(button.dataset.focus),details=input?.closest('details');if(details)details.open=true;input?.focus();}});});
 document.querySelectorAll<HTMLElement>('[data-edit-plan]').forEach(button=>{if(!button.closest('[data-account-ledger-owned]'))button.addEventListener('click',()=>openPlanDialog());});
 document.querySelectorAll<HTMLElement>('[data-close-dialog]').forEach(button=>{if(!button.closest('[data-account-dashboard-owned],[data-account-ledger-owned]'))button.addEventListener('click',()=>plannerEl<HTMLDialogElement>(button.dataset.closeDialog!).close());});
 host.JSGAccountDashboard.initialize();
}
Object.assign(host,{plannerUi,plannerEl,plannerText,setPlannerView,switchAuthTab,openPlanDialog,renderSavingsMilestones,renderPlannerOverview,renderRecentSaved,filteredPlannerEntries,renderPlannerBudget,renderPlanner,exportPlannerEntries,initializePlanner});
