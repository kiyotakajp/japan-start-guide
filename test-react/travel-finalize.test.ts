import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {finalizeTravelPage} from '../frontend/travel/finalize';
import type {TravelFinalizeWindow,TravelFinalizeFactories} from '../frontend/travel/finalize';
import type {TripAccountPorts} from '../frontend/travel/trip-account-binding';
import type {Language} from '../frontend/lib/preferences';

function fixture(t:TestContext){
  const dom=new JSDOM('<html lang="ru"><body class="travel-page"><main class="tl-landing"><section id="tripBudgetCalculator"></section></main></body></html>',{url:'https://example.test/travel.html'}),w=dom.window as unknown as TravelFinalizeWindow,d=w.document;
  t.after(()=>dom.window.close());
  const trace:string[]=[],ready:unknown[]=[],writes:string[]=[],reads:string[]=[];
  let live=true,language:Language='ru',accountPorts:TripAccountPorts|undefined;
  const page={active:()=>live&&Boolean(d.querySelector('main')?.isConnected)};
  const storage=w.localStorage,set=w.Storage.prototype.setItem,get=w.Storage.prototype.getItem;
  set.call(storage,'protected-trip-draft','{unchanged');
  w.Storage.prototype.setItem=function(key,value){writes.push(key);set.call(this,key,value);};
  w.Storage.prototype.getItem=function(key){reads.push(key);return get.call(this,key);};
  w.appI18n={getLanguage:()=>language,changeLanguage:raw=>{assert.ok(raw==='ru'||raw==='en'||raw==='jp');language=raw;d.documentElement.lang=raw==='jp'?'ja':raw;trace.push('language:'+raw);}};
  w.JSGVisitorTools={parseYen:()=>null,getRateState:()=>({rates:{}}),requestRates:()=>assert.fail('Finalizing must not request rates itself')};
  w.JSGTripBudget={calculate:()=>assert.fail('Must borrow the calculator, never run another calculation'),normalize:()=>assert.fail('Must not normalize saved data during startup')};
  w.JSGTravelCalculator={snapshot:()=>null};w.JSGTripPlan={tasks:()=>[]};
  w.JapanStartAccount={ready:Promise.resolve(false),findPersonalRoute:async()=>assert.fail('Must not read an account during finalization'),saveConfirmedTrip:async()=>assert.fail('Must not write a trip'),saveChecklistItems:async()=>assert.fail('Must not write tasks')};
  w.addEventListener('jsg:language-ready',event=>{ready.push((event as CustomEvent<unknown>).detail);trace.push('ready');});
  const factories:TravelFinalizeFactories={
    landing(root){assert.equal(root,d.querySelector('main'));trace.push('landing');return{completeBootstrap(){trace.push('complete');}};},
    currency(root,api,getLanguage){assert.equal(root,d.getElementById('tripBudgetCalculator'));assert.equal(api,w.JSGVisitorTools);assert.equal(getLanguage(),'ru');trace.push('currency');},
    account(root,ports){assert.equal(root,d.getElementById('tripBudgetCalculator'));accountPorts=ports;trace.push('account');}
  };
  return{w,d,page,factories,trace,ready,writes,reads,storage,bind:()=>finalizeTravelPage(d,w,page,factories),
    ports:()=>accountPorts,stop:()=>{live=false;},stored:(key:string)=>get.call(storage,key),
    saveLanguage:(value:string)=>set.call(storage,'siteLanguage',value)};
}

test('typed final effects preserve order, borrow exact ports and are idempotent without account/model/storage work',t=>{
  const f=fixture(t),binding=f.bind();assert.ok(binding);assert.deepEqual(f.trace,['landing','complete','currency','account','ready']);
  assert.equal(f.bind(),binding);assert.equal(f.trace.length,5);assert.deepEqual(f.ready,[{language:'ru'}]);
  const ports=f.ports()!;assert.equal(ports.account,f.w.JapanStartAccount);assert.equal(ports.models,f.w.JSGTripBudget);assert.equal(ports.snapshot(),null);assert.deepEqual(ports.tasks('jp'),[]);assert.equal(ports.language(),'ru');
  assert.deepEqual(f.writes,[]);assert.deepEqual(f.reads,[]);assert.equal(f.stored('protected-trip-draft'),'{unchanged');binding.retire();assert.equal(binding.active(),false);
});

test('missing optional integrations still signal the translated page without manufacturing an API or model',t=>{
  const f=fixture(t);delete f.w.JSGVisitorTools;delete f.w.JapanStartAccount;delete f.w.appI18n;f.d.documentElement.lang='ja';
  const binding=f.bind();assert.ok(binding);assert.deepEqual(f.trace,['landing','complete','ready']);assert.deepEqual(f.ready,[{language:'jp'}]);assert.equal(f.ports(),undefined);assert.deepEqual(f.writes,[]);
});

test('bfcache restores only the saved language through the existing API, ignoring ordinary pageshow and unknown values',t=>{
  const f=fixture(t),binding=f.bind()!;f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(binding.active(),true);
  f.saveLanguage('jp');f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:false}));assert.equal(f.ready.length,1);
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));assert.deepEqual(f.ready.at(-1),{language:'jp'});assert.equal(f.d.documentElement.lang,'ja');assert.equal(f.trace.filter(x=>x.startsWith('language:')).length,1);
  f.saveLanguage('invalid');f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(f.trace.filter(x=>x.startsWith('language:')).length,1);assert.deepEqual(f.writes,[]);assert.equal(f.stored('protected-trip-draft'),'{unchanged');assert.deepEqual(f.reads,['siteLanguage','siteLanguage']);
});

test('denied storage keeps the current language and full navigation retires readiness callbacks without restart',t=>{
  const f=fixture(t),binding=f.bind()!;Object.defineProperty(f.w,'localStorage',{get(){throw new f.w.DOMException('Denied','SecurityError');}});
  assert.doesNotThrow(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true})));assert.deepEqual(f.ready.at(-1),{language:'ru'});
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(binding.active(),false);const count=f.ready.length;
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(f.ready.length,count);assert.equal(f.bind(),null);binding.retire();assert.deepEqual(f.writes,[]);
});

test('foreign, retired and detached pages cannot replay final effects or signal readiness',t=>{
  const f=fixture(t),foreign=new JSDOM('<main/>');t.after(()=>foreign.window.close());assert.equal(finalizeTravelPage(foreign.window.document,f.w,f.page,f.factories),null);assert.deepEqual(f.trace,[]);
  f.stop();assert.equal(f.bind(),null);assert.deepEqual(f.trace,[]);
  const other=fixture(t),binding=other.bind()!;assert.equal(finalizeTravelPage(other.d,f.w,other.page,other.factories),null);
  other.d.querySelector('main')!.remove();const count=other.ready.length;other.saveLanguage('jp');other.w.dispatchEvent(new other.w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(other.ready.length,count);assert.equal(binding.active(),false);assert.equal(other.bind(),null);assert.deepEqual(other.writes,[]);
});

test('an interrupted finalization retires its owner instead of replaying earlier effects or falsely announcing readiness',t=>{
  const f=fixture(t);f.factories.currency=()=>{throw Error('Interrupted integration');};assert.throws(f.bind,/Interrupted integration/);
  assert.deepEqual(f.trace,['landing','complete']);assert.deepEqual(f.ready,[]);assert.equal(f.bind(),null);f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));assert.deepEqual(f.ready,[]);assert.deepEqual(f.writes,[]);
});
