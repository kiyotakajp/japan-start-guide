import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {overviewOwnerFixture} from './helpers/overview-owner';
import {readinessCopy} from '../frontend/work/readiness-copy';
import type {ReadinessTarget} from '../frontend/work/readiness-model';
import type {ReadinessActions} from '../frontend/work/readiness-owner';
import {createSaveFeedback} from '../frontend/route/save-feedback';
import {saveControlsSchema} from '../frontend/route/SaveControls';

for(const language of ['ru','en','jp'] as const)test('readiness uses one result root and movable JSX content '+language,async t=>{
  const f=await overviewOwnerFixture(t,language,false),host=f.d.createElement('section'),opened:ReadinessTarget[]=[],copy=readinessCopy[language];
  const data={language,copy,items:[{id:'language',label:copy.language,title:copy.basicLanguage[0],body:copy.basicLanguage[1],target:'language'},{id:'qualifications',label:copy.qualifications,title:copy.degree[0],body:copy.degree[1],target:'requirements'},{id:'employer',label:copy.employer,title:copy.employerCheck[0],body:copy.employerCheck[1],target:'search'}]};
  let busy=false,retired=0;const actions:ReadinessActions={onOpen:target=>opened.push(target),busy:()=>busy,onRetire:()=>retired++};
  let owner!:ReturnType<typeof f.shell.attachReadiness>;
  act(()=>{owner=f.shell.attachReadiness(host,data,actions);});
  assert.equal(host.querySelectorAll('article').length,3);assert.equal(f.roots.size,1);host.querySelector<HTMLButtonElement>('button')!.click();assert.deepEqual(opened,[]);
  f.scope.append(host);const buttons=[...host.querySelectorAll<HTMLButtonElement>('button')];act(()=>buttons.forEach(button=>button.click()));assert.deepEqual(opened,['language','requirements','search']);
  const details=f.d.createElement('details');f.scope.append(details);details.append(host);details.open=true;buttons[0]!.focus();act(()=>owner.update());assert.equal(f.d.activeElement,buttons[0]);assert.equal(host.querySelector('button'),buttons[0]);assert.equal(details.open,true);
  // Fresh callbacks are guarded even before a repaint catches up with a lock.
  busy=true;buttons[0]!.click();assert.equal(opened.length,3);act(()=>owner.update());assert.ok(buttons.every(button=>button.disabled));busy=false;act(()=>owner.update());assert.ok(buttons.every(button=>!button.disabled));
  for(const attr of ['hidden','inert']){host.setAttribute(attr,'');buttons[0]!.click();assert.equal(opened.length,3);host.removeAttribute(attr);}
  const fieldset=f.d.createElement('fieldset');fieldset.disabled=true;host.before(fieldset);fieldset.append(host);buttons[0]!.click();assert.equal(opened.length,3);fieldset.before(host);fieldset.remove();
  host.remove();buttons[0]!.click();assert.equal(opened.length,3);f.scope.append(host);act(()=>owner.retire());buttons[0]!.click();assert.equal(opened.length,3);assert.equal(retired,1);assert.equal(owner.update(),false);assert.equal(host.querySelector('button'),null);assert.equal(f.roots.size,1);
  f.retire();assert.equal(f.roots.size,0);assert.equal(retired,1);
});

test('readiness preserves read-only hidden work-page proxies but respects actual result and saving locks',async t=>{
  const f=await overviewOwnerFixture(t),screen=f.d.createElement('div'),host=f.d.createElement('section');screen.className='work-plan-screen';screen.hidden=true;screen.append(host);f.scope.append(screen);let calls=0;
  const data={language:'en',copy:readinessCopy.en,items:['language','qualifications','employer'].map((id,index)=>({id,label:'Label',title:'Title',body:'Body',target:['language','requirements','search'][index]}))};
  const feedback=createSaveFeedback();feedback.reset('work');
  const save=saveControlsSchema.parse({language:'en',copy:{saveAccount:'Save',restart:'Reset',login:'Login',localSaved:'Local',saving:'Saving',saveFailed:'Failed',accountSaved:'Saved'},success:{career:'Career',work:'Work',travel:'Trip'}});
  act(()=>{f.shell.attachSave(feedback,save,{onSave:()=>{},onRestart:()=>{}});f.shell.attachReadiness(host,data,{onOpen:()=>calls++,busy:()=>false});});
  const button=host.querySelector<HTMLButtonElement>('button')!;act(()=>button.click());assert.equal(calls,1);
  f.scope.hidden=true;button.click();assert.equal(calls,1);f.scope.hidden=false;
  act(()=>feedback.begin());assert.equal(button.disabled,true);button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true}));assert.equal(calls,1);
  act(()=>feedback.finish('failed'));assert.equal(button.disabled,false);act(()=>button.click());assert.equal(calls,2);
});

test('foreign, occupied and invalid-language readiness targets fail atomically',async t=>{
  const f=await overviewOwnerFixture(t),host=f.d.createElement('section'),data={language:'en',copy:readinessCopy.en,items:['language','qualifications','employer'].map((id,index)=>({id,label:'Label',title:'Title',body:'Body',target:['language','requirements','search'][index]}))},actions={onOpen:()=>{},busy:()=>false};
  f.scope.append(host);act(()=>f.shell.attachReadiness(host,data,actions));const html=f.scope.innerHTML;
  assert.throws(()=>act(()=>f.shell.attachReadiness(host,data,actions)));assert.equal(f.scope.innerHTML,html);
  const foreign=f.d.createElement('section');f.d.body.append(foreign);assert.throws(()=>act(()=>f.shell.attachReadiness(foreign,data,actions)));assert.equal(foreign.childNodes.length,0);
  const empty=f.d.createElement('section');f.scope.append(empty);assert.throws(()=>act(()=>f.shell.attachReadiness(empty,{...data,language:'jp'},actions)));assert.equal(empty.childNodes.length,0);assert.equal(f.roots.size,1);
});

test('result teardown retires detached readiness callbacks before JSX unmount',async t=>{
  const f=await overviewOwnerFixture(t),host=f.d.createElement('section');let calls=0,retired=0;
  const data={language:'en',copy:readinessCopy.en,items:['language','qualifications','employer'].map((id,index)=>({id,label:'Label',title:'Title',body:'Body',target:['language','requirements','search'][index]}))};
  let owner!:ReturnType<typeof f.shell.attachReadiness>;act(()=>{owner=f.shell.attachReadiness(host,data,{onOpen:()=>calls++,busy:()=>false,onRetire:()=>retired++});});f.scope.append(host);const callback=owner.snapshot().onOpen,button=host.querySelector<HTMLButtonElement>('button')!;
  host.remove();f.retire();callback('language');button.click();assert.equal(owner.active(),false);assert.equal(owner.update(),false);assert.equal(retired,1);assert.equal(calls,0);assert.equal(host.childNodes.length,0);
});

test('late visitor startup preserves declarative Japanese-term readings in other locales without rewriting readiness data',async t=>{
  const f=await overviewOwnerFixture(t,'en',false),host=f.d.createElement('section');f.scope.append(host);
  const data={language:'en',copy:readinessCopy.en,items:['language','qualifications','employer'].map((id,index)=>({id,label:'日本語学校',title:'日本語学校',body:'日本語学校',target:['language','requirements','search'][index]}))},before=JSON.stringify(data);
  act(()=>f.shell.attachReadiness(host,data,{onOpen:()=>{},busy:()=>false}));assert.equal(host.querySelector('.visitor-term'),null);
  await act(async()=>{f.w.JSGVisitorTools={parseYen:()=>null,priceLabel:()=>''};f.d.body.append(f.d.createTextNode(''));await new Promise(setImmediate);});
  assert.ok(host.querySelector('.visitor-term'));assert.match(host.querySelector('.visitor-term-reading')!.textContent!,/nihongo/);assert.equal(JSON.stringify(data),before);assert.equal(f.roots.size,1);
});
