import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {sitePreferences,isLanguage,isTheme,serverPreferences} from '../frontend/lib/preferences';
import type {PreferenceWindow} from '../frontend/lib/preferences';
import {legacyMessages} from '../frontend/preferences/legacy-copy';
import {messages} from '../frontend/content/messages';
function fixture(t:TestContext){const dom=new JSDOM('<!doctype html><html lang="ru"><head><meta name="theme-color"></head><body></body></html>',{url:'https://example.test/travel.html'});const w=dom.window as unknown as PreferenceWindow;t.after(()=>{w.JSGSitePreferences?.retire();dom.window.close();});return w;}
test('preference legacy copy preserves every original value/key/order and borrows identical React values',()=>{
  assert.equal(createHash('sha256').update(JSON.stringify(legacyMessages)).digest('hex'),'528b456b4b521d7044077b1dfeff941febe45ca0da0fb5695aa73eeab5f53765');
  for(const language of ['ru','en','jp'] as const){assert.equal(Object.keys(legacyMessages[language]).length,894);assert.equal(legacyMessages[language].navHome,messages[language].navHome);}
  for(const value of ['ja','constructor',null,0,{},'JP']){assert.equal(isLanguage(value),false);assert.equal(isTheme(value),false);}
});
test('preference store has one stable document owner without reading or writing before restoration',t=>{
  const w=fixture(t);w.localStorage.setItem('siteLanguage','jp');w.localStorage.setItem('siteTheme','dark');const store=sitePreferences(w);
  assert.equal(sitePreferences(w),store);assert.equal(w.JSGSitePreferences,store);assert.equal(Object.isFrozen(store),true);assert.equal(store.snapshot(),serverPreferences);assert.equal(w.document.documentElement.lang,'ru');
  store.restore();assert.deepEqual(store.snapshot(),{language:'jp',theme:'dark'});assert.equal(w.document.documentElement.lang,'ja');assert.equal(w.document.documentElement.dataset.theme,'dark');assert.equal(w.document.querySelector('meta')!.content,'#101320');
});
test('preference snapshots are immutable and unchanged selections keep snapshot identity while notifying legacy clients',t=>{
  const store=sitePreferences(fixture(t));store.restore();const snapshot=store.snapshot();let notices=0;store.subscribe(()=>{notices++;});store.setLanguage('ru');assert.equal(store.snapshot(),snapshot);assert.equal(notices,1);
  assert.throws(()=>{(snapshot as {language:string}).language='jp';},TypeError);store.setLanguage('en');assert.notEqual(store.snapshot(),snapshot);assert.equal(snapshot.language,'ru');
});
test('preference explicit choices write only existing preference keys and language event follows subscribers and document metadata',t=>{
  const w=fixture(t),store=sitePreferences(w),events:string[]=[];w.localStorage.setItem('untouched','keep');
  store.subscribe(()=>events.push('subscriber:'+store.snapshot().language));w.addEventListener('languageChanged',event=>{assert.equal(w.document.documentElement.lang,'en');assert.equal((event as CustomEvent).detail.language,'en');events.push('event');});
  store.setLanguage('en');store.toggleTheme();assert.deepEqual(events,['subscriber:en','event','subscriber:en']);assert.equal(w.localStorage.getItem('siteLanguage'),'en');assert.equal(w.localStorage.getItem('siteTheme'),'dark');assert.equal(w.localStorage.getItem('untouched'),'keep');assert.equal(w.localStorage.length,3);
});
test('preference invalid runtime inputs cannot write storage or publish unsupported language/theme',t=>{
  const w=fixture(t),store=sitePreferences(w);for(const bad of [null,undefined,{},'ja','__proto__',1]){assert.equal(store.setLanguage(bad),false);assert.equal(store.setTheme(bad),false);}assert.equal(w.localStorage.length,0);assert.equal(store.snapshot(),serverPreferences);
  w.localStorage.setItem('siteLanguage','bad');w.localStorage.setItem('siteTheme','bad');store.restore();assert.deepEqual(store.snapshot(),serverPreferences);
});
test('preference denied storage never blocks explicit choices or resets in-memory choices on restoration',t=>{
  const w=fixture(t);Object.defineProperty(w,'localStorage',{get(){throw new w.DOMException('denied','SecurityError');}});const store=sitePreferences(w);assert.doesNotThrow(()=>store.restore());store.setLanguage('en');store.toggleTheme();store.restore();assert.deepEqual(store.snapshot(),{language:'en',theme:'dark'});assert.equal(w.document.documentElement.lang,'en');
});
test('preference storage changes and clear restore real local values, ignoring unrelated keys and event payload values',t=>{
  const w=fixture(t),store=sitePreferences(w);store.restore();w.localStorage.setItem('siteLanguage','jp');w.localStorage.setItem('siteTheme','dark');w.dispatchEvent(new w.StorageEvent('storage',{key:'account-token',newValue:'en'}));assert.equal(store.snapshot().language,'ru');
  w.dispatchEvent(new w.StorageEvent('storage',{key:'siteLanguage',newValue:'en'}));assert.deepEqual(store.snapshot(),{language:'jp',theme:'dark'});w.localStorage.clear();w.dispatchEvent(new w.StorageEvent('storage',{key:null}));assert.deepEqual(store.snapshot(),serverPreferences);
});
test('preference bfcache restores external changes into the same instance and complete navigation makes every writer inert',t=>{
  const w=fixture(t),store=sitePreferences(w);store.setLanguage('en');w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(store.active(),true);w.localStorage.setItem('siteLanguage','jp');w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(store.snapshot().language,'jp');
  w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));const saved=w.localStorage.getItem('siteLanguage'),snapshot=store.snapshot();assert.equal(store.active(),false);assert.equal(store.setLanguage('en'),false);assert.equal(store.toggleTheme(),false);assert.equal(store.restore(),false);w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(store.snapshot(),snapshot);assert.equal(w.localStorage.getItem('siteLanguage'),saved);assert.equal(sitePreferences(w),store);
});
test('preference reentrant subscriber cannot emit an older outer language after a newer choice',t=>{
  const w=fixture(t),store=sitePreferences(w),events:string[]=[];store.subscribe(()=>{if(store.snapshot().language==='en')store.setLanguage('jp');});w.addEventListener('languageChanged',event=>events.push((event as CustomEvent).detail.language));store.setLanguage('en');assert.deepEqual(events,['jp']);assert.equal(w.localStorage.getItem('siteLanguage'),'jp');assert.equal(w.document.documentElement.lang,'ja');
});
test('preference retirement during subscriber notification prevents later callbacks and language publication',t=>{
  const w=fixture(t),store=sitePreferences(w);let later=0,events=0;store.subscribe(store.retire);store.subscribe(()=>later++);w.addEventListener('languageChanged',()=>events++);store.setLanguage('en');assert.equal(later,0);assert.equal(events,0);assert.equal(store.active(),false);
});
test('preference unsubscribe and repeated retirement remove the exact event listeners once',t=>{
  const w=fixture(t),originalAdd=w.addEventListener.bind(w),originalRemove=w.removeEventListener.bind(w),listeners=new Map<string,Set<unknown>>();
  w.addEventListener=((type:string,listener:EventListenerOrEventListenerObject,options?:boolean|AddEventListenerOptions)=>{if(['storage','pageshow','pagehide'].includes(type)){if(!listeners.has(type))listeners.set(type,new Set());listeners.get(type)!.add(listener);}originalAdd(type,listener,options);}) as typeof w.addEventListener;
  w.removeEventListener=((type:string,listener:EventListenerOrEventListenerObject,options?:boolean|EventListenerOptions)=>{listeners.get(type)?.delete(listener);originalRemove(type,listener,options);}) as typeof w.removeEventListener;
  const store=sitePreferences(w);assert.deepEqual([...listeners.values()].map(set=>set.size),[1,1,1]);let calls=0;const off=store.subscribe(()=>calls++);off();store.setLanguage('en');assert.equal(calls,0);store.retire();store.retire();assert.deepEqual([...listeners.values()].map(set=>set.size),[0,0,0]);
});
for(const value of [null,false,{},0])test('preference owner conflict is rejected without replacing external namespace: '+JSON.stringify(value),t=>{
  const w=fixture(t);Object.defineProperty(w,'JSGSitePreferences',{configurable:true,value});assert.throws(()=>sitePreferences(w),/different preference/);assert.equal(w.JSGSitePreferences,value);delete w.JSGSitePreferences;
});
test('preference foreign document owner and locked undefined slot are rejected before DOM/storage writes',t=>{
  const w=fixture(t),other=fixture(t),foreign=sitePreferences(other);Object.defineProperty(w,'JSGSitePreferences',{configurable:true,value:foreign});assert.throws(()=>sitePreferences(w),/different preference/);assert.equal(w.document.documentElement.lang,'ru');delete w.JSGSitePreferences;
  Object.defineProperty(w,'JSGSitePreferences',{configurable:false,value:undefined});assert.throws(()=>sitePreferences(w),/locked/);assert.equal(w.localStorage.length,0);
});
