import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act} from 'react';
import {flushSync} from 'react-dom';
import {bindResultShell} from '../frontend/route/result-shell-binding';
import {journeyHousingSchema} from '../frontend/route/journey-housing';
import type {JourneyHousingData} from '../frontend/route/journey-housing';
import type {HousingOwner,HousingLayoutConfig} from '../frontend/route/journey-housing-owner';
import type {Language} from '../frontend/route/languages';
import {housingCopy,housingDesign} from '../frontend/route/journey-housing-copy';

function packet(language:Language):JourneyHousingData{
 const stage={key:'first',type:'dorm',city:'Osaka',cityLabel:'Osaka',fromLabel:'',months:12,start:'2028-04',end:'2029-04',rent:40000,utilities:9000,management:0,monthly:49000,setup:105000,upfront:154000,renewal:0,total:693000,moving:null,source:'https://school.example/',checked:'2026-10-22',basis:'Planning reference',note:null};
 return journeyHousingSchema.parse({language,copy:housingCopy[language],design:housingDesign[language],busy:false,incomplete:false,approximate:false,overlap:null,total:1594000,gap:null,stages:[stage,{...stage,key:'work',type:'apartment',months:3,city:'Tokyo',cityLabel:'Tokyo'}],sources:[]});
}
async function fixture(t:TestContext,language:Language='en'){
 const dom=new JSDOM('<form id="routeForm"></form><main><section id="result"><section class="flow-future"></section><section id="route-overview"></section></section></main>',{url:'https://guide.example',pretendToBeVisual:true}),w=dom.window;
 for(const key of ['window','document','HTMLElement','HTMLSelectElement','HTMLDetailsElement','Element','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
 Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});const{createRoot}=await import('react-dom/client'),roots=new Map<HTMLElement,ReturnType<typeof createRoot>>(),cleanups=new Map<HTMLElement,()=>void>(),scope=w.document.querySelector<HTMLElement>('#result')!;
 let cohort!:ReturnType<typeof bindResultShell>,owner!:HousingOwner,busy=false;const calls:unknown[]=[],actions={busy:()=>busy,type:(key:string,value:string)=>calls.push([key,value]),buffer:(value:number)=>calls.push(value)};
 const config:HousingLayoutConfig={language,stage:4,title:housingCopy[language].title,future:scope.querySelector('.flow-future')!,overview:scope.querySelector('#route-overview')!};
 act(()=>{cohort=bindResultShell(scope,null,{render(host,content){let root=roots.get(host);if(!root){root=createRoot(host);roots.set(host,root);}flushSync(()=>root!.render(content));},cleanup:(host,retire)=>cleanups.set(host,retire)});owner=cohort.attachHousing(config,actions)!;cohort.flowLayout()!.fold(owner.snapshot().targets.report,housingCopy[language].grand,'journey-housing-report');owner.update(packet(language));});
 const retire=()=>act(()=>{for(const[host,root]of roots){cleanups.get(host)?.();root.unmount();}roots.clear();cleanups.clear();});t.after(()=>{retire();w.close();});
 const change=(selector:string,value:string)=>act(()=>{const field=scope.querySelector<HTMLSelectElement>(selector)!;field.value=value;field.dispatchEvent(new w.Event('change',{bubbles:true}));});
 return{w,scope,roots,cohort,owner,config,actions,calls,change,retire,setBusy:(value:boolean)=>{busy=value;}};
}
for(const language of ['ru','en','jp'] as const)test('one root owns both housing hosts and retains native focus/disclosures '+language,async t=>{
 const f=await fixture(t,language),host=f.owner.snapshot().targets.host!,report=f.owner.snapshot().targets.report!,field=host.querySelector<HTMLSelectElement>('select')!,details=host.querySelector<HTMLDetailsElement>('details')!,data=packet(language);
 assert.equal(f.roots.size,1);assert.equal(report.querySelector('input,button,select,label,details,[id]'),null);assert.equal(host.previousElementSibling,f.config.future);details.open=true;field.focus();data.stages[0]!.rent=50000;act(()=>f.owner.update(data));assert.equal(host.querySelector('select'),field);assert.equal(f.w.document.activeElement,field);assert.equal(details.open,true);assert.deepEqual(f.calls,[]);
 act(()=>f.owner.stage(5));assert.ok(host.classList.contains('flow-off'));act(()=>f.owner.stage(4));assert.equal(host.classList.contains('flow-off'),false);assert.equal(f.scope.querySelectorAll('.journey-auto-housing').length,1);assert.equal(f.scope.querySelectorAll('[data-journey-housing-root]').length,2);assert.equal(f.roots.size,1);
});
test('housing controls forward one explicit choice, while callbacks and packet save locks cannot write',async t=>{
 const f=await fixture(t);f.change('[data-housing-type="first"]','share');assert.deepEqual(f.calls,[['first','share']]);f.change('[data-housing-buffer]','12');assert.equal(f.calls[1],12);
 f.setBusy(true);f.change('[data-housing-type="first"]','apartment');assert.equal(f.calls.length,2);f.setBusy(false);const data=packet('en');data.busy=true;act(()=>f.owner.update(data));f.change('[data-housing-buffer]','24');assert.equal(f.calls.length,2);assert.ok([...f.scope.querySelectorAll<HTMLButtonElement|HTMLSelectElement>('.journey-auto-housing button,.journey-auto-housing select')].every(node=>node.disabled));
});
test('hidden, inert and disabled ancestors block even directly dispatched housing actions',async t=>{
 const f=await fixture(t),field=f.scope.querySelector<HTMLSelectElement>('[data-housing-type="first"]')!;
 for(const attr of ['hidden','inert']){f.scope.setAttribute(attr,'');f.change('[data-housing-type="first"]','share');assert.equal(f.calls.length,0);f.scope.removeAttribute(attr);}
 const fieldset=f.w.document.createElement('fieldset');field.before(fieldset);fieldset.disabled=true;fieldset.append(field);act(()=>f.owner.snapshot().actions.type('first','share'));assert.equal(f.calls.length,0);fieldset.before(field);fieldset.remove();f.change('[data-housing-type="first"]','share');assert.equal(f.calls.length,1);
});
test('detached and retired housing owners cannot change settings or revive after update',async t=>{
 const f=await fixture(t),host=f.owner.snapshot().targets.host!,parent=host.parentElement!;host.remove();act(()=>f.owner.snapshot().actions.type('first','share'));assert.equal(f.calls.length,0);assert.equal(f.owner.update(packet('en')),false);parent.append(host);
 act(()=>f.owner.retire());assert.equal(f.owner.update(null),false);assert.equal(f.owner.stage(4),false);act(()=>f.owner.snapshot().actions.buffer(12));assert.equal(f.calls.length,0);
});
test('malformed or locale-mismatched housing refreshes and duplicate mounts leave the existing view intact',async t=>{
 const f=await fixture(t),before=f.scope.innerHTML,data=packet('en');assert.throws(()=>act(()=>f.owner.update({...data,stages:[...data.stages,data.stages[0]]})));assert.equal(f.scope.innerHTML,before);assert.throws(()=>act(()=>f.owner.update(packet('jp'))));assert.equal(f.scope.innerHTML,before);assert.throws(()=>act(()=>f.cohort.attachHousing(f.config,f.actions)));assert.equal(f.scope.innerHTML,before);
});
test('currency conversion uses the current zero amount and refuses busy, forged and retired triggers',async t=>{
 const f=await fixture(t),values:unknown[]=[];f.w.addEventListener('jsg:convert-yen',event=>values.push((event as CustomEvent).detail.text));const button=f.scope.querySelector<HTMLButtonElement>('[data-housing-cost="management"] button')!;act(()=>button.click());assert.deepEqual(values,['0 JPY']);
 f.setBusy(true);act(()=>button.click());assert.equal(values.length,1);f.setBusy(false);button.dataset.yen='999';act(()=>f.owner.snapshot().actions.convert(0,button));assert.equal(values.length,1);button.dataset.yen='0';act(()=>f.owner.retire());act(()=>button.click());assert.equal(values.length,1);
});
test('housing text is escaped and teardown returns moved JSX targets before root disposal',async t=>{
 const f=await fixture(t),data=packet('en');data.stages[0]!.cityLabel='<img src=x onerror=bad()>';data.stages[0]!.source='javascript:bad()';act(()=>f.owner.update(data));assert.equal(f.scope.querySelector('img,script,a[href^="javascript:"]'),null);assert.match(f.scope.textContent!,/<img src=x/);f.retire();assert.equal(f.scope.querySelector('.journey-auto-housing,[data-journey-housing-root]'),null);assert.equal(f.roots.size,0);assert.equal(f.owner.active(),false);
});
