import {accessCopy as copy} from './copy';
export type AccessView='Login'|'Recovery'|'Reset';
export interface AccessSnapshot{readonly view:AccessView;readonly status:string;readonly busy:boolean;readonly focus:number;readonly reveal:number}
export interface AccessResponse{readonly ok:boolean;readonly status:number;json:()=>Promise<unknown>}
export interface AccessRequest{method:'POST';credentials:'same-origin';cache:'no-store';headers:{'Content-Type':'application/json'};body:string}
export interface AccessPorts{fetch:(path:string,request:AccessRequest)=>Promise<AccessResponse>;search:()=>string;assign:(path:string)=>void;replace:(path:string)=>void}
export const initialAccessSnapshot:AccessSnapshot=Object.freeze({view:'Login',status:'',busy:false,focus:0,reveal:0});
/** Presentation and request lifetime only. Credentials are never copied into
 * state, storage or URLs. Server policy, sessions and reset cookies stay canonical. */
export function createAccessController(ports:AccessPorts){
 let state=initialAccessSnapshot,retired=false,started=false;
 const listeners=new Set<()=>void>();
 const update=(patch:Partial<AccessSnapshot>)=>{state=Object.freeze({...state,...patch});if(!retired)for(const notify of listeners)notify();};
 function show(view:AccessView){if(!retired)update({view,status:'',focus:state.focus+1});}
 function start(){
  if(retired||started)return;started=true;
  const reset=new URLSearchParams(ports.search()).get('reset');
  if(reset)update({view:reset==='1'?'Reset':'Recovery',status:reset==='1'?'':copy.invalidToken,focus:state.focus+1,reveal:state.reveal+1});
 }
 async function submit(view:AccessView,values:Readonly<Record<string,FormDataEntryValue|null>>,clearPasswords:()=>void){
  if(retired)return;
  if(view==='Reset'&&values.password!==values.passwordConfirm){update({status:copy.mismatch});return;}
  if(state.busy)return;
  const path=view==='Login'?'/api/auth/login':view==='Recovery'?'/api/auth/password-reset/request':'/api/auth/password-reset/complete';
  const data=view==='Login'?{email:values.email??null,password:values.password??null}:view==='Recovery'?{email:values.email??null}:{password:values.password??null,passwordConfirm:values.passwordConfirm??null};
  update({busy:true,status:copy.waiting});
  try{
   const response=await ports.fetch(path,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}),payload:unknown=await response.json().catch(()=>({}));
   if(!response.ok){
    // Native JSON-null errors took the same caught network/error fallback.
    if(payload==null)throw Error('Invalid error response');
    const error=typeof payload==='object'&&'error' in payload?payload.error:undefined;
    const code=error&&typeof error==='object'&&'code' in error?error.code:undefined;
    if(!retired)update({status:response.status===429?copy.rateLimit:code==='RESET_TOKEN_INVALID'?copy.invalidToken:code==='VALIDATION_ERROR'?copy.validation:[401,403].includes(response.status)?copy.unauthorized:copy.failed});
    return;
   }
   if(retired)return;
   if(view==='Login')ports.assign('/index.html');
   else if(view==='Recovery')update({status:copy.recoverySent});
   else{ports.replace('/account.html');show('Login');update({status:copy.resetComplete});}
  }catch{if(!retired)update({status:copy.offline});}
  finally{update({busy:false});clearPasswords();}
 }
 return Object.freeze({getSnapshot:()=>state,getServerSnapshot:()=>initialAccessSnapshot,subscribe(listener:()=>void){if(retired)return()=>{};listeners.add(listener);return()=>{listeners.delete(listener);};},start,show,submit,live:()=>!retired,retire(){if(retired)return;retired=true;listeners.clear();}});
}
export type AccessController=ReturnType<typeof createAccessController>;
