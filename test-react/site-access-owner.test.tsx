import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act} from 'react';
import type {AccessRuntime,AccessBinding} from '../frontend/access/runtime';
import {createAccessController} from '../frontend/access/controller';
import type {AccessResponse} from '../frontend/access/controller';
import {renderAccessDocument} from '../scripts/site-access-page';
async function fixture(t:TestContext,{url='',autofill=false}:{url?:string;autofill?:boolean}={}){
 const dom=new JSDOM(renderAccessDocument(),{url:'https://guide.example/account.html'+url,pretendToBeVisual:true}),w=dom.window,d=w.document,requests:string[]=[],navigation:string[]=[],errors:unknown[]=[];
 const originals=new Map<string,PropertyDescriptor|undefined>();
 for(const key of ['window','document','Node','HTMLElement','HTMLInputElement','FormData','navigator'] as const){originals.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true,writable:true});}
 originals.set('IS_REACT_ACT_ENVIRONMENT',Object.getOwnPropertyDescriptor(globalThis,'IS_REACT_ACT_ENVIRONMENT'));Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
 w.addEventListener('error',event=>errors.push(event.error));
 let respond:()=>Promise<AccessResponse>=async()=>({ok:false,status:401,json:async()=>({})});
 const runtime:AccessRuntime={document:d,location:{get search(){return w.location.search;},assign:path=>{navigation.push(path);}},history:{replaceState:(_state,_unused,path)=>w.history.replaceState(null,'',path)},fetch:(path)=>{requests.push(path);return respond();},addEventListener:w.addEventListener.bind(w) as Window['addEventListener'],removeEventListener:w.removeEventListener.bind(w) as Window['removeEventListener']};
 const input=(view:string,name:string)=>d.querySelector<HTMLInputElement>(`#access${view} [name="${name}"]`)!;
 if(autofill){input('Login','email').value='owner@example.test';input('Login','password').value='Synthetic-access-2026';}
 const {installAccessPage}=await import('../frontend/access/runtime');let binding:AccessBinding|undefined;await act(async()=>{binding=installAccessPage(runtime);});assert.ok(binding!);
 t.after(()=>{act(()=>binding?.retire());w.close();for(const[key,descriptor]of originals)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);assert.deepEqual(errors,[]);});
 return{w,d,runtime,binding:binding!,installAccessPage,requests,navigation,input,response(value:()=>Promise<AccessResponse>){respond=value;},submit:async(view:string)=>{await act(async()=>{d.querySelector<HTMLFormElement>('#access'+view)!.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));});}};
}
test('the complete server-rendered access page is usable before React and contains no private records or inline handlers',()=>{
 const html=renderAccessDocument(),dom=new JSDOM(html);try{assert.match(html,/<h1>Технические работы<\/h1>/);assert.doesNotMatch(html,/owner@example|khek|on(?:click|submit)=|<script(?![^>]*src=)/);assert.equal(dom.window.document.querySelectorAll('form').length,3);assert.equal(dom.window.document.querySelectorAll('label input').length,5);assert.equal(dom.window.document.querySelectorAll('noscript').length,1);assert.equal(dom.window.document.querySelectorAll('script').length,1);assert.equal(dom.window.document.querySelector('script')!.getAttribute('src'),'/assets/js/site-access.js');}finally{dom.window.close();}
});
test('one React form owner hydrates idempotently without erasing browser-autofilled credentials',async t=>{
 const f=await fixture(t,{autofill:true}),before=f.d.querySelector('#ownerAccess')!.innerHTML;assert.equal(f.installAccessPage(f.runtime),undefined);assert.equal(f.d.querySelector('#ownerAccess')!.innerHTML,before);assert.equal(f.input('Login','email').value,'owner@example.test');assert.equal(f.input('Login','password').value,'Synthetic-access-2026');assert.equal(f.d.querySelectorAll('form').length,3);assert.equal(f.binding.live(),true);
});
test('the synchronous request lock keeps one request and never stores a credential in React presentation state',async()=>{
 let finish!:(response:AccessResponse)=>void;const requests:string[]=[],controller=createAccessController({fetch:path=>{requests.push(path);return new Promise(resolve=>{finish=resolve;});},search:()=>'',assign:()=>{},replace:()=>{}}),secret='Synthetic-access-2026';let cleared=0;
 const request=controller.submit('Login',{email:'owner@example.test',password:secret},()=>{cleared++;});await controller.submit('Login',{email:'owner@example.test',password:secret},()=>{cleared++;});assert.equal(requests.length,1);assert.equal(controller.getSnapshot().busy,true);assert.doesNotMatch(JSON.stringify(controller.getSnapshot()),/Synthetic-access|owner@example/);finish({ok:false,status:401,json:async()=>({})});await request;assert.equal(cleared,1);assert.equal(controller.getSnapshot().busy,false);controller.retire();
});
test('bfcache suspension preserves the same live forms and their entered values',async t=>{
 const f=await fixture(t,{autofill:true});await act(async()=>{f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));});assert.equal(f.binding.live(),true);assert.equal(f.input('Login','password').value,'Synthetic-access-2026');await act(async()=>{f.d.querySelector<HTMLButtonElement>('#showRecovery')!.click();});assert.equal(f.d.querySelector<HTMLFormElement>('#accessRecovery')!.hidden,false);assert.equal(f.d.activeElement,f.input('Recovery','email'));
});
test('an authorized pending login settles after retirement but cannot redirect or repaint the departed page',async t=>{
 const f=await fixture(t,{autofill:true});let finish!:(response:AccessResponse)=>void;f.response(()=>new Promise(resolve=>{finish=resolve;}));await f.submit('Login');const password=f.input('Login','password');assert.ok([...f.d.querySelectorAll('button')].every(button=>button.disabled));await act(async()=>{f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));});assert.equal(f.binding.live(),false);const before=f.d.body.innerHTML;await act(async()=>{finish({ok:true,status:200,json:async()=>({accepted:true})});});assert.equal(f.requests.length,1);assert.deepEqual(f.navigation,[]);assert.equal(password.value,'');assert.equal(f.d.body.innerHTML,before);
});
test('a retired password-reset request still clears both secret fields without changing the new page URL',async t=>{
 const f=await fixture(t,{url:'?reset=1'});let finish!:(response:AccessResponse)=>void;f.response(()=>new Promise(resolve=>{finish=resolve;}));const password=f.input('Reset','password'),confirm=f.input('Reset','passwordConfirm');password.value=confirm.value='Synthetic-access-2026';await f.submit('Reset');await act(async()=>f.binding.retire());const before=f.d.body.innerHTML;await act(async()=>{finish({ok:true,status:200,json:async()=>({})});});assert.equal(f.requests[0],'/api/auth/password-reset/complete');assert.equal(password.value,'');assert.equal(confirm.value,'');assert.equal(f.w.location.search,'?reset=1');assert.equal(f.d.body.innerHTML,before);
});
test('an absent public access host does not install another root or invoke requests',async t=>{
 const f=await fixture(t);await act(async()=>f.binding.retire());f.d.querySelector('#ownerAccess')!.remove();assert.equal(f.installAccessPage(f.runtime),undefined);assert.deepEqual(f.requests,[]);
});
test('untrusted error payloads and URL destinations cannot create HTML, reveal accounts or redirect',async t=>{
 const f=await fixture(t,{url:'?reset=invalid&next=https://attacker.example/'});f.input('Recovery','email').value='owner@example.test';f.response(async()=>({ok:false,status:500,json:async()=>({error:{code:'<img src=x onerror=alert(1)>'}})}));await f.submit('Recovery');assert.match(f.d.querySelector('#accessStatus')!.textContent!,/не удалось выполнить/);assert.equal(f.d.querySelectorAll('img').length,0);f.response(async()=>({ok:false,status:400,json:async()=>null}));await f.submit('Recovery');assert.match(f.d.querySelector('#accessStatus')!.textContent!,/Нет связи/);assert.deepEqual(f.navigation,[]);assert.equal(f.w.location.search,'?reset=invalid&next=https://attacker.example/');
});
