import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {AccountGuest,AccountAuthentication as AuthenticationPanel,AccountProfile} from './AuthPanels';
import {authRecord,decodeAccountUser} from './auth-contract';
import type {AccountAuthentication,AuthPorts,AuthUi,AuthFormId,AuthFollowup,AuthActions,AuthPresentation,AccountUser} from './auth-contract';

type BrowserWindow=Window & typeof globalThis;
const controllers=new WeakMap<Document,AccountAuthentication>();
const kinds:AuthFormId[]=['loginForm','registerForm','passwordResetRequestForm','verificationResendForm','passwordResetForm','profileForm'];
const emptyForms=():AuthUi['forms']=>({loginForm:{email:'',password:''},registerForm:{displayName:'',email:'',password:''},passwordResetRequestForm:{email:''},verificationResendForm:{email:'',password:''},passwordResetForm:{password:'',passwordConfirm:''},profileForm:{displayName:'',language:'ru'}});

/** Owns the real forms, not another account cache. Credentials live only in the
 * current document's transient draft and are cleared on logout/retirement. */
export function createAccountAuthentication(doc:Document,win:BrowserWindow,ports:AuthPorts):AccountAuthentication {
 if(doc!==win.document)throw Error('Cannot bind authentication to another document');
 const existing=controllers.get(doc);if(existing)return existing;
 let retired=false,prepared=false,epoch=0,owner:string|null=null,screen=0;
 const roots=new Map<string,{host:HTMLElement;root:Root}>();
 const ui:AuthUi={tab:'login',tabTouched:false,followup:null,hidePrimary:false,forms:emptyForms(),busy:new Set(),importing:false,loggingOut:false};
 const active=()=>!retired&&win.document===doc;
 const sessionActive=(generation:number)=>active()&&generation===epoch&&owner===(ports.state().user?.id??null)&&[...roots.values()].every(row=>row.host.isConnected);
 const form=(id:AuthFormId)=>doc.getElementById(id) as HTMLFormElement|null;
 function capture(){if(!prepared)return;for(const kind of kinds)for(const[key]of Object.entries(ui.forms[kind])){const node=form(kind)?.elements.namedItem(key);if(node instanceof win.HTMLInputElement||node instanceof win.HTMLSelectElement)ui.forms[kind][key]=node.value;}}
 function paint(captureDraft=true,only?:string){
  if(!prepared||!active())return;if(captureDraft)capture();
  const user=owner&&ports.state().user?.id===owner?ports.state().user:null;
  const p:AuthPresentation={ports,ui,user,actions:actions(epoch)};
  const components={guest:AccountGuest,auth:AuthenticationPanel,profile:AccountProfile};
  for(const[key,{root}]of roots){if(only&&only!==key)continue;flushSync(()=>root.render(createElement(components[key as keyof typeof components],{p})));}
 }
 function prepare(){
  if(!active()||prepared)return;
  const nodes={guest:doc.getElementById('accountGuestIntro'),auth:doc.getElementById('accountAuth'),profile:doc.getElementById('view-profile')};
  if(Object.values(nodes).some(node=>!node?.isConnected||node.hasAttribute('data-account-auth-owned')))return;
  for(const[key,node]of Object.entries(nodes)){node!.dataset.accountAuthOwned='';node!.dataset.summaryRoot='';roots.set(key,{host:node!,root:createRoot(node!)});}
  prepared=true;paint(false);observer.observe(doc.body,{childList:true,subtree:true});
 }
 function reset(){epoch++;screen++;owner=null;ui.forms=emptyForms();ui.busy.clear();ui.importing=false;ui.loggingOut=false;ui.followup=null;ui.hidePrimary=false;paint(false);}
 function acceptUser(user:AccountUser){capture();epoch++;screen++;owner=user.id;ui.busy.clear();ui.loggingOut=false;ui.importing=false;for(const kind of kinds)if('password'in ui.forms[kind])ui.forms[kind].password='';ui.forms.passwordResetForm.passwordConfirm='';ui.forms.profileForm={displayName:user.displayName,language:user.language};paint(false);}
 function enabled(source:HTMLElement,generation:number){
  if(!sessionActive(generation)||!source.isConnected||source.ownerDocument!==doc||![...roots.values()].some(row=>row.host.contains(source))||source.matches(':disabled,[readonly]')||source.closest('[inert],fieldset[disabled]'))return false;
  for(let node:HTMLElement|null=source;node;node=node.parentElement)if(node.hidden&&node.id!=='view-profile')return false;return true;
 }
 function tab(value:string,focus=false){if(!active())return;capture();ui.tab=value==='register'?'register':'login';ui.tabTouched=true;screen++;paint(false,'auth');if(focus)doc.getElementById(ui.tab+'Tab')?.focus();}
 function hideFollowups(){capture();ui.followup=null;ui.hidePrimary=false;screen++;paint(false,'auth');}
 function followup(node:HTMLElement,options:{hidePrimary?:boolean}={}){if(!active()||!['passwordResetRequestForm','verificationResendForm','passwordResetForm'].includes(node.id))return;capture();ui.followup=node.id as AuthFollowup;ui.hidePrimary=options.hidePrimary!==false;screen++;paint(false,'auth');form(ui.followup)?.scrollIntoView({behavior:'smooth',block:'center'});}
 function report(error:unknown,generation:number){if(sessionActive(generation))ports.notice(ports.error(error),true);}
 function showFollowup(kind:AuthFollowup,email?:string){if(email!==undefined)ui.forms[kind].email=email;paint(false,'auth');const node=form(kind);if(node)followup(node);}
 function submit(kind:AuthFormId,node:HTMLFormElement){
  const generation=epoch;if(node!==form(kind)||ui.busy.has(kind)||!enabled(node,generation))return;
  // Browser submits retain native constraint validation. Retained integrations
  // also dispatch submit directly; the unchanged server validates those values.
  capture();const values={...ui.forms[kind]},currentScreen=screen,user=ports.state().user;
  if(kind==='profileForm'&&!user)return;
  ui.busy.add(kind);paint(false,kind==='profileForm'?'profile':'auth');
  void(async()=>{try{
   const endpoint=({loginForm:'/api/auth/login',registerForm:'/api/auth/register',passwordResetRequestForm:'/api/auth/password-reset/request',verificationResendForm:'/api/auth/verification/resend',passwordResetForm:'/api/auth/password-reset/complete',profileForm:'/api/profile'} as const)[kind];
   const payload=await ports.api(endpoint,{method:kind==='profileForm'?'PATCH':'POST',body:kind==='registerForm'?{...values,language:ports.language()}:values});
   if(!sessionActive(generation))return;
   if(kind==='profileForm'){
    if(!authRecord(payload))throw Error('Invalid profile acknowledgement');const reply=decodeAccountUser(payload.user);
    if(reply.id!==user!.id||reply.language!==values.language||reply.displayName!==String(values.displayName).replace(/[\u0000-\u001F\u007F]/g,' ').replace(/\s+/g,' ').trim())throw Error('Mismatched profile acknowledgement');
    ports.state().user=reply;ui.forms.profileForm={displayName:reply.displayName,language:reply.language};if(reply.language!==ports.language())ports.changeLanguage(reply.language);ports.renderAccount();ports.notice(ports.t('profileSavedNotice'));return;
   }
   if(kind==='loginForm'||kind==='registerForm'){
    if(!authRecord(payload))throw Error('Invalid authentication acknowledgement');
    if(payload.verificationRequired===true){ports.loggedOut();showFollowup('verificationResendForm',typeof payload.email==='string'?payload.email:values.email??'');ports.notice(ports.t('accountCreatedNotice'));return;}
    decodeAccountUser(payload.user);if(typeof payload.csrfToken!=='string'||!payload.csrfToken)throw Error('Missing session acknowledgement');
    ui.forms[kind]=emptyForms()[kind];paint(false,'auth');await ports.loggedIn(payload,kind==='loginForm'?'loginSuccessNotice':'accountCreatedNotice');return;
   }
   if(kind==='passwordResetForm'){ui.forms[kind]=emptyForms()[kind];paint(false,'auth');ports.clearQuery();ports.loggedOut();ports.notice(ports.t('passwordResetNotice'));return;}
   if(currentScreen===screen){ui.forms[kind]=emptyForms()[kind];paint(false,'auth');hideFollowups();}
   ports.notice(ports.t(kind==='passwordResetRequestForm'?'resetRequestSentNotice':'verificationSentNotice'));
  }catch(error){
   if(!sessionActive(generation))return;const code=authRecord(error)?error.code:undefined;
   if(kind==='loginForm'||kind==='registerForm'){if(code==='EMAIL_NOT_VERIFIED'||code==='EMAIL_DELIVERY_FAILED')showFollowup('verificationResendForm',values.email??'');}
   if(kind==='passwordResetForm'&&code==='RESET_TOKEN_INVALID'){ports.loggedOut();ports.clearQuery();ports.notice(ports.error(error),true);return;}
   report(error,generation);
  }finally{if(sessionActive(generation)){ui.busy.delete(kind);paint(false,kind==='profileForm'?'profile':'auth');}}})();
 }
 async function logout(generation:number){
  if(ui.loggingOut||!owner||!sessionActive(generation)||!ports.confirmLeave())return;ui.loggingOut=true;paint();
  try{await ports.api('/api/auth/logout',{method:'POST'});if(!sessionActive(generation))return;ports.loggedOut();ports.notice(ports.t('logoutSuccessNotice'));}catch(error){report(error,generation);}finally{if(sessionActive(generation)){ui.loggingOut=false;paint(false,'profile');}}
 }
 async function importBrowserData(generation:number){
  if(ui.importing||!owner||!sessionActive(generation))return;const data=ports.browserData();if(!data.saved.length&&!data.tasks.length){ports.notice(ports.t('importNothingNotice'));return;}
  ui.importing=true;paint();try{let saved=0,tasks=0;for(const[kind,items]of [['saved-items',data.saved],['checklist-items',data.tasks]] as const)for(let index=0;index<items.length;index+=30){if(!sessionActive(generation))return;const payload=await ports.api(`/api/${kind}/import`,{method:'POST',body:{items:items.slice(index,index+30)}});if(!sessionActive(generation))return;if(!authRecord(payload)||typeof payload.imported!=='number'||!Number.isInteger(payload.imported)||payload.imported<0)throw Error('Invalid import acknowledgement');if(kind==='saved-items')saved+=payload.imported;else tasks+=payload.imported;}ports.imported();await ports.refresh();if(sessionActive(generation))ports.notice(ports.t('importSuccessNotice',{saved,tasks}));}catch(error){report(error,generation);}finally{if(sessionActive(generation)){ui.importing=false;paint(false,'profile');}}
 }
 function actions(generation:number):AuthActions{return{
  field:(kind,source)=>{if(!(source instanceof win.HTMLInputElement||source instanceof win.HTMLSelectElement)||!enabled(source,generation)||source.form!==form(kind)||!(source.name in ui.forms[kind]))return;ui.forms[kind][source.name]=source.value;paint(false,kind==='profileForm'?'profile':'auth');},submit,
  click:(id,source)=>{if(!enabled(source,generation))return;if(id==='loginTab'||id==='registerTab')tab(id==='loginTab'?'login':'register');else if(id==='forgotPasswordBtn'){capture();showFollowup('passwordResetRequestForm',ui.forms.loginForm.email);(form('passwordResetRequestForm')?.elements.namedItem('email') as HTMLInputElement|null)?.focus();}else if(id==='cancelPasswordResetRequestBtn'||id==='cancelVerificationResendBtn')hideFollowups();else if(id==='logoutBtn')void logout(generation);else if(id==='importBrowserDataBtn')void importBrowserData(generation);},
  key:event=>{if(!enabled(event.currentTarget,generation)||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();tab(event.key==='Home'?'login':event.key==='End'?'register':ui.tab==='login'?'register':'login',true);}
 };}
 function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('pagehide',hide);for(const{host,root}of roots.values()){flushSync(()=>root.unmount());host.removeAttribute('data-account-auth-owned');host.removeAttribute('data-summary-root');}roots.clear();prepared=false;}
 const changed=()=>paint(),hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();},observer=new win.MutationObserver(()=>{if([...roots.values()].some(row=>!row.host.isConnected))retire();});win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('pagehide',hide);
 const api=Object.freeze({prepare,render:()=>paint(),reset,retire,active,acceptUser,tab,followup,hideFollowups,generation:()=>epoch,sessionActive});controllers.set(doc,api);return api;
}
