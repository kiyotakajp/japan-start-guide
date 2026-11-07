import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM,VirtualConsole} from 'jsdom';
type Api=typeof import('../frontend/route/language-entry');
const source=readFileSync(new URL('../dist/client/assets/route-languages.js',import.meta.url),'utf8');
const value={question:'workTarget',position:2,total:3,title:'Work',hint:'Inspect',goal:'Work',disabled:false,copy:{question:'Question',of:'of',back:'Back',next:'Next',build:'Build',resume:'Answers stay on this device'}};
function fixture(t:TestContext){
 const errors:string[]=[],console=new VirtualConsole();console.on('error',v=>errors.push(String(v)));console.on('jsdomError',v=>errors.push(String(v)));
 const dom=new JSDOM('<main class="route-app"><section class="route-intro"></section><div class="route-progress-wrap"></div><div id="routeStartup"></div><form><div id="routeFormError"></div><header class="route-step-heading"></header><input name="draft" value="keep"><footer class="route-form-actions"></footer></form><section id="routeResult" hidden></section><aside id="sibling">keep</aside></main>',{url:'https://guide.example/personal-route.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console});
 const w=dom.window,d=w.document;w.eval(source);const api=(w as unknown as {JSGRouteLanguages:Api}).JSGRouteLanguages;
 t.after(()=>{api.unmountSummaries(d.documentElement);w.close();assert.deepEqual(errors,[]);});
 return{w,d,api,errors,form:d.querySelector('form')!,header:d.querySelector<HTMLElement>('header')!,footer:d.querySelector<HTMLElement>('footer')!};
}
test('adopted whole resume target returns before framework disposal, retires once and preserves siblings',t=>{
 const f=fixture(t);let actions=0;const frame=f.api.mountQuizFrame(f.form,{onNext:()=>actions++,onBack:()=>actions++})!;frame.update(f.header,value);
 const note=f.d.querySelector('.quiz-resume')!,next=f.d.querySelector<HTMLButtonElement>('#routeNext')!;f.footer.prepend(note);const sibling=f.d.getElementById('sibling');
 f.api.unmountSummaries(f.form);next.click();assert.equal(actions,0);assert.equal(frame.update(f.header,value),false);assert.equal(f.d.querySelector('.quiz-frame-controls,.quiz-resume'),null);assert.equal(f.d.getElementById('sibling'),sibling);
 frame.destroy();frame.destroy();assert.equal(f.api.mountQuizFrame(f.form,{onNext(){},onBack(){}}),null);
});
test('detached document branches can dispose a moved whole paragraph without React NotFoundError or callbacks',t=>{
 const f=fixture(t),frame=f.api.mountQuizFrame(f.form,{onNext:()=>assert.fail('Retired'),onBack(){}})!;frame.update(f.header,value);f.footer.prepend(f.d.querySelector('.quiz-resume')!);
 const next=f.d.querySelector<HTMLButtonElement>('#routeNext')!;f.d.querySelector('main')!.remove();frame.destroy();next.click();assert.equal(f.form.querySelector('.quiz-frame-controls,.quiz-resume'),null);assert.equal(frame.update(f.header,null),false);
});
test('complete JSX storage notice preserves identity/localization and its logical root retires the existing planner cohort',t=>{
 const f=fixture(t);let retired=0;const data={language:'en',intro:{eyebrow:'Path',title:'Japan',text:'Plan',privacy:'Local'},validation:'required',login:'Sign in',failed:'failed'};
 const shell=f.api.mountPlannerShell(f.form,f.d.getElementById('routeResult')!,data,{onContinue(){},onReady(){},onRetire:()=>retired++})!;
 shell.storageWarning();const notice=f.d.getElementById('routeStorageWarning')!;assert.equal(f.d.querySelector('main')!.firstElementChild,notice);shell.localize({...data,language:'jp'});shell.storageWarning();assert.equal(f.d.getElementById('routeStorageWarning'),notice);assert.doesNotMatch(notice.textContent!,/[А-Яа-я]/);
 f.api.unmount(notice);assert.equal(retired,1);assert.equal(f.d.getElementById('routeStorageWarning'),null);shell.storageWarning();assert.equal(f.d.getElementById('routeStorageWarning'),null);shell.destroy();assert.equal(retired,1);
});
test('wrapper reconciliation keeps real draft input identity/value/caret, exact parentage and action identity',t=>{
 const f=fixture(t),frame=f.api.mountQuizFrame(f.form,{onNext(){},onBack(){}})!;frame.update(f.header,value);
 const draft=f.form.querySelector<HTMLInputElement>('input')!,next=f.d.querySelector('#routeNext'),controls=f.footer.firstElementChild,note=f.form.nextElementSibling;draft.value='private draft';draft.focus();draft.setSelectionRange(2,5);
 f.footer.prepend(note!);frame.update(f.header,{...value,title:'次へ',copy:{...value.copy,resume:'この端末'}});
 assert.equal(f.d.querySelector('#routeNext'),next);assert.equal(f.footer.querySelector('.quiz-frame-controls'),controls);assert.equal(f.footer.querySelector('.quiz-resume'),note);assert.equal(f.d.activeElement,draft);assert.equal(draft.value,'private draft');assert.equal(draft.selectionStart,2);assert.equal(draft.selectionEnd,5);frame.destroy();
});
test('visibility retains the environment native hidden-property round trip without React coercion or warnings',t=>{
 const f=fixture(t),frame=f.api.mountQuizFrame(f.form,{onNext:()=>assert.fail('Hidden next'),onBack(){}})!;
 f.form.hidden='until-found';frame.update(f.header,value);
 // Older jsdom reflects hidden as a boolean even though the DOM typing also
 // supports until-found. Compare with its native setter, not a simulated browser.
 const probe=f.d.createElement('p');probe.hidden=f.form.hidden;
 assert.equal(f.d.querySelector('.quiz-resume')!.getAttribute('hidden'),probe.getAttribute('hidden'));f.d.querySelector<HTMLButtonElement>('#routeNext')!.click();
 f.form.hidden=false;frame.update(f.header,value);assert.equal(f.d.querySelector('.quiz-resume')!.hasAttribute('hidden'),false);frame.destroy();
});
test('a foreign element with the same notice ID never becomes the framework lifetime target',t=>{
 const f=fixture(t),foreign=f.d.createElement('p');foreign.id='routeStorageWarning';foreign.textContent='foreign';f.d.body.prepend(foreign);let retired=0;
 const shell=f.api.mountPlannerShell(f.form,f.d.getElementById('routeResult')!,{language:'en',intro:{eyebrow:'Path',title:'Japan',text:'Plan',privacy:'Local'},validation:'required',login:'Sign in',failed:'failed'},{onContinue(){},onReady(){},onRetire:()=>retired++})!;
 shell.storageWarning();const own=f.d.querySelector('main')!.firstElementChild!;assert.notEqual(own,foreign);f.api.unmount(foreign);assert.equal(retired,0);assert.equal(foreign.textContent,'foreign');
 shell.destroy();assert.equal(retired,1);assert.equal(own.isConnected,false);assert.equal(foreign.isConnected,true);assert.equal(foreign.textContent,'foreign');foreign.remove();
});
