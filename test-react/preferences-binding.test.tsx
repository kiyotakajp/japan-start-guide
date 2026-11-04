import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {StrictMode,act} from 'react';
import {createRoot,hydrateRoot} from 'react-dom/client';
import {renderToString} from 'react-dom/server';
import {PreferencesProvider,usePreferences} from '../frontend/lib/i18n';
import {sitePreferences} from '../frontend/lib/preferences';
import {bindLegacyPreferences} from '../frontend/preferences/legacy';
import type {LegacyPreferenceWindow} from '../frontend/preferences/legacy';
const mirror=readFileSync(new URL('../assets/js/script.js',import.meta.url),'utf8');
const startup=readFileSync(new URL('../assets/js/theme-init.js',import.meta.url),'utf8');
function Probe(){const p=usePreferences();return <><span data-state>{p.language}/{p.theme}</span><span data-copy>{p.t('navHome')}</span><input defaultValue="kept"/><button onClick={()=>p.setLanguage('jp')}>JP</button><button onClick={p.toggleTheme}>Theme</button></>;}
function fixture(t:TestContext){
  const dom=new JSDOM('<!doctype html><html lang="ru"><head><meta name="theme-color"></head><body><button class="lang-btn" data-lang="en">EN</button><button class="theme-toggle">Theme</button><p data-i18n="navHome"></p><div id="react-root"></div></body></html>',{url:'https://example.test/travel.html',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window as unknown as LegacyPreferenceWindow,d=w.document;
  const changes=new Map<string,PropertyDescriptor|undefined>();for(const[key,value]of Object.entries({window:w,document:d,navigator:w.navigator,HTMLElement:w.HTMLElement,Element:w.Element,Node:w.Node,Event:w.Event,IS_REACT_ACT_ENVIRONMENT:true})){changes.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});}
  let root:ReturnType<typeof createRoot>|null=null;
  t.after(async()=>{if(root)await act(()=>root!.unmount());w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));dom.window.close();for(const[key,value]of changes){if(value)Object.defineProperty(globalThis,key,value);else Reflect.deleteProperty(globalThis,key);}});
  return{w,d,mount:async()=>{root=createRoot(d.getElementById('react-root')!);await act(()=>root!.render(<StrictMode><PreferencesProvider><Probe/></PreferencesProvider></StrictMode>));return root;},hydrate:async()=>{await act(()=>{root=hydrateRoot(d.getElementById('react-root')!,<StrictMode><PreferencesProvider><Probe/></PreferencesProvider></StrictMode>);});return root;}};
}
test('React preference provider restores saved Japanese/dark values before readiness and retains uncontrolled edits',async t=>{
  const f=fixture(t);f.w.localStorage.setItem('siteLanguage','jp');f.w.localStorage.setItem('siteTheme','dark');const ready:string[]=[];f.w.addEventListener('jsg:language-ready',event=>{const language=(event as CustomEvent).detail.language;ready.push(language);assert.equal(f.d.querySelector('[data-state]')!.textContent,`${language}/${sitePreferences(f.w).snapshot().theme}`);});await f.mount();
  assert.ok(ready.length);assert.ok(ready.every(language=>language==='jp'));assert.equal(f.d.documentElement.lang,'ja');const input=f.d.querySelector('input')!;input.value='retained edit';input.focus();await act(()=>sitePreferences(f.w).setLanguage('en'));assert.equal(f.d.querySelector('input'),input);assert.equal(input.value,'retained edit');assert.equal(f.d.activeElement,input);
});
test('actual classic compatibility bundle and React provider borrow one document service, not parallel stores',async t=>{
  const f=fixture(t);f.w.eval(mirror);const owner=f.w.JSGSitePreferences!;await f.mount();assert.equal(sitePreferences(f.w),owner);assert.equal(f.d.querySelector('[data-state]')!.textContent,'ru/light');
  await act(()=>f.w.appI18n!.changeLanguage('en'));assert.equal(f.d.querySelector('[data-state]')!.textContent,'en/light');assert.equal(f.d.querySelector('p')!.textContent,'Home');
  await act(()=>f.d.querySelector<HTMLButtonElement>('#react-root button')!.click());assert.equal(f.w.appI18n!.getLanguage(),'jp');assert.equal(f.d.querySelector('p')!.textContent,'ホーム');assert.equal(f.w.localStorage.getItem('siteLanguage'),'jp');
  await act(()=>f.w.appI18n!.toggleTheme());assert.equal(f.d.querySelector('[data-state]')!.textContent,'jp/dark');assert.equal(f.d.querySelector('.theme-toggle')!.getAttribute('data-theme'),'dark');
});
test('legacy dictionary extensions remain document-local, dynamic and safe for plain text translation',t=>{
  const f=fixture(t),binding=bindLegacyPreferences(f.d,f.w)!;assert.ok(binding);const p=f.d.querySelector('p')!;p.dataset.i18n='extension';binding.dictionary.en.extension='<img src=x onerror=bad>';binding.api.changeLanguage('en');assert.equal(p.textContent,'<img src=x onerror=bad>');assert.equal(p.querySelector('img'),null);assert.equal(binding.api.t('__proto__'),'__proto__');assert.equal(binding.api.t('constructor'),'constructor');
  const other=new JSDOM('<main></main>',{url:'https://example.test/other.html'});t.after(()=>other.window.close());const second=bindLegacyPreferences(other.window.document,other.window as unknown as LegacyPreferenceWindow)!;assert.equal(second.dictionary.en.extension,undefined);second.retire();second.preferences.retire();
});
test('legacy translation adapter skips React-owned roots and only updates unowned translation attributes',t=>{
  const f=fixture(t);f.d.querySelector('#react-root')!.innerHTML='<p data-i18n="navHome">React-owned</p><button class="lang-btn" data-lang="jp">owned</button>';
  const field=f.d.createElement('input');field.dataset.i18nPlaceholder='navHome';f.d.body.append(field);const image=f.d.createElement('img');image.dataset.i18nAlt='navHome';f.d.body.append(image);const binding=bindLegacyPreferences(f.d,f.w)!;
  binding.api.changeLanguage('en');assert.equal(f.d.querySelector('#react-root p')!.textContent,'React-owned');assert.equal(field.placeholder,'Home');assert.equal(image.alt,'Home');f.d.querySelector<HTMLButtonElement>('#react-root button')!.click();assert.equal(binding.api.getLanguage(),'en');
});
test('legacy binding handles denied storage, exact globals and duplicate boot without resetting choices',t=>{
  const f=fixture(t);Object.defineProperty(f.w,'localStorage',{get(){throw new f.w.DOMException('denied','SecurityError');}});f.w.eval(mirror);f.d.querySelector<HTMLButtonElement>('[data-lang=en]')!.click();assert.equal(f.w.appI18n!.getLanguage(),'en');const owner=f.w.JSGSitePreferences;
  assert.equal(f.w.eval('currentLanguage'),'en');assert.equal(f.w.eval('translations.en.navHome'),'Home');assert.equal(f.w.eval('t("navHome")'),'Home');assert.equal(f.w.eval('changeLanguage'),f.w.appI18n!.changeLanguage);
  f.w.eval(mirror);assert.equal(f.w.JSGSitePreferences,owner);assert.equal(f.w.appI18n!.getLanguage(),'en');
});
test('legacy disabled/inert controls cannot change preferences; navigation suppression keeps native link modifiers',t=>{
  const f=fixture(t),binding=bindLegacyPreferences(f.d,f.w)!;const button=f.d.querySelector<HTMLButtonElement>('[data-lang=en]')!;button.disabled=true;button.click();assert.equal(binding.api.getLanguage(),'ru');button.disabled=false;button.setAttribute('inert','');button.click();assert.equal(binding.api.getLanguage(),'ru');button.removeAttribute('inert');
  const link=f.d.createElement('a');link.href='/travel.html';f.d.body.append(link);const click=new f.w.MouseEvent('click',{bubbles:true,cancelable:true});link.dispatchEvent(click);assert.equal(click.defaultPrevented,true);const modified=new f.w.MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true});link.dispatchEvent(modified);assert.equal(modified.defaultPrevented,false);
});
test('legacy bfcache retains adapters and full navigation retires globals without losing the last readable dictionary',t=>{
  const f=fixture(t),binding=bindLegacyPreferences(f.d,f.w)!;binding.api.changeLanguage('en');f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(binding.active(),true);f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(binding.active(),false);const value=f.w.localStorage.getItem('siteLanguage');binding.api.changeLanguage('jp');binding.api.toggleTheme();assert.equal(f.w.localStorage.getItem('siteLanguage'),value);assert.equal(binding.api.t('navHome'),'Home');assert.equal(bindLegacyPreferences(f.d,f.w),null);
});
test('server preference rendering keeps the original Russian/light hydration snapshot without browser storage',()=>{
  const html=renderToString(<PreferencesProvider><Probe/></PreferencesProvider>);assert.match(html,/ru<!-- -->\/<!-- -->light/);assert.match(html,/Главная/);assert.doesNotMatch(html,/jp<!-- -->/);
});
for(const language of ['en','jp'] as const)test('real head gate and actual React hydration reveal only restored copy: '+language,async t=>{
  const f=fixture(t),errors:unknown[][]=[];t.mock.method(console,'error',(...args:unknown[])=>errors.push(args));
  f.d.getElementById('react-root')!.innerHTML=renderToString(<StrictMode><PreferencesProvider><Probe/></PreferencesProvider></StrictMode>);f.w.localStorage.setItem('siteLanguage',language);f.w.localStorage.setItem('siteTheme','dark');f.w.eval(startup);assert.equal(f.d.documentElement.dataset.languagePending,language);
  const observed:string[]=[];f.w.addEventListener('jsg:language-ready',()=>observed.push(f.d.querySelector('[data-state]')!.textContent!));await f.hydrate();assert.equal(f.d.documentElement.hasAttribute('data-language-pending'),false);assert.equal(f.d.querySelector('.language-startup'),null);assert.ok(observed.length);assert.ok(observed.every(value=>value===language+'/dark'));assert.deepEqual(errors,[]);
});
test('React preference provider receives cross-tab/bfcache updates without replacing focused fields',async t=>{
  const f=fixture(t);await f.mount();const input=f.d.querySelector('input')!;input.value='saved editing';input.focus();
  f.w.localStorage.setItem('siteLanguage','en');await act(()=>f.w.dispatchEvent(new f.w.StorageEvent('storage',{key:'siteLanguage'})));assert.equal(f.d.querySelector('[data-state]')!.textContent,'en/light');
  f.w.localStorage.setItem('siteLanguage','jp');f.w.localStorage.setItem('siteTheme','dark');await act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true})));assert.equal(f.d.querySelector('[data-state]')!.textContent,'jp/dark');assert.equal(f.d.querySelector('input'),input);assert.equal(input.value,'saved editing');assert.equal(f.d.activeElement,input);
});
test('React rapid theme actions use the same current store state instead of a stale render closure',async t=>{
  const f=fixture(t);await f.mount();const theme=f.d.querySelectorAll<HTMLButtonElement>('#react-root button')[1]!;await act(()=>{theme.click();theme.click();});assert.equal(f.d.querySelector('[data-state]')!.textContent,'ru/light');assert.equal(f.w.localStorage.getItem('siteTheme'),'light');
});
test('legacy conflicting global slots are left untouched and later public replacements survive retirement',t=>{
  const f=fixture(t);Object.defineProperty(f.w,'currentLanguage',{configurable:false,value:'keep'});assert.equal(bindLegacyPreferences(f.d,f.w),null);assert.equal(f.w.JSGSitePreferences,undefined);assert.equal(f.w.eval('currentLanguage'),'keep');
  const dom=new JSDOM('<main></main>',{url:'https://example.test/other',runScripts:'outside-only'}),w=dom.window as unknown as LegacyPreferenceWindow;t.after(()=>dom.window.close());const binding=bindLegacyPreferences(w.document,w)!;const replacement=()=> 'later';Object.defineProperty(w,'t',{configurable:true,writable:true,value:replacement});binding.retire();binding.preferences.retire();assert.equal(w.eval('t'),replacement);
  assert.equal((w as unknown as {t:()=>string}).t,replacement);
});
