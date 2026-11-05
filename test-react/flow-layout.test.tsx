import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act} from 'react';
import {flushSync} from 'react-dom';
import {bindResultShell} from '../frontend/route/result-shell-binding';
import {schoolLayoutCopy} from '../frontend/route/journey-layout-copy';

async function fixture(t:TestContext){
 const dom=new JSDOM('<main><section id="result"><form><fieldset><label>School<input name="school" value="kept"></label><textarea name="note">Original</textarea></fieldset></form><div class="route-catalog"></div><div class="next-route-panel"></div><div class="flow-controls"></div></section></main>',{url:'https://guide.example',pretendToBeVisual:true}),w=dom.window;
 for(const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
 Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});w.HTMLElement.prototype.scrollIntoView=function(){};
 const {createRoot}=await import('react-dom/client'),container=w.document.querySelector<HTMLElement>('#result')!,roots=new Map<HTMLElement,ReturnType<typeof createRoot>>(),callbacks=new Map<HTMLElement,()=>void>();
 let shell!:ReturnType<typeof bindResultShell>;
 act(()=>{shell=bindResultShell(container,null,{render(host,content){let root=roots.get(host);if(!root){root=createRoot(host);roots.set(host,root);}flushSync(()=>root!.render(content));},cleanup(host,callback){callbacks.set(host,callback);}});});
 const flow=shell.flowLayout()!,retire=()=>act(()=>{for(const[host,root]of roots){callbacks.get(host)?.();root.unmount();}roots.clear();callbacks.clear();});
 t.after(()=>{retire();w.close();});return{w,container,roots,shell,flow,retire};
}
test('folds share one result root and retain fields, focus, FormData and listeners across wrapper changes',async t=>{
 const f=await fixture(t),form=f.container.querySelector('form')!,fields=form.querySelector('fieldset')!,input=form.querySelector('input')!,note=form.querySelector('textarea')!;
 input.focus();note.value='Typed text';let changes=0;input.addEventListener('change',()=>changes++);
 let fold!:HTMLElement;act(()=>{fold=f.flow.fold(fields,'<img src=x onerror=alert(1)>')!;});
 assert.ok(fold);assert.equal(form.querySelector('input'),input);assert.equal(f.w.document.activeElement,input);assert.equal(f.container.querySelector('img'),null);
 act(()=>{f.flow.patch(fold,{flowAt:'2',note:'Details'});f.flow.visibility(0);});assert.equal(fold.classList.contains('flow-off'),true);
 let panel!:HTMLElement;act(()=>{panel=f.flow.staticPanel(fold,'h4')!;});assert.equal(panel.tagName,'SECTION');assert.equal(f.container.querySelectorAll('.flow-details').length,1);
 assert.equal(form.querySelector('textarea'),note);assert.equal(note.value,'Typed text');assert.equal(f.w.document.activeElement,input);
 input.dispatchEvent(new f.w.Event('change'));assert.equal(changes,1);assert.equal(new f.w.FormData(form).get('school'),'kept');assert.equal(new f.w.FormData(form).get('note'),'Typed text');assert.equal(f.roots.size,1);
 act(()=>f.flow.visibility(2));assert.equal(panel.classList.contains('flow-off'),false);
});
test('invalid fold patches are atomic and foreign, detached or retired scopes cannot acquire an owner',async t=>{
 const f=await fixture(t),fields=f.container.querySelector('fieldset')!;let fold!:HTMLElement;
 act(()=>{fold=f.flow.fold(fields,'Kept')!;});const before=f.container.innerHTML;
 assert.throws(()=>act(()=>f.flow.patch(fold,{kind:'script'})));assert.equal(f.container.innerHTML,before);
 assert.equal(f.flow.fold(f.w.document.createElement('div'),'Foreign'),null);
 const parent=f.container.parentElement!;f.container.remove();assert.equal(f.flow.patch(fold,{label:'Detached'}),false);parent.append(f.container);
 f.retire();assert.equal(f.flow.patch(fold,{label:'Retired'}),false);assert.equal(f.flow.schoolLayout(schoolLayoutCopy.en),null);
});
test('school columns borrow whole nodes, restore exact positions and handle a refreshed catalogue',async t=>{
 const f=await fixture(t),form=f.container.querySelector('form')!,catalogue=f.container.querySelector<HTMLElement>('.route-catalog')!,panel=f.container.querySelector<HTMLElement>('.next-route-panel')!,controls=f.container.querySelector<HTMLElement>('.flow-controls')!,input=form.querySelector('input')!;
 const targets={left:null,advice:null,study:form,catalogue,compare:null,controls,panel};let view!:NonNullable<ReturnType<typeof f.flow.schoolLayout>>;
 act(()=>{view=f.flow.schoolLayout(schoolLayoutCopy.jp)!;});input.focus();act(()=>view.place(true,targets));
 assert.equal(f.container.querySelector('.school-step-main > form'),form);assert.equal(f.w.document.activeElement,input);assert.equal(f.container.querySelectorAll('.school-step-help').length,1);
 const fresh=f.w.document.createElement('section');fresh.className='route-catalog';form.after(fresh);catalogue.remove();act(()=>view.place(true,{...targets,catalogue:fresh}));
 act(()=>view.place(false,{...targets,catalogue:fresh}));assert.equal(form.parentElement,f.container);assert.equal(form.nextElementSibling,fresh);assert.equal(panel.parentElement,f.container);assert.equal(controls.parentElement,f.container);
 assert.equal(f.container.querySelector<HTMLElement>('.school-step-main')!.hidden,true);assert.equal(f.roots.size,1);
});
test('navigation actions respect busy state, actual locks, detach and retirement',async t=>{
 const f=await fixture(t),calls:number[]=[],data={journey:true,progress:'Progress',back:'Back',restart:'Reset',next:['Next'],steps:[{title:'School',buttonTitle:'School',target:'school'},{title:'Plan',buttonTitle:'Plan',target:'plan'}]},view={current:0,busy:false,heading:'School',hint:'Hint'};
 let nav!:ReturnType<typeof f.flow.mountNavigation>;act(()=>{nav=f.flow.mountNavigation(data,view,{onNavigate:index=>calls.push(index),onRestart:()=>calls.push(-1)});});
 const button=f.container.querySelector<HTMLButtonElement>('[data-flow-next]')!;act(()=>button.click());assert.deepEqual(calls,[1]);
 act(()=>nav.update({...view,busy:true}));act(()=>button.click());assert.deepEqual(calls,[1]);act(()=>nav.update(view));
 f.container.setAttribute('inert','');act(()=>button.click());assert.deepEqual(calls,[1]);f.container.removeAttribute('inert');
 const parent=f.container.parentElement!;f.container.remove();act(()=>button.click());assert.deepEqual(calls,[1]);parent.append(f.container);
 const before=f.container.innerHTML;assert.throws(()=>act(()=>nav.update({...view,current:9})));assert.equal(f.container.innerHTML,before);
 f.retire();assert.equal(nav.update(view),false);act(()=>button.click());assert.deepEqual(calls,[1]);
});
