import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createAccountAdmissions} from '../frontend/account/admissions-controller';
import type {AdmissionsPorts} from '../frontend/account/admissions-contract';
import {enhanceVisitorContent} from '../frontend/visitor/enhancements';
import {fixture,first,cards,tick,entry} from './helpers/account-admissions-fixture';

test('late load and write responses cannot revive a logged-out or replaced account',async t=>{
  for(const writing of [false,true]){const f=await fixture(t,writing?'catalogue':'empty','ru',writing);let resolve!:(value:unknown)=>void;f.respond(async()=>new Promise(done=>{resolve=done;}));
    if(writing){f.change('schoolName','Private old school');f.change('notes','Private old note');void f.submit();}else{f.w.fixture.view.view='admissions';f.w.JSGAccountAdmissions.render();}
    assert.equal(typeof resolve,'function');f.w.fixture.state.user=null;f.w.JSGAccountAdmissions.reset();resolve(writing?{admission:first()}:{admissions:cards()});await tick();assert.equal(f.host.textContent,'');f.w.fixture.state.user={id:'different-owner'};f.w.fixture.view.view='overview';f.w.JSGAccountAdmissions.render();assert.equal(f.host.textContent,'');f.close();
  }
});
test('delete is versioned and independently confirmed; changing the session during confirmation cannot write',async t=>{
  const f=await fixture(t,'cards');f.consent(false);const count=f.calls.length;f.button('delete:'+first().id).click();await tick();assert.equal(f.calls.length,count);
  f.w.confirm=()=>{f.w.fixture.state.user={id:'other-owner'};return true;};f.button('delete:'+first().id).click();await tick();assert.equal(f.calls.length,count);f.close();
  const safe=await fixture(t,'cards');safe.button('delete:'+first().id).click();await tick();const call=safe.calls.find(call=>call.method==='DELETE')!;assert.equal(call.path,'/api/admissions/'+first().id);assert.deepEqual(call.body,{version:2});assert.equal(safe.host.querySelectorAll('[data-admission-id]').length,1);
});
test('beforeunload and confirmLeave protect only the current owner draft and reset removes private text',async t=>{
  const f=await fixture(t,'catalogue');let event=new f.w.Event('beforeunload',{cancelable:true});f.w.dispatchEvent(event);assert.equal(event.defaultPrevented,false);f.change('notes','Unsaved private text');event=new f.w.Event('beforeunload',{cancelable:true});f.w.dispatchEvent(event);assert.equal(event.defaultPrevented,true);
  f.consent(false);assert.equal(f.w.JSGAccountAdmissions.confirmLeave(),false);f.w.fixture.view.view='tasks';f.w.JSGAccountAdmissions.render();f.w.fixture.view.view='admissions';f.w.JSGAccountAdmissions.render();assert.equal(f.field('notes').value,'Unsaved private text');f.w.fixture.state.user=null;f.w.JSGAccountAdmissions.reset();assert.equal(f.host.textContent,'');assert.equal(f.w.JSGAccountAdmissions.confirmLeave(),true);
});
test('mount is idempotent, foreign documents fail before mutation and bfcache preserves the same live controls',async t=>{
  const f=await fixture(t,'catalogue'),field=f.change('notes','Same node');for(let i=0;i<3;i++)f.w.JSGAccountAdmissions.render();assert.equal(f.field('notes'),field);assert.equal(f.d.querySelectorAll('[data-account-admissions-owned]').length,1);assert.throws(()=>f.w.eval(entry),/already installed/);
  const foreign=new JSDOM('');try{assert.throws(()=>createAccountAdmissions(foreign.window.document,f.w,{} as AdmissionsPorts),/another document/);}finally{foreign.window.close();}
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(f.w.JSGAccountAdmissions.active(),true);assert.equal(f.field('notes'),field);f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(f.w.JSGAccountAdmissions.active(),false);assert.equal(f.host.textContent,'');
});
test('detached hosts and expired source controls cannot restore a retired root or send another request',async t=>{
  const f=await fixture(t,'catalogue');f.change('schoolName','Private school');const button=f.button('save'),before=f.calls.length;f.host.remove();await tick();assert.equal(f.w.JSGAccountAdmissions.active(),false);button.click();assert.equal(f.calls.length,before);f.d.body.append(f.host);f.w.JSGAccountAdmissions.render();assert.equal(f.host.textContent,'');
});
test('React-owned Japanese readings use the one shared dictionary without rewriting stored notes or native buffers',async t=>{
  const f=await fixture(t,'edit');f.change('notes','在留カード');await f.submit();assert.equal(f.stored.items[0]!.details.notes,'在留カード');assert.equal(f.host.querySelectorAll('.visitor-term-original').length,1);
  const legacy=f.d.createElement('p');legacy.textContent='在留カード';f.d.body.append(legacy);const enhancement=enhanceVisitorContent(f.d.body,{language:()=> 'ru',price:()=>'',open:()=>{},active:()=>true}),before=f.host.innerHTML;t.after(enhancement.dispose);enhancement.refresh();assert.equal(f.host.innerHTML,before);assert.equal(legacy.querySelectorAll('.visitor-term').length,1);
  assert.ok(Object.isFrozen(f.w.JSGAccountReact.react));assert.ok(Object.isFrozen(f.w.JSGAccountReact.client));assert.ok(Object.isFrozen(f.w.JSGAccountReact.jsx));f.w.fixture.lang('jp');assert.equal(f.host.querySelectorAll('.visitor-term-original').length,0);assert.equal(f.stored.items[0]!.details.notes,'在留カード');enhancement.dispose();
});
test('hidden, inert, readonly, disabled and wrong-view controls cannot save or change the submitted private draft',async t=>{
  for(const attribute of ['hidden','inert','readonly','disabled']){const f=await fixture(t,'catalogue');f.change('schoolName','Safe school');const button=f.button('save'),before=f.calls.length;button.setAttribute(attribute,'');button.click();await tick();assert.equal(f.calls.length,before);f.close();}
  const f=await fixture(t,'catalogue');f.change('schoolName','Safe school');f.change('notes','Confirmed edit');const note=f.field('notes');note.setAttribute('readonly','');f.change('notes','Blocked edit');note.removeAttribute('readonly');f.w.fixture.view.view='tasks';const before=f.calls.length;await f.submit();assert.equal(f.calls.length,before);f.w.fixture.view.view='admissions';f.w.JSGAccountAdmissions.render();await f.submit();assert.equal(f.stored.items[0]!.details.notes,'Confirmed edit');assert.ok(f.calls.every(call=>call.path.startsWith('/api/admissions')));
});
