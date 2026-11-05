import {JSDOM} from 'jsdom';
import {createContext,runInContext} from 'node:vm';

/** All requests and credentials here are synthetic. No account, real token,
 * database, browser storage or remote service is accessed by this fixture. */
export async function runAccessCases({html,script,install}){
 const frames=[];
 const tick=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);};
 async function fixture(suffix=''){
  const dom=new JSDOM(html,{url:'https://guide.example/account.html'+suffix,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document,calls=[],navigation=[],errors=[];
  let respond=async()=>({ok:true,status:202,json:async()=>({accepted:true})});
  const location={get search(){return w.location.search;},assign:path=>navigation.push(path)},history={replaceState:(_state,_unused,path)=>w.history.replaceState(null,'',path)};
  const fetch=async(path,options)=>{calls.push({path,options:{...options,headers:{...options.headers}}});return respond(path,options);};
  const runtime=new Proxy(w,{get(target,key){if(key==='location')return location;if(key==='history')return history;if(key==='fetch')return fetch;return Reflect.get(target,key,target);}});
  const context=createContext({window:runtime,document:d,location,history,fetch,FormData:w.FormData,URLSearchParams:w.URLSearchParams,URL:w.URL,navigator:w.navigator,HTMLElement:w.HTMLElement,HTMLInputElement:w.HTMLInputElement,Event:w.Event,CustomEvent:w.CustomEvent,console:{...console,error:(...args)=>errors.push(args.map(String).join(' '))},setTimeout,clearTimeout,setInterval,clearInterval,setImmediate,clearImmediate,requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w),performance});
  const binding=install?await install(runtime):runInContext(script,context);
  const input=(view,name)=>d.querySelector('#access'+view).elements.namedItem(name);
  const fill=(view,values)=>{for(const[name,value]of Object.entries(values))input(view,name).value=value;};
  const submit=view=>d.querySelector('#access'+view).dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  function tree(node){if(node.nodeType===3){const value=node.textContent.replace(/\s+/g,' ').trim();return value?{text:value}:null;}if(node.nodeType!==1)return null;return{tag:node.localName,attributes:[...node.attributes].map(({name,value})=>[name,value]).sort(([a],[b])=>a.localeCompare(b)),children:[...node.childNodes].map(tree).filter(Boolean)};}
  const frame=label=>{const focused=d.activeElement;frames.push({label,tree:tree(d.querySelector('main')),forms:[...d.querySelectorAll('form')].map(form=>({id:form.id,hidden:form.hidden,controls:[...form.elements].map(element=>({tag:element.tagName,name:element.name,type:element.type,value:element.value,disabled:element.disabled,required:element.required,valid:element.validity?.valid}))})),focus:focused?.closest('form')?.id+':'+focused?.getAttribute('name'),url:w.location.href,navigation:[...navigation],calls:structuredClone(calls)});};
  const close=()=>{binding?.retire?.();w.close();if(errors.length)throw Error(errors.join('\n'));};
  return{w,d,calls,navigation,fill,submit,frame,close,response:value=>{respond=value;}};
 }
 for(const[suffix,label]of [['','initial'],['?reset=1','reset-ready'],['?reset=invalid','reset-invalid'],['?reset=0','reset-zero'],['?reset=1&reset=invalid','reset-first-value']]){const f=await fixture(suffix);f.frame(label);f.close();}
 {
  const f=await fixture();f.d.querySelector('#ownerAccess').open=true;f.d.querySelector('#showRecovery').click();f.frame('show-recovery');f.d.querySelector('[data-show-login]').click();f.frame('recovery-back');f.close();
  const r=await fixture('?reset=1');r.d.querySelectorAll('[data-show-login]')[1].click();r.frame('reset-back');r.close();
 }
 const responses=[['unauthorized',401,{error:{code:'UNAUTHORIZED'}}],['forbidden',403,{}],['rate-limit',429,{}],['validation',400,{error:{code:'VALIDATION_ERROR'}}],['invalid-token',400,{error:{code:'RESET_TOKEN_INVALID'}}],['server-error',500,{error:{code:'<img src=x onerror=alert(1)>'}}],['bad-json',502,null],['offline',0,{}],['success',200,{accepted:true}]];
 for(const view of ['Login','Recovery','Reset'])for(const[name,status,payload]of responses){
  const f=await fixture(view==='Reset'?'?reset=1':'');if(view==='Recovery')f.d.querySelector('#showRecovery').click();
  f.fill(view,view==='Recovery'?{email:'owner@example.test'}:view==='Reset'?{password:'Synthetic-access-2026',passwordConfirm:'Synthetic-access-2026'}:{email:'owner@example.test',password:'Synthetic-access-2026'});
  f.response(async()=>{if(!status)throw Error('Synthetic offline');return{ok:status<400,status,json:async()=>{if(payload===null)throw Error('Synthetic invalid JSON');return payload;}};});
  f.submit(view);f.frame(view+'-'+name+'-pending');await tick();f.frame(view+'-'+name);f.close();
 }
 {
  const f=await fixture('?reset=1');f.fill('Reset',{password:'Synthetic-access-2026',passwordConfirm:'Different-access-2026'});f.submit('Reset');await tick();f.frame('reset-mismatch');f.fill('Reset',{passwordConfirm:'Synthetic-access-2026'});f.submit('Reset');await tick();f.frame('reset-corrected');f.close();
 }
 {
  const f=await fixture();let finish;f.response(()=>new Promise(resolve=>{finish=resolve;}));f.fill('Login',{email:'owner@example.test',password:'Synthetic-access-2026'});f.fill('Reset',{password:'Hidden-form-2026',passwordConfirm:'Hidden-form-2026'});f.submit('Login');f.submit('Login');f.submit('Recovery');f.frame('duplicate-pending');finish({ok:false,status:401,json:async()=>({})});await tick();f.frame('duplicate-complete');f.close();
 }
 return frames;
}
