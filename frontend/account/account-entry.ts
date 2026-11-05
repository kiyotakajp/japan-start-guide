import {installAccountCopy} from './account-copy';
import {createAccountAuthentication} from './auth-controller';
import {createAccountNavigation} from './navigation-controller';
import type {AccountStatus} from './status-contract';
import type {AccountNavigation} from './navigation-contract';
import {authRecord,decodeAccountUser} from './auth-contract';
import {localImportData as projectBrowserImport} from './browser-import';
import type {CoreAccountState,AccountAuthentication} from './auth-contract';
import type {AccountLedger} from './ledger-contract';
import type {AccountDashboard,AccountTask,TaskChanges} from './dashboard-contract';
import type {AccountSaved,SavedRecord} from './saved-contract';
import type {Language} from '../lib/preferences';
import type {AccountReactRuntime} from './runtime';

declare const translations:Record<string,Record<string,string>>;
declare const currentLanguage:Language;
declare function changeLanguage(language:Language):void;
declare function plannerEl<T extends HTMLElement=HTMLElement>(id:string):T;
declare function initializePlanner():void;
declare function renderPlanner():void;
declare function renderPlannerOverview():void;
declare function setPlannerView(view:string,focus?:boolean):void;
interface Resettable {reset?:()=>void}
type AccountWindow=Window & typeof globalThis & {
 JSGAccountStatus:AccountStatus;JSGAccountNavigation?:AccountNavigation;plannerUi:{view:string};JSGAccountReact:AccountReactRuntime;JSGVisitorTools?:unknown;JSGAccountCore?:{active:()=>boolean;retire:()=>void};JSGAccountAuth?:AccountAuthentication;JSGAccountLedger:AccountLedger;JSGAccountDashboard:AccountDashboard;JSGAccountSaved:AccountSaved;
 JSGAccountHousing?:Resettable;JSGAccountGuideTools?:Resettable & {render:()=>void};JSGAccountRoute?:Resettable;
 JSGAccountAdmissions?:Resettable & {confirmLeave:()=>boolean;render?:()=>void};JSGAccountNeighborhood?:Resettable & {render?:()=>void};JSGAccountArrival?:Resettable & {heading?:()=>void};
 JSGSavedNotes?:Resettable & {confirmLeave:()=>boolean};
};
const host=window as AccountWindow;
if(host.JSGAccountAuth)throw Error('An account authentication owner is already installed');
installAccountCopy(translations);
const accountState:CoreAccountState={user:null,csrfToken:'',plans:[],selectedPlanId:null,entries:[],savedItems:[],savedCursor:null,savedLoading:false,checklistItems:[],planFormMode:'edit'};
interface AccountElements {notice:HTMLDivElement;auth:HTMLElement;authGrid:HTMLElement;dashboard:HTMLElement;resetRequestForm:HTMLFormElement;resendForm:HTMLFormElement;resetForm:HTMLFormElement}
const accountElements={} as AccountElements;
let retired=false;

function accountT(key:string,replacements:Record<string,unknown>={}){const dictionary=translations[currentLanguage]||translations.ru!;let value=dictionary[key]||translations.ru![key]||key;for(const[name,replacement]of Object.entries(replacements))value=value.replace(`{${name}}`,String(replacement));return value;}
function accountLocale(){return currentLanguage==='jp'?'ja-JP':currentLanguage==='en'?'en-US':'ru-RU';}
function showAccountNotice(message:string,isError=false){navigation.notice(message,isError);}
function localizedError(error:unknown){const code=authRecord(error)?String(error.code):'';const keys:Record<string,string>={INVALID_CREDENTIALS:'invalidCredentialsError',EMAIL_NOT_VERIFIED:'emailNotVerifiedError',EMAIL_DELIVERY_FAILED:'emailDeliveryError',RESET_TOKEN_INVALID:'resetTokenInvalidError',ACCOUNT_UNAVAILABLE:'accountUnavailableError',AUTH_RATE_LIMITED:'authRateError',RATE_LIMITED:'authRateError',WRITE_RATE_LIMITED:'authRateError',VALIDATION_ERROR:'validationError',AUTH_REQUIRED:'sessionExpiredError',CURRENCY_LOCKED:'currencyLockedError',ROUTE_CURRENCY_MISMATCH:'dashboardLinkCurrency',SAVED_LIMIT_REACHED:'savedLimitError'};return accountT(keys[code]||'genericError');}
class AccountApiError extends Error {code:unknown;status:number;savedItem?:unknown;constructor(message:string,status:number,code:unknown){super(message);this.status=status;this.code=code;}}
async function accountApi(path:string,options:{method?:string;body?:unknown;headers?:Record<string,string>}={}):Promise<unknown>{
 if(retired)throw Error('Account document is retired');
 const generation=authentication.generation(),method=options.method||'GET',headers:Record<string,string>={Accept:'application/json',...options.headers};
 if(options.body!==undefined)headers['Content-Type']='application/json';if(!['GET','HEAD','OPTIONS'].includes(method)&&accountState.csrfToken)headers['X-CSRF-Token']=accountState.csrfToken;
 const response=await host.fetch(path,{method,credentials:'same-origin',headers,...(options.body===undefined?{}:{body:JSON.stringify(options.body)})});if(response.status===204)return null;
 const payload:unknown=await response.json().catch(()=>({}));if(!response.ok){const detail=authRecord(payload)&&authRecord(payload.error)?payload.error:{};const error=new AccountApiError(typeof detail.message==='string'?detail.message:'Request failed',response.status,detail.code);if(error.code==='SAVED_ITEM_CONFLICT'&&authRecord(payload))error.savedItem=payload.savedItem;if(response.status===401&&!path.includes('/auth/login')&&authentication.sessionActive(generation))showLoggedOut();throw error;}return payload;
}
function showLoggedOut(){
 authentication.reset();navigation.clearPrivate();host.JSGAccountStatus.reset();host.JSGAccountLedger?.reset();host.JSGAccountHousing?.reset?.();host.JSGAccountGuideTools?.reset?.();host.JSGAccountDashboard?.reset();host.JSGAccountRoute?.reset?.();host.JSGAccountAdmissions?.reset?.();host.JSGAccountNeighborhood?.reset?.();host.JSGAccountArrival?.reset?.();host.JSGSavedNotes?.reset?.();
 accountState.user=null;accountState.csrfToken='';accountState.plans=[];accountState.entries=[];accountState.savedItems=[];accountState.savedCursor=null;accountState.savedLoading=false;accountState.checklistItems=[];accountState.selectedPlanId=null;
 document.querySelectorAll<HTMLDialogElement>('.planner-dialog[open]').forEach(dialog=>dialog.close());plannerEl('accountGuestIntro').hidden=false;accountElements.auth.hidden=false;accountElements.dashboard.hidden=true;accountElements.authGrid.hidden=false;hideAuthFollowups();host.dispatchEvent(new host.Event('jsg:account-cleared'));
}
function hideAuthFollowups(){authentication.hideFollowups();}
function showAuthFollowup(form:HTMLElement,options:{hidePrimary?:boolean}={}){accountElements.auth.hidden=false;accountElements.dashboard.hidden=true;authentication.followup(form,options);}
function clearAuthQuery(){const url=new URL(host.location.href);for(const name of ['verified','verification','reset'])url.searchParams.delete(name);host.history.replaceState({},'',`${url.pathname}${url.search}${url.hash}`);}
function requestedAccountContinuation(){const destination=new URLSearchParams(host.location.search).get('continue');return destination==='route'?'personal-route.html#result':destination==='trip'?'travel.html#tripBudgetCalculator':null;}
async function showLoggedIn(value:unknown,noticeKey?:string){
 if(retired)return;
 if(!authRecord(value)||typeof value.csrfToken!=='string'||!value.csrfToken)throw Error('Invalid session response');const user=decodeAccountUser(value.user);
 accountState.user=user;accountState.csrfToken=value.csrfToken;authentication.acceptUser(user);const generation=authentication.generation();accountElements.auth.hidden=true;plannerEl('accountGuestIntro').hidden=true;host.JSGAccountStatus.start();accountElements.dashboard.hidden=true;
 try{await loadAccountData();if(!authentication.sessionActive(generation))return;accountElements.dashboard.hidden=false;}catch(error){if(authentication.sessionActive(generation)){host.JSGAccountStatus.fail();showAccountNotice(localizedError(error),true);}throw error;}finally{if(authentication.sessionActive(generation))host.JSGAccountStatus.finish();}
 if(!authentication.sessionActive(generation))return;if(noticeKey)showAccountNotice(accountT(noticeKey));const continuation=requestedAccountContinuation();if(continuation)host.location.replace(continuation);
}
function selectedPlan(){return accountState.plans.find(plan=>plan.id===accountState.selectedPlanId)||null;}
function formatMoney(value:unknown,currency?:string){const normalized=Number.isFinite(Number(value))?Number(value):0;return new Intl.NumberFormat(accountLocale(),{style:'currency',currency:currency||'JPY',maximumFractionDigits:currency==='JPY'?0:2}).format(normalized);}
function formatDate(value:unknown){if(!value)return'';const date=new Date(`${String(value).slice(0,10)}T12:00:00`);return new Intl.DateTimeFormat(accountLocale(),{year:'numeric',month:'short',day:'numeric'}).format(date);}
function todayLocal(){const date=new Date(),offset=date.getTimezoneOffset()*60_000;return new Date(date.getTime()-offset).toISOString().slice(0,10);}
function records(value:unknown):Record<string,unknown>[]{if(!Array.isArray(value)||value.some(row=>!authRecord(row)||typeof row.id!=='string'||!row.id))throw Error('Invalid account collection');return value as Record<string,unknown>[];}
async function loadAccountData(){
 const userId=accountState.user?.id,ledgerRead=host.JSGAccountLedger.beginRead();const[plansPayload,savedPayload,checklistPayload]=await Promise.all([accountApi('/api/budget-plans'),accountApi('/api/saved-items'),accountApi('/api/checklist-items')]);
 if(!userId||accountState.user?.id!==userId||!host.JSGAccountLedger.readActive(ledgerRead))return;if(!authRecord(plansPayload)||!authRecord(savedPayload)||!authRecord(checklistPayload))throw Error('Invalid account response');
 const saved=records(savedPayload.savedItems) as unknown as SavedRecord[],checklist=records(checklistPayload.checklistItems) as unknown as AccountTask[];let cursor=typeof savedPayload.nextCursor==='string'?savedPayload.nextCursor:null;const loadedCount=accountState.savedItems.length,cursors=new Set<string>();
 while(cursor&&saved.length<loadedCount&&!cursors.has(cursor)){cursors.add(cursor);const page=await accountApi(`/api/saved-items?cursor=${encodeURIComponent(cursor)}`);if(accountState.user?.id!==userId||!host.JSGAccountLedger.readActive(ledgerRead))return;if(!authRecord(page))throw Error('Invalid saved page');const known=new Set(saved.map(item=>item.id));saved.push(...(records(page.savedItems) as unknown as SavedRecord[]).filter(item=>!known.has(item.id)));cursor=typeof page.nextCursor==='string'?page.nextCursor:null;}
 if(!host.JSGAccountLedger.acceptPlans(plansPayload.plans,ledgerRead))return;accountState.savedItems=saved;accountState.savedCursor=cursor;accountState.checklistItems=checklist;await loadEntries();renderAccount();
}
async function loadEntries(){return host.JSGAccountLedger.loadEntries();}
function renderPlanSelector(){host.JSGAccountLedger.render();}
function renderSummary(){host.JSGAccountLedger.render();}
function fillPlanForm(){host.JSGAccountLedger.fillPlanForm();}
function renderEntries(){host.JSGAccountLedger.render();}
function savedItemDestination(saved:SavedRecord){return host.JSGAccountSaved.destination(saved);}
function renderSavedItems(){host.JSGAccountGuideTools?.render();host.JSGAccountSaved.render();}
function renderChecklist(){host.JSGAccountDashboard.renderTasks();renderPlannerOverview();}
function renderAccount(){authentication.render();host.JSGAccountLedger.render();renderSavedItems();renderChecklist();renderPlanner();}
function savePlan(event:Event){event.preventDefault();if(event.currentTarget instanceof host.HTMLFormElement)host.JSGAccountLedger.savePlan(event.currentTarget);}
function deletePlan(){host.JSGAccountLedger.deletePlan();}
function saveEntry(event:Event){event.preventDefault();if(event.currentTarget instanceof host.HTMLFormElement)host.JSGAccountLedger.saveEntry(event.currentTarget);}
function deleteEntry(id:string){host.JSGAccountLedger.deleteEntry(id);}
function updateChecklistItem(id:string,changes:TaskChanges){return host.JSGAccountDashboard.updateTask(id,changes);}
function readLocalJson(key:string,fallback:unknown):unknown{try{return JSON.parse(host.localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}}
function localImportData(){return projectBrowserImport(readLocalJson,currentLanguage,accountT);}
const navigation=createAccountNavigation(document,host,{
 user:()=>accountState.user,view:()=>host.plannerUi.view,setView:view=>{host.plannerUi.view=view;},t:accountT,
 text:value=>host.JSGAccountReact.readText(value,currentLanguage),plainText:value=>host.JSGVisitorTools?host.JSGAccountReact.plainText(value,currentLanguage):value,
 arrival:()=>host.JSGAccountArrival?.heading?.(),neighborhood:()=>host.JSGAccountNeighborhood?.render?.(),admissions:()=>host.JSGAccountAdmissions?.render?.()
});host.JSGAccountNavigation=navigation;
const authentication=createAccountAuthentication(document,host,{
 state:()=>accountState,t:accountT,api:accountApi,loggedIn:showLoggedIn,loggedOut:showLoggedOut,clearQuery:clearAuthQuery,notice:showAccountNotice,error:localizedError,changeLanguage,language:()=>currentLanguage,renderAccount,refresh:loadAccountData,browserData:localImportData,
 imported:()=>{try{host.localStorage.setItem('jsgServerImportCompleted',new Date().toISOString());}catch{/* Optional completion marker; never a saved record. */}},confirmLeave:()=>host.JSGSavedNotes?.confirmLeave()!==false&&host.JSGAccountAdmissions?.confirmLeave()!==false,
 text:value=>host.JSGAccountReact.readText(value,currentLanguage),plainText:value=>host.JSGVisitorTools?host.JSGAccountReact.plainText(value,currentLanguage):value
});host.JSGAccountAuth=authentication;
async function initializeAccount(){
 host.JSGAccountStatus.prepare();navigation.prepare();host.JSGAccountDashboard.prepare();host.JSGAccountSaved.prepare();host.JSGAccountLedger.prepare();authentication.prepare();
 Object.assign(accountElements,{notice:plannerEl('accountNotice'),auth:plannerEl('accountAuth'),authGrid:plannerEl('accountAuthGrid'),dashboard:plannerEl('accountDashboard'),resetRequestForm:plannerEl('passwordResetRequestForm'),resendForm:plannerEl('verificationResendForm'),resetForm:plannerEl('passwordResetForm')});initializePlanner();
 host.addEventListener('languageChanged',changed);changeLanguage(currentLanguage);
 const authParams=new URLSearchParams(host.location.search),resetState=authParams.get('reset');if(resetState){showLoggedOut();if(resetState==='1'){showAuthFollowup(accountElements.resetForm,{hidePrimary:true});(accountElements.resetForm.elements.namedItem('password') as HTMLInputElement).focus();}else{showAccountNotice(accountT('resetInvalidNotice'),true);clearAuthQuery();}return;}
 const initialGeneration=authentication.generation();let entered=false;
 try{const payload=await accountApi('/api/auth/me');if(!authentication.sessionActive(initialGeneration))return;entered=true;await showLoggedIn(payload);if(!authentication.sessionActive(initialGeneration+1))return;}catch(error){
  if(entered){if(!authentication.sessionActive(initialGeneration+1))return;}
  else{const controlledLogout=error instanceof AccountApiError&&error.status===401&&!accountState.user&&authentication.generation()===initialGeneration+1;if(!authentication.sessionActive(initialGeneration)&&!controlledLogout)return;if(!(error instanceof AccountApiError)||error.status!==401)showAccountNotice(localizedError(error),true);if(!accountState.user)showLoggedOut();}
 }
 if(authParams.get('verified')==='1'){showAccountNotice(accountT('emailVerifiedNotice'));clearAuthQuery();}else if(authParams.get('verification')==='invalid'){showAuthFollowup(accountElements.resendForm);showAccountNotice(accountT('verificationInvalidNotice'),true);clearAuthQuery();}
}
// Retained classic integrations resolve these same services/state, not a second
// bootstrap or a compatibility store. Auth/profile controls are solely JSX-owned.
Object.assign(host,{accountState,accountElements,accountT,accountLocale,showAccountNotice,localizedError,accountApi,showLoggedOut,hideAuthFollowups,showAuthFollowup,clearAuthQuery,requestedAccountContinuation,showLoggedIn,selectedPlan,formatMoney,formatDate,todayLocal,loadAccountData,loadEntries,renderPlanSelector,renderSummary,fillPlanForm,renderEntries,savedItemDestination,renderSavedItems,renderChecklist,renderAccount,savePlan,deletePlan,saveEntry,deleteEntry,updateChecklistItem,readLocalJson,localImportData,initializeAccount});
function changed(){if(!retired&&accountState.user)renderAccount();}
function retire(){if(retired)return;retired=true;host.JSGAccountStatus.retire();navigation.retire();authentication.retire();accountState.user=null;accountState.csrfToken='';accountState.plans=[];accountState.entries=[];accountState.savedItems=[];accountState.savedCursor=null;accountState.savedLoading=false;accountState.checklistItems=[];accountState.selectedPlanId=null;host.removeEventListener('languageChanged',changed);host.removeEventListener('pagehide',hide);}
function hide(event:PageTransitionEvent){if(!event.persisted)retire();}
host.JSGAccountCore=Object.freeze({active:()=>!retired,retire});host.addEventListener('pagehide',hide);
void initializeAccount();
