import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {fixture,tick} from '../test/helpers/account-planner-fixture.js';
import {savedFixtures} from '../test/helpers/account-saved-cases.js';
import {createAccountSaved} from '../frontend/account/saved-controller';
import type {SavedState,SavedRecord,SavedPorts} from '../frontend/account/saved-contract';
import type {PlannerFixture} from '../test/helpers/account-planner-fixture';
const state=(ctx:PlannerFixture)=>ctx.w.testAccount.state as unknown as SavedState;
const notes=(ctx:PlannerFixture)=>ctx.document.querySelector<HTMLElement>('[data-saved-note-id="school"]')!;
function edit(ctx:PlannerFixture,value:string){const node=notes(ctx).querySelector<HTMLTextAreaElement>('textarea')!;node.value=value;node.dispatchEvent(new ctx.w.Event('input',{bubbles:true}));return node;}
function submit(ctx:PlannerFixture){notes(ctx).querySelector('form')!.dispatchEvent(new ctx.w.Event('submit',{bubbles:true,cancelable:true}));}
async function setup(t:Parameters<typeof fixture>[0]){const ctx=await fixture(t,{empty:true,savedItems:savedFixtures()});ctx.w.testAccount.setPlannerView('saved');return ctx;}
const response=(status:number,value:unknown)=>({ok:status<400,status,json:async()=>value}) as Response;

test('the saved entry can install before account globals and prepares no fake renderer',()=>{
 const dom=new JSDOM('<main><section id="view-saved"><article class="planner-saved-panel">Untouched</article></section></main>',{url:'https://example.test/',runScripts:'outside-only'});try{dom.window.eval(readFileSync('assets/js/saved-notes.js','utf8'));dom.window.eval('JSGAccountSaved.prepare()');assert.match(dom.window.document.body.textContent!,/Untouched/);assert.equal(dom.window.eval('typeof JSGAccountReact'),'undefined');dom.window.eval('JSGAccountSaved.retire()');}finally{dom.window.close();}
});
test('opening and translating saved materials is read-only and borrows the shared runtime',async t=>{
 const ctx=await setup(t),before=JSON.stringify(state(ctx)),calls=ctx.calls.length;for(const lang of ['en','jp','ru'] as const){ctx.w.testAccount.changeLanguage(lang);ctx.w.JSGAccountSaved.render();}assert.equal(JSON.stringify(state(ctx)),before);assert.equal(ctx.calls.length,calls);assert.equal(ctx.document.querySelectorAll('[data-account-saved-owned]').length,1);assert.ok(Object.isFrozen(ctx.w.JSGAccountReact.react));assert.deepEqual(ctx.errors,[]);
});
test('search, filter and display preserve their actual controls and correctly reopen guides and routes',async t=>{
 const ctx=await setup(t),d=ctx.document,input=d.getElementById('savedSearch') as HTMLInputElement,select=d.getElementById('savedFilter') as HTMLSelectElement;
 select.value='guides';select.dispatchEvent(new ctx.w.Event('change'));assert.equal(d.querySelectorAll('#savedList article').length,1);assert.equal(d.querySelector('#savedList a')!.getAttribute('href'),'guide.html#admission');ctx.w.testAccount.changeLanguage('jp');assert.equal(d.getElementById('savedSearch'),input);assert.equal(d.getElementById('savedFilter'),select);assert.equal(select.value,'guides');d.querySelector<HTMLButtonElement>('[data-saved-display="cards"]')!.click();assert.equal(d.getElementById('savedList')!.dataset.display,'cards');
});
test('filtering out an edited card and returning retains the account-scoped draft without a write',async t=>{
 const ctx=await setup(t),input=edit(ctx,'Keep draft'),search=ctx.document.getElementById('savedSearch') as HTMLInputElement,calls=ctx.calls.length;input.focus();search.value='absent';search.dispatchEvent(new ctx.w.Event('input'));assert.equal(ctx.document.querySelectorAll('#savedList article').length,0);search.value='';search.dispatchEvent(new ctx.w.Event('input'));assert.equal(notes(ctx).querySelector('textarea')!.value,'Keep draft');assert.equal(ctx.w.JSGAccountSaved.hasUnsaved(),true);assert.equal(ctx.calls.length,calls);
});
test('a real submit click sends one versioned CSRF write and keeps form nodes',async t=>{
 const ctx=await setup(t),panel=notes(ctx);(panel as HTMLDetailsElement).open=true;const field=edit(ctx,'  Updated  ');panel.querySelector<HTMLButtonElement>('[type="submit"]')!.click();await tick();const writes=ctx.calls.filter(call=>call.method==='PATCH');assert.equal(writes.length,1);assert.equal(field,notes(ctx).querySelector('textarea'));assert.equal(field.value,'Updated');assert.equal((writes[0]!.body as {noteVersion:number}).noteVersion,2);assert.equal(ctx.w.JSGAccountSaved.hasUnsaved(),false);
});
test('offline note requests keep the draft, deduplicate submits and allow explicit retry',async t=>{
 const ctx=await setup(t),original=ctx.w.fetch;let release!:(value:Response)=>void,count=0;ctx.w.fetch=(path,options)=>options?.method==='PATCH'?(count++,new Promise(done=>{release=done;})):original(path,options);edit(ctx,'Retry draft');submit(ctx);submit(ctx);assert.equal(count,1);assert.equal(notes(ctx).querySelector('textarea')!.disabled,true);release(response(503,{}));await tick();assert.equal(notes(ctx).querySelector('textarea')!.value,'Retry draft');assert.ok(notes(ctx).querySelector('[role="alert"]'));ctx.w.fetch=original;submit(ctx);await tick();assert.equal((ctx.data.savedItems as SavedRecord[])[0]!.personalNote,'Retry draft');
});
test('using the saved conflict version is an explicit local decision, never an automatic PATCH',async t=>{
 const ctx=await setup(t);edit(ctx,'My draft');Object.assign((ctx.data.savedItems as SavedRecord[])[0]!,{personalNote:'Other version',noteVersion:3});submit(ctx);await tick();const writes=ctx.calls.filter(call=>call.method==='PATCH').length;notes(ctx).querySelector<HTMLButtonElement>('.saved-notes-conflict button')!.click();assert.equal(notes(ctx).querySelector('textarea')!.value,'Other version');assert.equal(ctx.calls.filter(call=>call.method==='PATCH').length,writes);assert.equal(ctx.w.JSGAccountSaved.hasUnsaved(),false);
});
test('keeping a conflicting draft waits for a second explicit save with the new version',async t=>{
 const ctx=await setup(t);edit(ctx,'My draft');Object.assign((ctx.data.savedItems as SavedRecord[])[0]!,{personalNote:'Other version',noteVersion:3});submit(ctx);await tick();notes(ctx).querySelector<HTMLButtonElement>('.saved-notes-conflict button:last-child')!.click();assert.equal(notes(ctx).querySelector('textarea')!.value,'My draft');assert.equal(ctx.calls.filter(call=>call.method==='PATCH').length,1);submit(ctx);await tick();assert.equal((ctx.data.savedItems as SavedRecord[])[0]!.noteVersion,4);
});
test('disabled readonly inert and explicitly hidden note fields cannot mutate a draft',async t=>{
 const ctx=await setup(t),field=notes(ctx).querySelector('textarea')!,original=field.value;for(const attr of ['disabled','readonly','inert','hidden']){field.setAttribute(attr,'');field.value='Forbidden';field.dispatchEvent(new ctx.w.Event('input'));field.removeAttribute(attr);ctx.w.JSGAccountSaved.render();assert.equal(field.value,original);}assert.equal(ctx.w.JSGAccountSaved.hasUnsaved(),false);
});
test('logout clears note DOM and rejects an acknowledgement for the old owner',async t=>{
 const ctx=await setup(t),original=ctx.w.fetch;let release!:(value:Response)=>void;ctx.w.fetch=(path,options)=>options?.method==='PATCH'?new Promise(done=>{release=done;}):original(path,options);edit(ctx,'Private draft');submit(ctx);ctx.document.getElementById('logoutBtn')!.click();await tick();release(response(200,{savedItem:{...savedFixtures()[0],personalNote:'Private draft',noteVersion:3}}));await tick();assert.equal(ctx.document.querySelectorAll('.saved-notes').length,0);assert.equal(state(ctx).user,null);assert.equal(ctx.w.JSGAccountSaved.hasUnsaved(),false);
});
test('reset generations also reject a late note response after the same account returns',async t=>{
 const ctx=await setup(t),original=ctx.w.fetch;let release!:(value:Response)=>void;ctx.w.fetch=(path,options)=>options?.method==='PATCH'?new Promise(done=>{release=done;}):original(path,options);edit(ctx,'Expired');submit(ctx);ctx.w.JSGAccountSaved.reset();state(ctx).savedItems=savedFixtures();ctx.w.JSGAccountSaved.render();release(response(200,{savedItem:{...savedFixtures()[0],personalNote:'Expired',noteVersion:3}}));await tick();assert.equal(state(ctx).savedItems[0]!.personalNote,'My school note');
});
test('a deleted note remains copyable and cannot silently be recreated',async t=>{
 const ctx=await setup(t),original=ctx.w.fetch;ctx.w.fetch=(path,options)=>options?.method==='PATCH'?Promise.resolve(response(404,{})):original(path,options);edit(ctx,'Copy me');submit(ctx);await tick();assert.equal(notes(ctx).querySelector('textarea')!.value,'Copy me');assert.equal(notes(ctx).querySelector<HTMLButtonElement>('[type="submit"]')!.disabled,true);assert.match(notes(ctx).textContent!,/уже удалено/);
});
test('bfcache preserves controls and a full pagehide retires both roots and the leave guard',async t=>{
 const ctx=await setup(t),input=edit(ctx,'Draft');ctx.w.dispatchEvent(new ctx.w.PageTransitionEvent('pagehide',{persisted:true}));ctx.w.JSGAccountSaved.render();assert.equal(notes(ctx).querySelector('textarea'),input);const before=new ctx.w.Event('beforeunload',{cancelable:true});ctx.w.dispatchEvent(before);assert.equal(before.defaultPrevented,true);ctx.w.dispatchEvent(new ctx.w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(ctx.w.JSGAccountSaved.active(),false);assert.equal(ctx.document.querySelectorAll('.saved-notes').length,0);const after=new ctx.w.Event('beforeunload',{cancelable:true});ctx.w.dispatchEvent(after);assert.equal(after.defaultPrevented,false);
});
test('removing the saved host retires its roots and expired controls cannot revive it',async t=>{
 const ctx=await setup(t),host=ctx.document.querySelector<HTMLElement>('[data-account-saved-owned]')!,button=notes(ctx).querySelector<HTMLButtonElement>('[type="submit"]')!;edit(ctx,'Draft');host.remove();await tick();assert.equal(ctx.w.JSGAccountSaved.active(),false);const calls=ctx.calls.length;button.click();assert.equal(ctx.calls.length,calls);ctx.document.body.append(host);ctx.w.JSGAccountSaved.render();assert.equal(host.childNodes.length,0);
});
test('pagination deduplicates requests and never restores data into a replacement owner',async t=>{
 const ctx=await setup(t),original=ctx.w.fetch;let release!:(value:Response)=>void,count=0;ctx.w.fetch=(path,options)=>String(path).includes('?cursor=')?(count++,new Promise(done=>{release=done;})):original(path,options);state(ctx).savedCursor='older';ctx.w.JSGAccountSaved.render();const button=ctx.document.getElementById('savedLoadMore')!;button.click();button.click();assert.equal(count,1);ctx.w.JSGAccountSaved.reset();state(ctx).user={id:'replacement'};state(ctx).savedItems=[];release(response(200,{savedItems:savedFixtures(),nextCursor:null}));await tick();assert.equal(state(ctx).savedItems.length,0);
});
test('task handoff is deduplicated and stale acknowledgements cannot replace a new checklist',async t=>{
 const ctx=await setup(t),original=ctx.w.fetch;let release!:(value:Response)=>void,count=0;ctx.w.fetch=(path,options)=>path==='/api/checklist-items/import'?(count++,new Promise(done=>{release=done;})):original(path,options);const button=ctx.document.querySelector<HTMLButtonElement>('#savedList .planner-saved-actions button')!;button.click();button.click();assert.equal(count,1);ctx.w.JSGAccountSaved.reset();state(ctx).user={id:'replacement'};state(ctx).checklistItems=[];release(response(200,{imported:1}));await tick();assert.deepEqual(state(ctx).checklistItems,[]);
});
test('cancelled deletion makes no request and a late delete cannot remove another owners records',async t=>{
 const ctx=await setup(t),button=ctx.document.querySelector<HTMLButtonElement>('#savedList .account-icon-button')!,calls=ctx.calls.length;ctx.w.confirm=()=>false;button.click();assert.equal(ctx.calls.length,calls);ctx.w.confirm=()=>true;const original=ctx.w.fetch;let release!:(value:Response)=>void;ctx.w.fetch=(path,options)=>options?.method==='DELETE'?new Promise(done=>{release=done;}):original(path,options);button.click();ctx.w.JSGAccountSaved.reset();state(ctx).user={id:'replacement'};state(ctx).savedItems=savedFixtures();release(response(204,{}));await tick();assert.equal(state(ctx).savedItems.length,6);
});
test('an invalid successful note payload cannot overwrite records or discard a draft',async t=>{
 const ctx=await setup(t),original=ctx.w.fetch;ctx.w.fetch=(path,options)=>options?.method==='PATCH'?Promise.resolve(response(200,{savedItem:{id:'other'}})):original(path,options);edit(ctx,'Keep me');submit(ctx);await tick();assert.equal(state(ctx).savedItems[0]!.personalNote,'My school note');assert.equal(notes(ctx).querySelector('textarea')!.value,'Keep me');assert.ok(notes(ctx).querySelector('[role="alert"]'));
});
test('an earlier note response does not steal focus after the user moves to search',async t=>{
 const ctx=await setup(t),original=ctx.w.fetch;let release!:(value:Response)=>void;ctx.w.fetch=(path,options)=>options?.method==='PATCH'?new Promise(done=>{release=done;}):original(path,options);const field=edit(ctx,'Saved');field.focus();submit(ctx);const input=ctx.document.getElementById('savedSearch')!;input.focus();release(response(200,{savedItem:{...savedFixtures()[0],personalNote:'Saved',noteVersion:3}}));await tick();assert.equal(ctx.document.activeElement,input);
});
test('notes and conflict content stay plain text and video statuses retain an existing reply',async t=>{
 const ctx=await setup(t),video=ctx.document.querySelector('[data-saved-note-id="video"]')!;assert.deepEqual(Array.from(video.querySelectorAll('option')).map(node=>node.value),['saved','exploring','replied','chosen']);edit(ctx,'<script>alert(1)</script>');assert.equal(ctx.document.querySelectorAll('#savedList script,#savedList [onerror]').length,0);assert.equal(ctx.document.querySelectorAll('#savedList a[href^="javascript:"]').length,0);
});
test('a foreign document is refused without reading ports or changing its content',async t=>{
 const ctx=await setup(t),foreign=new JSDOM('<main>Untouched</main>');try{assert.throws(()=>createAccountSaved(foreign.window.document,ctx.w,{} as SavedPorts),/another document/);assert.equal(foreign.window.document.body.textContent,'Untouched');}finally{foreign.window.close();}
});
