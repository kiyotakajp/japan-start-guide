import {installPlannerCopy} from './planner-copy';
import {createAccountLedger} from './ledger-controller';
import type {AccountLedger,LedgerPorts,LedgerState} from './ledger-contract';
import type {AccountDashboard} from './dashboard-contract';
import type {AccountReactRuntime} from './runtime';
import type {VisitorApi} from '../visitor/binding';
import type {Language} from '../lib/preferences';
declare const translations:Record<string,Record<string,string>>;declare const currentLanguage:Language;declare const accountState:LedgerState;
declare function accountT(key:string,values?:Record<string,unknown>):string;declare function accountApi(path:string,options?:{method?:string;body?:unknown}):Promise<unknown>;
declare function showAccountNotice(text:string,error?:boolean):void;declare function localizedError(error:unknown):string;declare function todayLocal():string;declare function formatDate(value:string):string;declare function formatMoney(value:number,currency?:string):string;
declare function loadAccountData():Promise<void>;declare function renderAccount():void;declare function renderSavedItems():void;declare function renderChecklist():void;declare function showLoggedIn(value:{user:NonNullable<LedgerState['user']>;csrfToken:string}):Promise<void>;
type PlannerWindow=Window & typeof globalThis & {JSGAccountLedger?:AccountLedger;JSGVisitorTools?:VisitorApi;JSGAccountReact?:AccountReactRuntime;JSGPlanner:LedgerPorts['model'];JSGAccountDashboard:AccountDashboard;JSGAccountSaved:{recent:()=>void};JSGAccountGuideTools?:{render:()=>void};JSGAccountRoute?:{render:()=>void};JSGAccountHousing?:{render:()=>void};JSGAccountArrival?:{heading:()=>void;render:()=>void};JSGAccountNeighborhood?:{render:()=>void};JSGAccountAdmissions?:{render:()=>void}};
const host=window as PlannerWindow;if(host.JSGAccountLedger)throw Error('An account ledger owner is already installed');
installPlannerCopy(translations);
const plannerUi={view:'overview'},plannerEl=<T extends HTMLElement=HTMLElement>(id:string)=>{const node=document.getElementById(id);if(!node)throw Error('Missing account host: '+id);return node as T;},plannerText=(id:string,text:string)=>{plannerEl(id).textContent=text;};
const ledger=createAccountLedger(document,host,{
 state:()=>accountState,language:()=>currentLanguage,ready:()=>Boolean(host.JSGAccountReact),t:(key,values)=>accountT(key,values),money:(value,currency)=>formatMoney(value,currency),date:value=>formatDate(value),today:()=>todayLocal(),model:host.JSGPlanner,
 api:(path,options)=>accountApi(path,options),refresh:()=>loadAccountData(),renderAccount:()=>renderAccount(),notice:(text,error)=>showAccountNotice(text,error),error:error=>localizedError(error),
 remember:()=>{try{return host.localStorage.getItem('jsgSelectedServerPlan');}catch{return null;}},rememberPlan:id=>{try{host.localStorage.setItem('jsgSelectedServerPlan',id);}catch{/* Optional selected-plan preference, never a financial record. */}},setView:(view,focus)=>setPlannerView(view,focus),
 text:(value,language)=>host.JSGAccountReact!.readText(value,language),plainText:(value,language)=>host.JSGAccountReact!.plainText(value,language),price:text=>{const api=host.JSGVisitorTools,values=api?.parseYen(text);return values&&api?.priceLabel?{label:api.priceLabel(),amount:values.at(-1)!,low:values[0]!,range:values.length===2}:null;},convert:(source,text)=>host.dispatchEvent(new host.CustomEvent('jsg:convert-yen',{detail:{text,trigger:source}}))
});host.JSGAccountLedger=ledger;
/** Typed compatibility commands for the remaining native account shell. The
 * ledger's actual fields, rendering and actions live in React, not these ports. */
function setPlannerView(value:unknown,focus=false){
 let view=typeof value==='string'?value:'overview';if(view==='preparation')view='tasks';if(!['overview','budget','tasks','documents','housing','neighborhood','admissions','saved','profile'].includes(view))view='overview';plannerUi.view=view;
 plannerEl<HTMLDetailsElement>('plannerMore').open=['housing','neighborhood'].includes(view);plannerEl<HTMLSelectElement>('plannerSectionSelect').value=view;
 document.querySelectorAll<HTMLElement>('.planner-view').forEach(section=>{section.hidden=section.id!==`view-${view}`;});document.querySelectorAll<HTMLElement>('.planner-nav [data-view]').forEach(button=>{if(button.dataset.view===view)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
 const key=({overview:'viewOverview',budget:'viewBudget',tasks:'viewTasks',documents:'viewDocuments',housing:'viewHousing',neighborhood:'viewNeighborhood',admissions:'viewAdmissions',saved:'viewSaved',profile:'viewProfile'} as Record<string,string>)[view]!;
 plannerEl('plannerViewTitle').dataset.i18n=key;plannerText('plannerViewTitle',accountT(key));plannerText('plannerViewDescription',accountT(`${view}Description`,{name:accountState.user?.displayName||''}));
 if(accountState.user)host.history.replaceState(null,'',`${host.location.pathname}${host.location.search}#${view}`);if(focus)plannerEl('plannerViewTitle').focus();host.JSGAccountArrival?.heading();if(view==='neighborhood')host.JSGAccountNeighborhood?.render();host.JSGAccountAdmissions?.render();
}
function switchAuthTab(tab:string,focus=false){document.querySelectorAll<HTMLElement>('[data-auth-tab]').forEach(button=>{const active=button.dataset.authTab===tab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;plannerEl(`${button.dataset.authTab}Form`).hidden=!active;if(active&&focus)button.focus();});}
function openPlanDialog(isNew=false){ledger.open(isNew);}
function renderSavingsMilestones(){ledger.render();}
function renderPlannerBudget(){ledger.render();}
function renderPlannerOverview(){host.JSGAccountGuideTools?.render();host.JSGAccountRoute?.render();host.JSGAccountHousing?.render();ledger.render();host.JSGAccountDashboard?.render();host.JSGAccountArrival?.render();host.JSGAccountNeighborhood?.render();}
function renderRecentSaved(){host.JSGAccountSaved.recent();}
function filteredPlannerEntries(){return ledger.filtered();}
function exportPlannerEntries(){ledger.export();}
function renderPlanner(){setPlannerView(plannerUi.view);plannerText('plannerAvatar',(accountState.user?.displayName||'日').slice(0,1).toLocaleUpperCase());plannerText('accountUserName',accountState.user?.displayName||'');renderPlannerOverview();renderPlannerBudget();}
function initializePlanner(){
 plannerUi.view=host.location.hash.slice(1)||'overview';
 document.querySelectorAll<HTMLElement>('[data-auth-tab]').forEach(button=>{button.addEventListener('click',()=>switchAuthTab(button.dataset.authTab??'login'));button.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();switchAuthTab(event.key==='Home'?'login':event.key==='End'?'register':button.dataset.authTab==='login'?'register':'login',true);}});});
 document.querySelectorAll<HTMLElement>('[data-view], [data-go-view]').forEach(button=>{if(button.closest('[data-account-dashboard-owned],[data-account-ledger-owned]'))return;button.addEventListener('click',()=>{setPlannerView(button.dataset.view||button.dataset.goView,true);if(button.dataset.goView==='saved'){plannerEl<HTMLSelectElement>('savedFilter').value=button.dataset.savedFilter||'all';plannerEl<HTMLInputElement>('savedSearch').value='';renderSavedItems();}if(button.dataset.taskFilter){plannerEl<HTMLSelectElement>('taskFilter').value=button.dataset.taskFilter;renderChecklist();}if(button.dataset.focus){const input=document.getElementById(button.dataset.focus),details=input?.closest('details');if(details)details.open=true;input?.focus();}});});
 plannerEl<HTMLSelectElement>('plannerSectionSelect').addEventListener('change',event=>setPlannerView((event.currentTarget as HTMLSelectElement).value,true));host.addEventListener('hashchange',()=>{if(accountState.user)setPlannerView(host.location.hash.slice(1),true);});
 document.querySelectorAll<HTMLElement>('[data-edit-plan]').forEach(button=>{if(!button.closest('[data-account-ledger-owned]'))button.addEventListener('click',()=>openPlanDialog());});
 document.querySelectorAll<HTMLElement>('[data-close-dialog]').forEach(button=>{if(!button.closest('[data-account-dashboard-owned],[data-account-ledger-owned]'))button.addEventListener('click',()=>plannerEl<HTMLDialogElement>(button.dataset.closeDialog!).close());});
 host.JSGAccountDashboard.initialize();plannerEl('retryAccountBtn').addEventListener('click',()=>{if(!accountState.user)return host.location.reload();void(async()=>{try{const current=accountState as LedgerState & {csrfToken:string};await showLoggedIn({user:current.user!,csrfToken:current.csrfToken});}catch(error){showAccountNotice(localizedError(error),true);}})();});
}
Object.assign(host,{plannerUi,plannerEl,plannerText,setPlannerView,switchAuthTab,openPlanDialog,renderSavingsMilestones,renderPlannerOverview,renderRecentSaved,filteredPlannerEntries,renderPlannerBudget,renderPlanner,exportPlannerEntries,initializePlanner});
