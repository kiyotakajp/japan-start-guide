import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {documentChromeFixture} from '../test/helpers/document-chrome-fixture.js';
import {productionMoveFixture} from '../test/helpers/move-production-fixture.js';
const read=(file:string)=>readFile(file,'utf8');

test('all three migrated documents retain direct body header/footer placement and their native skip targets',async()=>{
 for(const page of ['move','personal-route','account']){const f=await documentChromeFixture({page});try{
  assert.ok(f.d.querySelector('body > .header[data-travel-chrome-owned]'));assert.ok(f.d.querySelector('body > .footer[data-travel-chrome-owned]'));
  const target=page==='account'?'accountMain':'siteMain';assert.equal(f.d.querySelector('.site-skip-link')!.getAttribute('href'),'#'+target);
  assert.ok(f.d.getElementById(target));assert.equal(f.w.localStorage.getItem('unrelated-draft'),'keep');
 }finally{await f.close();}}
});
test('early skip, language and footer-brand focus survive the complete sibling handoff',async()=>{
 for(const selector of ['.site-skip-link','[data-lang="en"]','.footer .site-footer-brand']){
  const f=await documentChromeFixture({setup(_w,d){d.querySelector<HTMLElement>(selector)!.focus();}});try{
   assert.equal(f.d.activeElement,f.d.querySelector(selector));
  }finally{await f.close();}
 }
});

test('reevaluating the stable chrome entry cannot duplicate hosts, controls or the shared renderer root',async()=>{
 const f=await documentChromeFixture();try{
  const header=f.d.querySelector('.header'),root=f.d.querySelector('[data-travel-react-root]');f.replay();f.replay();await f.flush();
  assert.equal(f.d.querySelector('.header'),header);assert.equal(f.d.querySelector('[data-travel-react-root]'),root);
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(f.d.querySelectorAll('#siteNavigation').length,1);
  assert.equal(f.d.querySelectorAll('[data-travel-chrome-host]').length,2);assert.equal(f.d.querySelectorAll('.site-menu-toggle').length,1);
 }finally{await f.close();}
});
test('full navigation retires old chrome callbacks, while back-forward suspension keeps them live',async()=>{
 const f=await documentChromeFixture();try{
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));f.d.querySelector<HTMLButtonElement>('.site-menu-toggle')!.click();assert.ok(f.d.querySelector('.header.is-menu-open'));
  const old=f.d.querySelector<HTMLButtonElement>('[data-lang="jp"]')!;f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));await f.flush();
  assert.equal(f.d.querySelector('.header'),null);old.click();f.replay();await f.flush();assert.equal(f.w.localStorage.getItem('siteLanguage'),'ru');assert.equal(f.d.querySelector('.header'),null);
 }finally{await f.close();}
});
test('detaching a chrome host retires both portals and refuses late preference events',async()=>{
 const f=await documentChromeFixture();try{
  const old=f.d.querySelector<HTMLButtonElement>('[data-lang="jp"]')!;f.d.querySelector('[data-travel-chrome-host]')!.remove();await f.flush();
  assert.equal(f.d.querySelectorAll('[data-travel-chrome-host]').length,0);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,0);
  old.click();f.w.dispatchEvent(new f.w.Event('languageChanged'));await f.flush();assert.equal(f.w.localStorage.getItem('siteLanguage'),'ru');assert.equal(f.d.querySelector('.header'),null);
 }finally{await f.close();}
});
test('storage denial keeps the shared header usable and never clears an unrelated saved draft',async()=>{
 const f=await documentChromeFixture({denied:true});try{
  f.d.querySelector<HTMLButtonElement>('[data-lang="jp"]')!.click();f.d.querySelector<HTMLButtonElement>('.theme-toggle')!.click();await f.flush();
  assert.equal(f.d.documentElement.lang,'ja');assert.equal(f.d.documentElement.dataset.theme,'dark');assert.equal(f.d.querySelector('[data-lang="jp"]')!.getAttribute('aria-pressed'),'true');
 }finally{await f.close();}
 const retained=await documentChromeFixture();try{retained.d.querySelector<HTMLButtonElement>('[data-lang="en"]')!.click();assert.equal(retained.w.localStorage.getItem('unrelated-draft'),'keep');}finally{await retained.close();}
});
test('disabled and inert preference controls cannot write through synthetic clicks',async()=>{
 const f=await documentChromeFixture();try{
  const language=f.d.querySelector<HTMLButtonElement>('[data-lang="jp"]')!,theme=f.d.querySelector<HTMLButtonElement>('.theme-toggle')!;
  language.disabled=true;language.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true}));language.disabled=false;
  f.d.querySelector('.header')!.setAttribute('inert','');theme.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true}));await f.flush();
  assert.equal(f.w.localStorage.getItem('siteLanguage'),'ru');assert.equal(f.d.documentElement.dataset.theme,'light');
  f.d.querySelector('.header')!.removeAttribute('inert');language.click();await f.flush();assert.equal(f.w.localStorage.getItem('siteLanguage'),'jp');
 }finally{await f.close();}
});
test('locale and theme refreshes retain the active header control instead of remounting it',async()=>{
 const f=await documentChromeFixture();try{
  const language=f.d.querySelector<HTMLButtonElement>('[data-lang="jp"]')!;language.focus();language.click();await f.flush();
  assert.equal(f.d.activeElement,language);assert.equal(f.d.querySelector('[data-lang="jp"]'),language);
  const theme=f.d.querySelector<HTMLButtonElement>('.theme-toggle')!;theme.focus();theme.click();await f.flush();assert.equal(f.d.activeElement,theme);
 }finally{await f.close();}
});
test('the production move boot joins the existing main/visitor tree, not a second renderer or root',async()=>{
 const f=await productionMoveFixture();try{
  assert.equal(f.document.querySelectorAll('[data-travel-react-root]').length,1);
  assert.ok(f.document.querySelector('.header[data-travel-chrome-owned]'));assert.ok(f.document.querySelector('[data-move-page-owned]'));
  f.click('[data-lang="jp"]');await new Promise(resolve=>setTimeout(resolve,0));assert.equal(f.document.documentElement.lang,'ja');
  assert.equal(f.document.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(f.document.querySelectorAll('#siteNavigation').length,1);assert.deepEqual(f.errors,[]);
 }finally{await f.close();}
});
test('the real planner renderer exports the same chrome factory port without starting page controllers',async()=>{
 const f=await documentChromeFixture({page:'personal-route'});try{
  f.run(await read('dist/client/assets/route-languages.js'));
  const runtime=f.w.JSGRouteLanguages.housingReactRuntime.documentChromeRuntime;
  assert.ok(Object.isFrozen(runtime));for(const key of ['createElement','createPortal','joinTravelTree'])assert.equal(typeof runtime[key],'function');
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(f.w.localStorage.getItem('unrelated-draft'),'keep');
 }finally{await f.close();}
});
test('the real account runtime supplies chrome factories from its own existing React instance',async()=>{
 const f=await documentChromeFixture({page:'account'});try{
  f.run(await read('assets/js/arrival-model.js'));f.run(await read('assets/js/account-arrival.js'));
  const api=f.w.JSGAccountReact,runtime=api.documentChromeRuntime;
  assert.ok(Object.isFrozen(runtime));assert.equal(runtime.createElement,api.react.createElement);
  for(const key of ['createPortal','joinTravelTree'])assert.equal(typeof runtime[key],'function');
  assert.equal(f.w.localStorage.getItem('unrelated-draft'),'keep');
 }finally{await f.close();}
});
