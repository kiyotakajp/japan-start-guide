import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';
import {createAccountSyncNotice} from '../frontend/account/sync-notice';
import type {AccountSyncNoticeWindow} from '../frontend/account/sync-notice';
import {createAccountSync} from '../frontend/account/sync-model';
import type {AccountSync} from '../frontend/account/sync-model';
import type * as TravelView from '../frontend/travel-view';
import {bindLegacyPreferences} from '../frontend/preferences/legacy';
import type {LegacyPreferenceWindow} from '../frontend/preferences/legacy';
import {enhanceVisitorContent} from '../frontend/visitor/enhancements';
const [route,travel,facade]=await Promise.all([
 readFile(new URL('../dist/client/assets/route-languages.js',import.meta.url),'utf8'),
 readFile(new URL('../dist/client/assets/travel-view.js',import.meta.url),'utf8'),
 readFile(new URL('../assets/js/account-sync.js',import.meta.url),'utf8'),
]);
type Language='ru'|'en'|'jp';
function fixture(t:TestContext,mode:'route'|'travel'|'late'='route',language:Language='ru'){
 const errors:unknown[]=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error));console.on('error',error=>errors.push(error));
 const dom=new JSDOM('<!doctype html><body><main id="main"></main></body>',{url:`https://guide.example/${mode==='travel'?'travel':'move'}.html`,runScripts:'outside-only',virtualConsole:console}),w=dom.window,d=w.document;
 let lang:unknown=language;w.addEventListener('error',event=>errors.push(event.error));
 const win=w as unknown as AccountSyncNoticeWindow;win.appI18n={getLanguage:()=>lang};
 if(mode!=='late')w.eval(mode==='route'?route:travel);
 const owner=createAccountSyncNotice(win),change=(value:unknown)=>{lang=value;w.dispatchEvent(new w.Event('languageChanged'));};
 t.after(()=>{owner.retire();w.dispatchEvent(new w.PageTransitionEvent('pagehide'));assert.deepEqual(errors,[]);w.close();});
 return{w,d,win,owner,change,notice:()=>{const host=d.querySelector<HTMLElement>('.account-sync-notice');assert.ok(host);return host;}};
}
for(const mode of ['route','travel'] as const)for(const language of ['ru','en','jp'] as const)test(`account notice ${mode}/${language} retains its host through locale and top-layer moves`,t=>{
 const f=fixture(t,mode,language);f.owner.show();const host=f.notice(),old=host.querySelector('button')!;
 assert.equal(host.parentElement,f.d.body);assert.equal(host.children.length,3);assert.equal(host.getAttribute('role'),'alert');
 const dialog=f.d.createElement('dialog');dialog.open=true;f.d.body.append(dialog);f.owner.show();assert.equal(f.notice(),host);assert.equal(host.parentElement,dialog);
 for(const lang of ['en','jp','ru']){f.change(lang);assert.equal(f.notice(),host);assert.equal(host.parentElement,dialog);assert.equal(host.querySelector('a')?.getAttribute('href'),'account.html#saved');}
 old.click();assert.equal(f.notice(),host);dialog.open=false;dialog.dispatchEvent(new f.w.Event('close'));assert.equal(host.parentElement,f.d.body);
 host.querySelector('button')!.click();assert.equal(f.d.querySelector('.account-sync-notice'),null);f.change('jp');assert.equal(f.d.querySelector('.account-sync-notice'),null);
 f.owner.show();assert.notEqual(f.notice(),host);assert.equal(f.d.querySelectorAll('.account-sync-notice').length,1);
});
test('travel notice shares the existing tree and never remounts or removes a sibling draft',t=>{
 const f=fixture(t,'travel'),view=(f.w as unknown as {JSGTravelView:typeof TravelView}).JSGTravelView,scope=f.d.getElementById('main')!;
 const sibling=view.joinTravelTree(scope,()=>{});assert.ok(sibling);sibling.render(view.createPortal(view.createElement('input',{defaultValue:'original'}),scope));
 const input=scope.querySelector('input')!;input.value='uncommitted draft';input.focus();input.setSelectionRange(2,8);
 for(const lang of ['ru','en','jp']){f.owner.show();f.change(lang);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(scope.querySelector('input'),input);assert.equal(input.value,'uncommitted draft');assert.equal(f.d.activeElement,input);}
 f.notice().querySelector('button')!.click();assert.equal(sibling.active(),true);assert.equal(scope.querySelector('input'),input);assert.equal(input.selectionStart,2);assert.equal(input.selectionEnd,8);sibling.retire();
});
for(const mode of ['route','travel'] as const)test(`account notice ${mode} rejects disabled, hidden, inert, detached and retired close actions`,t=>{
 const f=fixture(t,mode);f.owner.show();const host=f.notice(),button=host.querySelector('button')!;
 for(const guard of ['disabled','hidden','inert','fieldset'] as const){
  let fieldset:HTMLFieldSetElement|undefined;
  if(guard==='disabled')button.disabled=true;else if(guard==='fieldset'){fieldset=f.d.createElement('fieldset');fieldset.disabled=true;f.d.body.append(fieldset);fieldset.append(host);}else host.setAttribute(guard,'');
  button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true}));assert.equal(f.notice(),host,guard);
  if(guard==='disabled')button.disabled=false;else if(fieldset){f.d.body.append(host);fieldset.remove();}else host.removeAttribute(guard);
 }
 host.remove();button.click();assert.equal(host.children.length,3);f.d.body.append(host);
 f.owner.retire();button.click();f.owner.show();f.change('en');assert.equal(f.d.querySelector('.account-sync-notice'),null);assert.equal(f.owner.active(),false);
});
test('the native move page lazily reuses one route renderer, paints on load and removes only its owned loader',t=>{
 const f=fixture(t,'late');f.owner.show();const host=f.notice(),loader=f.d.querySelector<HTMLScriptElement>('script')!;
 assert.equal(host.children.length,0);assert.equal(loader.getAttribute('src'),'/react-assets/assets/route-languages.js');f.owner.show();assert.equal(f.d.querySelectorAll('script').length,1);
 f.w.eval(route);loader.dispatchEvent(new f.w.Event('load'));assert.equal(f.notice(),host);assert.equal(host.children.length,3);f.owner.retire();assert.equal(loader.isConnected,false);
});
test('a pending external renderer is borrowed, not replaced or removed, and an absent locale uses native Russian copy',t=>{
 const f=fixture(t,'late'),script=f.d.createElement('script');script.src='/react-assets/assets/route-languages.js?v=existing';f.d.body.append(script);f.change('unknown');f.owner.show();assert.equal(f.d.querySelectorAll('script').length,1);
 f.w.eval(route);script.dispatchEvent(new f.w.Event('load'));assert.match(f.notice().textContent!,/В аккаунте/);f.owner.retire();assert.equal(script.isConnected,true);
});
test('full navigation retires the notice but bfcache suspension retains it; late requests cannot recreate it',async t=>{
 const f=fixture(t);let answer:()=>void=()=>{};
 const account=createAccountSync(async path=>path==='/api/auth/me'?{ok:true,json:async()=>({csrfToken:'synthetic'})}:await new Promise(resolve=>{answer=()=>resolve({ok:false,json:async()=>({error:{code:'SAVED_LIMIT_REACHED'}})});}),f.owner.show);
 await account.ready;f.owner.show();const host=f.notice();f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(f.notice(),host);assert.equal(f.owner.active(),true);
 const pending=account.saveItem({});await Promise.resolve();f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide'));answer();assert.equal(await pending,false);assert.equal(f.d.querySelector('.account-sync-notice'),null);assert.equal(f.owner.active(),false);
});
test('duplicate classic installation retains one auth request, one frozen API and one language listener owner',async t=>{
 const f=fixture(t),calls:string[]=[];f.owner.retire();f.w.fetch=async path=>{calls.push(String(path));return{ok:true,json:async()=>({csrfToken:'synthetic'})} as Response;};
 f.w.eval(facade);const api=(f.w as unknown as {JapanStartAccount:AccountSync}).JapanStartAccount;f.w.eval(facade);assert.equal((f.w as unknown as {JapanStartAccount:AccountSync}).JapanStartAccount,api);assert.equal(await api.ready,true);assert.deepEqual(calls,['/api/auth/me']);assert.equal(Object.isFrozen(api),true);
});
test('actual legacy translation and visitor decorators leave JSX notice contents untouched',t=>{
 const f=fixture(t);delete f.win.appI18n;
 const preferences=bindLegacyPreferences(f.d,f.w as unknown as LegacyPreferenceWindow);assert.ok(preferences);
 f.owner.show();const host=f.notice(),message=host.querySelector('p')!,original=message.textContent;message.dataset.i18n='navHome';
 const main=f.d.getElementById('main')!;main.append(host);
 const visitor=enhanceVisitorContent(main,{language:()=> 'ru',price:()=> 'Currency',open:()=>{throw Error('No native currency');},active:()=>true});
 preferences.api.translatePage();visitor.refresh();assert.equal(host.querySelector('p'),message);assert.equal(message.textContent,original);assert.equal(host.querySelectorAll('.visitor-price,.visitor-term').length,0);
 visitor.dispose();preferences.retire();
});
