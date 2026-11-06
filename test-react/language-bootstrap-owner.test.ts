import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {languageBootstrapFixture} from '../test/helpers/language-bootstrap-fixture.js';

test('head reevaluation preserves one frozen document owner, one timer and the exact same SSR nodes',async()=>{
 const f=await languageBootstrapFixture();try{
  const owner=f.w.JSGLanguageHead,nodes=[...f.d.querySelectorAll('[data-language-startup]')];f.run(f.head);f.run(f.head);
  assert.equal(f.w.JSGLanguageHead,owner);assert.ok(Object.isFrozen(owner));assert.equal(f.timers.size,1);assert.equal(nodes.length,3);
  assert.deepEqual([...f.d.querySelectorAll('[data-language-startup]')],nodes);assert.equal(f.statuses().length,1);assert.equal(f.statuses()[0]!.lang,'ja');
 }finally{f.close();}
});
test('React-SSR recovery remains usable without a client renderer, and explicit fallback never changes URL or saved preferences',async()=>{
 const f=await languageBootstrapFixture();try{
  assert.equal(f.w.React,undefined);assert.equal(f.w.getComputedStyle(f.d.querySelector('main')!).visibility,'hidden');f.expire();
  assert.equal(f.statuses().length,1);const current=f.statuses()[0]!,button=current.querySelector<HTMLButtonElement>('button')!;
  assert.notEqual(f.w.getComputedStyle(button).display,'none');assert.equal(f.w.getComputedStyle(current.querySelector('[data-startup-copy="waiting"]')!).display,'none');
  f.d.querySelector<HTMLButtonElement>('[data-language-startup="ru"] button')!.click();assert.equal(f.d.documentElement.dataset.languagePending,'jp');
  button.click();assert.equal(f.statuses().length,0);assert.equal(f.w.getComputedStyle(f.d.querySelector('main')!).visibility,'visible');
  assert.equal(f.storage.getItem('siteLanguage'),'jp');assert.equal(f.storage.getItem('unrelated-draft'),'keep');assert.equal(f.w.location.href,'https://guide.example/move.html');
 }finally{f.close();}
});
test('back-forward restores the localized status immediately but never pretends the cached page copy has already changed language',async()=>{
 const f=await languageBootstrapFixture();try{
  f.d.documentElement.lang='ja';f.signal('jp');assert.equal(f.statuses().length,0);
  const nodes=[...f.d.querySelectorAll('[data-language-startup]')];f.storage.setItem('siteLanguage','en');
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));
  assert.equal(f.d.documentElement.lang,'ja');assert.equal(f.d.documentElement.dataset.languagePending,'en');assert.equal(f.statuses()[0]!.lang,'en');
  f.d.documentElement.lang='en';f.signal('jp');assert.equal(f.statuses().length,1);f.signal('en');assert.equal(f.statuses().length,0);
  assert.deepEqual([...f.d.querySelectorAll('[data-language-startup]')],nodes);
 }finally{f.close();}
});
test('full navigation retires timer, click and readiness effects, including reevaluation on a retired document',async()=>{
 const f=await languageBootstrapFixture();try{
  const owner=f.w.JSGLanguageHead;f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(owner.active(),false);assert.equal(f.timers.size,0);
  const before=f.d.documentElement.outerHTML;f.storage.setItem('siteLanguage','en');f.expire();f.signal('en');f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));f.run(f.head);
  f.d.querySelector<HTMLButtonElement>('[data-language-startup="jp"] button')!.click();assert.equal(f.d.documentElement.outerHTML,before);assert.equal(f.w.JSGLanguageHead,owner);assert.equal(f.timers.size,0);
 }finally{f.close();}
});
test('final-ready restoration borrows the existing preference API once, remains live in bfcache and refuses retired callbacks',async()=>{
 const f=await languageBootstrapFixture();try{
  let language='ru',changes=0,signals=0;f.w.appI18n={getLanguage:()=>language,changeLanguage(value:string){changes++;language=value;f.d.documentElement.lang=value==='jp'?'ja':value;f.d.querySelector('main')!.textContent=value;}};
  f.w.addEventListener('jsg:language-ready',()=>signals++);f.run(f.ready);assert.equal(signals,1);assert.equal(f.d.documentElement.dataset.languagePending,'jp');
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(changes,1);assert.equal(language,'jp');assert.equal(f.statuses().length,0);
  const owner=f.w.JSGLanguageReady;f.run(f.ready);assert.equal(f.w.JSGLanguageReady,owner);assert.equal(signals,2);
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));f.storage.setItem('siteLanguage','en');f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(changes,1);assert.equal(signals,2);
 }finally{f.close();}
});
test('denied or invalid storage never installs a second preference writer or blocks the default source page',async()=>{
 for(const options of [{denied:true},{language:'constructor'}]){const f=await languageBootstrapFixture(options);try{
  assert.equal(f.statuses().length,0);assert.equal(f.d.documentElement.dataset.languagePending,undefined);assert.equal(f.storage.getItem('unrelated-draft'),'keep');
  if(options.denied)assert.equal(f.d.documentElement.dataset.theme,'light');
  let changes=0;f.w.appI18n={getLanguage:()=> 'ru',changeLanguage(){changes++;}};f.run(f.ready);f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(changes,0);
 }finally{f.close();}}
});
test('foreign documents and malformed existing owner ports are refused without taking over their state',async()=>{
 const f=await languageBootstrapFixture(),foreign=new JSDOM('<html><body></body></html>');try{
  assert.equal(f.w.JSGLanguageHeadModule.mountLanguageHead(foreign.window.document,f.w),null);
  f.w.JSGLanguageHead.retire();const bad={version:1,document:f.d};Object.defineProperty(f.w,'JSGLanguageHead',{value:bad,configurable:true});
  assert.equal(f.w.JSGLanguageHeadModule.mountLanguageHead(f.d,f.w),null);assert.equal(f.w.JSGLanguageHead,bad);assert.equal(f.timers.size,0);
 }finally{foreign.window.close();f.close();}
});
