import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act} from 'react';
import {SchoolInquiry} from '../frontend/route/SchoolInquiry';
import {createSchoolInquiry} from '../frontend/route/school-inquiry-controller';
import {inquiryFixture,closeInquiryFixtures} from '../test/helpers/school-inquiry-cases.js';

const deferred=()=>{let resolve!:()=>void,reject!:(error:Error)=>void;const promise=new Promise<void>((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
async function fixture(t:TestContext){
 const dom=new JSDOM('<main><div class="study-budget"></div><span hidden></span><aside></aside></main>',{url:'https://guide.example',pretendToBeVisual:true}),w=dom.window,d=w.document;
 for(const key of ['window','document','HTMLElement','HTMLDetailsElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
 Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
 const {createRoot}=await import('react-dom/client'),scope=d.querySelector('main')!,budget=d.querySelector<HTMLElement>('.study-budget')!,root=createRoot(d.querySelector('span')!),targets={section:scope,budget};
 let alive=true,paints=0,body='Hello Kyoto',valid=true,website:string|null='https://school.example/course',subject='Admission',packet:unknown|undefined;
 const writes:string[]=[],builds:unknown[]=[];
 let write:(text:string)=>Promise<void>=async()=>{};
 const owner=createSchoolInquiry({language:'en',japanese:'n3',read:()=>({city:'Kyoto',months:12,start:'2028-04'}),build:(state,answers,language)=>{
  builds.push({state,answers,language});return packet!==undefined?packet:valid?{subject,body,website,language}:null;
 },write:async value=>{writes.push(value);await write(value);}},{active:()=>alive,scope,paint:()=>{paints++;root.render(<SchoolInquiry controller={owner} targets={targets}/>);}});
 act(()=>{owner.update();});
 const host=scope.querySelector<HTMLDetailsElement>('.school-inquiry')!,select=host.querySelector('select')!,letter=host.querySelector('textarea')!,button=host.querySelector('button')!,status=host.querySelector('[role=status]')!,link=host.querySelector('a')!;
 const refresh=()=>act(()=>{owner.update();});
 const retire=()=>act(()=>{if(!alive)return;owner.retire();alive=false;root.unmount();});
 t.after(()=>{retire();w.close();});
 return {w,d,scope,budget,host,select,letter,button,status,link,owner,writes,builds,refresh,retire,paints:()=>paints,
  body(value:string){body=value;},subject(value:string){subject=value;},valid(value:boolean){valid=value;},website(value:string|null){website=value;},packet(value:unknown){packet=value;},write(value:(text:string)=>Promise<void>){write=value;}};
}

test('actual JSX creates one complete disclosure beside the existing budget, without another form or renderer',async t=>{
 const f=await fixture(t);assert.equal(f.budget.nextElementSibling,f.host);assert.equal(f.scope.querySelectorAll('.school-inquiry').length,1);assert.equal(f.scope.querySelectorAll('form').length,0);assert.equal(f.host.open,false);assert.equal(f.host.hidden,false);assert.equal(f.letter.readOnly,true);assert.equal(f.letter.rows,14);assert.equal(f.letter.lang,'en');assert.equal(f.select.value,'en');assert.equal(f.link.rel,'noopener noreferrer');assert.equal(f.link.target,'_blank');assert.match(f.letter.value,/Subject: Admission\n\nHello Kyoto/);assert.deepEqual((f.builds[0] as {answers:unknown}).answers,{japanese:'n3'});
});
test('refresh retains field identity, selection, open disclosure and input focus, with no clipboard side effects',async t=>{
 const f=await fixture(t);f.host.open=true;f.letter.focus();f.letter.setSelectionRange(2,8);f.refresh();f.refresh();assert.equal(f.scope.querySelector('textarea'),f.letter);assert.equal(f.scope.querySelector('select'),f.select);assert.equal(f.d.activeElement,f.letter);assert.equal(f.letter.selectionStart,2);assert.equal(f.letter.selectionEnd,8);assert.equal(f.host.open,true);assert.deepEqual(f.writes,[]);
});
test('native non-bubbling letter-language changes use the same draft without sending or saving it',async t=>{
 const f=await fixture(t);act(()=>{f.select.value='jp';f.select.dispatchEvent(new f.w.Event('change'));});assert.equal(f.select.value,'jp');assert.equal(f.letter.lang,'ja');assert.match(f.letter.value,/件名:/);act(()=>{f.select.value='ru';f.select.dispatchEvent(new f.w.Event('change'));});assert.equal(f.letter.lang,'ru');assert.match(f.letter.value,/Тема:/);assert.deepEqual(f.writes,[]);
});
test('changed route content updates an open draft and uses the existing change status',async t=>{
 const f=await fixture(t);f.host.open=true;f.body('Different campus');f.refresh();assert.match(f.letter.value,/Different campus/);assert.equal(f.status.textContent,'Letter updated from your route settings.');assert.deepEqual(f.writes,[]);
});
test('collapsed legacy copy proxies remain callable, but copy is explicit and deduplicated while pending',async t=>{
 const f=await fixture(t),job=deferred();f.write(()=>job.promise);let attempt!:Promise<boolean>;act(()=>{attempt=f.owner.copy();});assert.equal(f.host.open,false);assert.equal(f.button.disabled,true);assert.equal(await f.owner.copy(),false);assert.equal(f.writes.length,1);await act(async()=>{job.resolve();await attempt;});assert.equal(f.button.disabled,false);assert.match(f.status.textContent,/copied/);
});
test('clipboard denial selects the readonly draft and an explicit retry succeeds once',async t=>{
 const f=await fixture(t);f.write(async()=>{throw Error('Denied');});await act(async()=>{await f.owner.copy();});assert.equal(f.d.activeElement,f.letter);assert.equal(f.letter.selectionStart,0);assert.equal(f.letter.selectionEnd,f.letter.value.length);assert.match(f.status.textContent,/manually/);f.write(async()=>{});await act(async()=>{await f.owner.copy();});assert.equal(f.writes.length,2);assert.match(f.status.textContent,/copied/);
});
test('clipboard rejection does not steal focus after the user moves elsewhere',async t=>{
 const f=await fixture(t),job=deferred(),other=f.d.createElement('input');f.scope.append(other);f.write(()=>job.promise);let attempt!:Promise<boolean>;act(()=>{attempt=f.owner.copy();});other.focus();await act(async()=>{job.reject(Error('Denied'));await attempt;});assert.equal(f.d.activeElement,other);assert.match(f.status.textContent,/manually/);
});
test('late success for an earlier draft cannot overwrite current text, status or a newer pending copy',async t=>{
 const f=await fixture(t),old=deferred(),next=deferred();f.write(()=>old.promise);let first!:Promise<boolean>,second!:Promise<boolean>;act(()=>{first=f.owner.copy();});f.host.open=true;f.body('New draft');f.refresh();f.write(()=>next.promise);act(()=>{second=f.owner.copy();});await act(async()=>{old.resolve();await first;});assert.equal(f.button.disabled,true);assert.match(f.status.textContent,/updated/);assert.match(f.letter.value,/New draft/);await act(async()=>{next.resolve();await second;});assert.equal(f.button.disabled,false);assert.match(f.status.textContent,/copied/);assert.equal(f.writes.length,2);
});
test('late failure cannot select or overwrite a draft after it changes',async t=>{
 const f=await fixture(t),job=deferred();f.write(()=>job.promise);let attempt!:Promise<boolean>;act(()=>{attempt=f.owner.copy();});f.host.open=true;f.body('Replacement');f.refresh();f.select.focus();await act(async()=>{job.reject(Error('Denied'));await attempt;});assert.equal(f.d.activeElement,f.select);assert.match(f.letter.value,/Replacement/);assert.match(f.status.textContent,/updated/);assert.doesNotMatch(f.status.textContent!,/manually/);
});
test('unconfirmed or invalid study data clears the letter, closes it and cannot copy a stale request',async t=>{
 const f=await fixture(t);f.host.open=true;f.valid(false);f.refresh();assert.equal(f.host.hidden,true);assert.equal(f.host.open,false);assert.equal(f.letter.value,'');assert.equal(f.link.hasAttribute('href'),false);assert.equal(f.button.disabled,true);assert.equal(await f.owner.copy(),false);assert.deepEqual(f.writes,[]);
});
test('route invalidation retires pending clipboard authority and its late acknowledgement',async t=>{
 const f=await fixture(t),job=deferred();f.write(()=>job.promise);let attempt!:Promise<boolean>;act(()=>{attempt=f.owner.copy();});f.valid(false);f.refresh();const before=f.status.textContent;await act(async()=>{job.resolve();await attempt;});assert.equal(f.host.hidden,true);assert.equal(f.button.disabled,true);assert.equal(f.letter.value,'');assert.equal(f.status.textContent,before);
});
test('hidden, inert, disabled and detached live targets cannot use the clipboard',async t=>{
 const f=await fixture(t);for(const attribute of ['hidden','inert']){f.host.setAttribute(attribute,'');assert.equal(await f.owner.copy(),false);f.host.removeAttribute(attribute);}const fieldset=f.d.createElement('fieldset');fieldset.disabled=true;f.scope.append(fieldset);fieldset.append(f.host);assert.equal(await f.owner.copy(),false);f.scope.append(f.host);f.button.disabled=true;assert.equal(await f.owner.copy(),false);f.button.disabled=false;f.host.remove();assert.equal(await f.owner.copy(),false);f.scope.append(f.host);assert.deepEqual(f.writes,[]);
});
test('programmatic textarea tampering is not copied as the canonical letter',async t=>{
 const f=await fixture(t);f.letter.value='forged text';assert.equal(await f.owner.copy(),false);assert.deepEqual(f.writes,[]);
});
test('unknown or object-shaped letter languages are rejected without mutating the draft',async t=>{
 const f=await fixture(t),before=f.host.outerHTML;for(const value of ['fr','__proto__',null,{},['jp'],{toString:()=> 'jp'}])assert.equal(f.owner.language(value),false);assert.equal(f.host.outerHTML,before);assert.deepEqual(f.writes,[]);
});
test('hostile strings remain text and never create markup or script nodes',async t=>{
 const f=await fixture(t);f.subject('<script>bad()</script>');f.body('<img src=x onerror=bad()>');f.refresh();assert.equal(f.scope.querySelector('script,img'),null);assert.match(f.letter.value,/<script>bad/);assert.match(f.letter.value,/<img/);assert.deepEqual(f.writes,[]);
});
test('unsafe, credentialed and malformed official sources never become clickable',async t=>{
 const f=await fixture(t);for(const value of ['javascript:alert(1)','//evil.example','http://school.example','https://name:pass@school.example','https://school.example/\npath']){f.website(value);f.refresh();assert.equal(f.link.hidden,true);assert.equal(f.link.hasAttribute('href'),false);}f.website('https://school.example/course');f.refresh();assert.equal(f.link.hidden,false);assert.equal(f.link.href,'https://school.example/course');
});
test('malformed model packets cannot leave an actionable letter or an unsafe link',async t=>{
 const f=await fixture(t);for(const value of [{subject:'X',body:'Y',website:null,language:'jp'},{subject:1,body:'Y',website:null,language:'en'},{subject:'X',body:'Y',website:null,language:'en',private:'secret'},[]]){f.packet(value);f.refresh();assert.equal(f.host.hidden,true);assert.equal(f.letter.value,'');assert.equal(await f.owner.copy(),false);}assert.deepEqual(f.writes,[]);
});
test('portal teardown restores a relocated outer target before removing it, without touching adjacent content',async t=>{
 const f=await fixture(t),aside=f.scope.querySelector('aside')!;aside.append(f.host);f.retire();assert.equal(f.scope.querySelector('.school-inquiry'),null);assert.equal(f.budget.isConnected,true);assert.equal(aside.isConnected,true);assert.equal(f.owner.update(),false);assert.equal(f.owner.language('jp'),false);assert.equal(await f.owner.copy(),false);
});
test('retired owners ignore delayed clipboard results and cannot revive their draft or paint',async t=>{
 const f=await fixture(t),job=deferred();f.write(()=>job.promise);let attempt!:Promise<boolean>;act(()=>{attempt=f.owner.copy();});f.retire();const paints=f.paints();await act(async()=>{job.reject(Error('Denied'));await attempt;});assert.equal(f.paints(),paints);assert.equal(f.owner.snapshot().value,'');assert.equal(f.owner.snapshot().href,null);assert.equal(f.scope.querySelector('.school-inquiry'),null);
});
test('production mounting stays in the existing shell root and rejects foreign, detached or incomplete targets',async()=>{
 try{const f=await inquiryFixture('language','ru'),section=f.d.querySelector<HTMLElement>('.study-plan')!,before=f.d.querySelector('.school-inquiry'),answers=()=>f.answers();const first=f.w.JSGSchoolInquiry.mount(section,answers,{},'ru');const second=f.w.JSGSchoolInquiry.mount(section,answers,{},'ru');assert.equal(first,second);assert.equal(f.d.querySelectorAll('.school-inquiry').length,1);assert.equal(f.d.querySelector('.school-inquiry'),before);const foreign=new JSDOM('<section></section>');try{assert.equal(f.w.JSGSchoolInquiry.mount(foreign.window.document.querySelector('section')!,answers,{},'ru'),null);}finally{foreign.window.close();}assert.equal(f.w.JSGSchoolInquiry.mount(f.d.createElement('section'),answers,{},'ru'),null);const incomplete=f.d.createElement('section');f.d.body.append(incomplete);assert.equal(f.w.JSGSchoolInquiry.mount(incomplete,answers,{},'ru'),null);assert.equal(f.saved.length,0);assert.deepEqual(f.errors,[]);}finally{closeInquiryFixtures();}
});
