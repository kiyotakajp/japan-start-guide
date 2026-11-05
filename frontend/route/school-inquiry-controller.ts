import {schoolInquiryCopy} from './school-inquiry-copy';
import type {SchoolInquiryCopy} from './school-inquiry-copy';
import type {SchoolInquiryDraft} from './school-inquiry-model';
import type {Language} from './languages';
import {resultHref} from './ResultIntroduction';

export interface SchoolInquiryConfig {
 language:Language; japanese:string|null; read:()=>unknown;
 build:(state:unknown,answers:{japanese:string|null},language:Language)=>unknown;
 write:(value:string)=>Promise<void>;
}
export interface SchoolInquiryView {
 copy:SchoolInquiryCopy;language:Language;uiLanguage:Language;hidden:boolean;disabled:boolean;
 value:string;letterLanguage:string|undefined;href:string|null;linkHidden:boolean;status:string;
}
interface Ports {active:()=>boolean;paint:()=>void;scope:HTMLElement}
function draftPacket(value:unknown,language:Language):SchoolInquiryDraft|null {
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const item=value as Record<string,unknown>;
 if(Object.keys(item).some(key=>!['subject','body','website','language'].includes(key))||item.language!==language||typeof item.subject!=='string'||typeof item.body!=='string'||!(item.website===null||typeof item.website==='string'))return null;
 return {subject:item.subject,body:item.body,website:item.website,language};
}
/** Transient presentation/clipboard intentions only. No account, answer or letter store. */
export function createSchoolInquiry(config:SchoolInquiryConfig,ports:Ports) {
 const copy=schoolInquiryCopy[config.language];
 let state:SchoolInquiryView={copy,language:'en',uiLanguage:config.language,hidden:true,disabled:true,value:'',letterLanguage:undefined,href:null,linkHidden:false,status:''};
 let host:HTMLDetailsElement|null=null,retired=false,generation=0,pending:number|null=null,last='';
 const active=()=>!retired&&ports.active();
 const connected=()=>active()&&!!host&&host.isConnected&&ports.scope.contains(host);
 // Existing integrations invoke the same copy command from folded flow pages.
 const available=()=>connected()&&!!host&&!state.hidden&&!host.closest('[hidden],[inert],fieldset[disabled]');
 const paint=()=>{if(active())ports.paint();};
 function update() {
  if(!active())return false;
  const draft=draftPacket(config.build(config.read(),{japanese:config.japanese},state.language),state.language);
  if(!draft){generation++;pending=null;last='';state={...state,hidden:true,disabled:true,value:'',href:null};paint();return true;}
  const value=`${schoolInquiryCopy[state.language].subject}: ${draft.subject}\n\n${draft.body}`;
  if(value!==last){generation++;pending=null;last=value;state={...state,value,status:host?.open?copy.changed:''};}
  state={...state,hidden:false,disabled:pending!==null,letterLanguage:draft.language==='jp'?'ja':draft.language,href:draft.website?resultHref(draft.website,false):null,linkHidden:!draft.website};
  // Unsafe sources must never leave a clickable link, even from a forged model packet.
  if(draft.website&&!state.href)state={...state,linkHidden:true};
  paint();return true;
 }
 function language(value:unknown) {
  // Retained integrations may translate/change a folded or hidden draft. This
  // is presentation only, unlike the guarded user clipboard action below.
  if(!connected()||host?.closest('[inert],fieldset[disabled]')||typeof value!=='string'||!['ru','en','jp'].includes(value))return false;
  state={...state,language:value as Language};return update();
 }
 async function copyLetter() {
  if(!available()||pending!==null)return false;
  const letter=host!.querySelector('textarea'),button=host!.querySelector('button');
  if(!letter||!button||button.disabled||letter.value!==state.value)return false;
  const token=++generation,value=state.value,focus=host!.ownerDocument.activeElement;
  pending=token;state={...state,disabled:true};paint();
  const current=()=>active()&&generation===token&&pending===token&&available();
  try {await config.write(value);if(current()){state={...state,status:copy.copied};paint();}}
  catch {if(current()){
   const focused=host!.ownerDocument.activeElement;
   if(focused===focus||focused===button||focused===letter){letter.focus();letter.select();}
   state={...state,status:copy.failed};paint();
  }}
  finally {if(active()&&pending===token&&generation===token){pending=null;state={...state,disabled:state.hidden};paint();}}
  return true;
 }
 return {
  snapshot:():SchoolInquiryView=>({...state}),update,language,copy:copyLetter,
  attach:(node:HTMLDetailsElement|null)=>{host=node;},
  retire(){if(retired)return;retired=true;generation++;pending=null;host=null;last='';state={...state,value:'',href:null,status:'',hidden:true,disabled:true};},
 };
}
export type SchoolInquiryController=ReturnType<typeof createSchoolInquiry>;
