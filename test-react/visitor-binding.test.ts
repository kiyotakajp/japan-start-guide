import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {bindVisitorTools} from '../frontend/visitor/binding';
import type {VisitorWindow} from '../frontend/visitor/binding';
import {reactVisitorView} from '../frontend/visitor/VisitorCurrency';
import {legacyVisitorView} from '../test/helpers/visitor-native-view';
import type {VisitorRuntime} from '../frontend/visitor/view';
import type {Language} from '../frontend/lib/i18n';
import {visitorCopy} from '../frontend/visitor/data';
import {enhanceVisitorContent} from '../frontend/visitor/enhancements';
const compiled=readFileSync(new URL('../dist/client/assets/travel-view.js',import.meta.url),'utf8');
function fixture(t:TestContext,legacy=false){
  const dom=new JSDOM('<!doctype html><html lang="en"><body><main data-summary-root><button type="button" id="open">Quote</button><strong>10000 ¥</strong><p>日本</p></main></body></html>',{url:'https://example.test/travel.html',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window as unknown as VisitorWindow,d=w.document;let language:Language='en',requests=0,resolve!:(value:Response)=>void;const signals:AbortSignal[]=[],errors:unknown[]=[];
  w.addEventListener('error',event=>errors.push(event.error));w.appI18n={getLanguage:()=>language};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.fetch=(_url,options)=>{requests++;signals.push(options!.signal!);return new Promise(done=>{resolve=done;});};
  dom.window.eval(compiled);const runtime=(w as unknown as {JSGTravelView:VisitorRuntime}).JSGTravelView;
  const binding=bindVisitorTools(d,w,legacy?legacyVisitorView:reactVisitorView(runtime));assert.ok(binding);
  const opener=d.getElementById('open') as HTMLButtonElement;
  const open=(text='5000–10000 ¥',trigger:HTMLElement=opener)=>w.dispatchEvent(new w.CustomEvent('jsg:convert-yen',{detail:{text,trigger}}));
  t.after(()=>{binding.retire();assert.deepEqual(errors,[]);dom.window.close();});
  return{w,d,binding,runtime,opener,open,get requests(){return requests;},signals,language:(next:Language)=>{language=next;w.dispatchEvent(new w.Event('languageChanged'));},
    reply:()=>resolve({ok:true,json:async()=>({base:'JPY',rates:{USD:{rate:0.006,date:'2026-11-04'},RUB:{rate:0.5,date:'2026-11-04'}}})} as Response)};
}
test('visitor React modal joins the existing shared tree with stable controls, focus and one rate cache',async t=>{
  const f=fixture(t),{d,w}=f;assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);const tree=d.querySelector('[data-travel-react-root]');
  f.open();const dialog=d.querySelector('dialog')!,yen=d.querySelector<HTMLInputElement>('[name=yen]')!;assert.equal(dialog.open,true);assert.equal(yen.value,'10000');assert.equal(d.activeElement,yen);assert.equal(f.requests,1);
  f.open();assert.equal(f.requests,1);f.reply();await new Promise(setImmediate);assert.match(d.querySelector('output')!.textContent!,/60/);
  yen.value='123';yen.dispatchEvent(new w.Event('input',{bubbles:true}));f.language('jp');assert.equal(d.querySelector('[name=yen]'),yen);assert.equal(yen.value,'123');assert.equal(d.activeElement,yen);assert.equal(d.querySelector('h2')!.textContent,visitorCopy.jp.title);
  d.querySelector<HTMLButtonElement>('.visitor-close')!.click();assert.equal(dialog.open,false);assert.equal(d.activeElement,f.opener);assert.equal(d.querySelector('[data-travel-react-root]'),tree);
});
test('visitor React manual mode and locale changes preserve raw editing and explicit currency preference',async t=>{
  const f=fixture(t),{d,w}=f;f.open();f.reply();await new Promise(setImmediate);
  const currency=d.querySelector<HTMLSelectElement>('[name=currency]')!,manual=d.querySelector<HTMLInputElement>('[type=checkbox]')!,rate=d.querySelector<HTMLInputElement>('[name=rate]')!;
  currency.value='RUB';currency.dispatchEvent(new w.Event('change',{bubbles:true}));assert.equal(w.localStorage.getItem('jsg-currency-v1'),'RUB');manual.click();assert.equal(rate.value,'0.5');assert.equal(rate.parentElement!.hidden,false);
  rate.value='';rate.dispatchEvent(new w.Event('input',{bubbles:true}));f.language('ru');assert.equal(d.querySelector('[name=rate]'),rate);assert.equal(rate.value,'');assert.equal(manual.checked,true);assert.equal(d.querySelector('output')!.textContent,'—');
  rate.value='0.25';rate.dispatchEvent(new w.Event('input',{bubbles:true}));assert.match(d.querySelector('output')!.textContent!,/2\s?500/);assert.equal(f.requests,1);
  currency.value='USD';currency.dispatchEvent(new w.Event('change',{bubbles:true}));assert.equal(manual.checked,false);assert.equal(rate.value,'');assert.equal(w.localStorage.getItem('jsg-currency-v1'),'USD');
});
test('visitor modal ignores disabled, hidden, inert, foreign, detached or unowned triggers',t=>{
  const f=fixture(t),{d,w}=f;const dialog=d.querySelector('dialog')!;
  for(const attribute of ['disabled','hidden','inert']){f.opener.setAttribute(attribute,'');f.open();assert.equal(dialog.open,false,attribute);f.opener.removeAttribute(attribute);}
  const foreign=new JSDOM('<button>foreign</button>');f.open('100 ¥',foreign.window.document.querySelector('button')!);foreign.window.close();assert.equal(dialog.open,false);
  const detached=d.createElement('button');f.open('100 ¥',detached);assert.equal(dialog.open,false);d.body.append(detached);f.open('100 ¥',detached);assert.equal(dialog.open,false);
  w.dispatchEvent(new w.CustomEvent('jsg:convert-yen',{detail:{text:'100 ¥',trigger:{closest:()=>true}}}));f.open('1'.repeat(1001)+' ¥');f.open('100 USD');assert.equal(dialog.open,false);assert.equal(f.requests,0);
});
test('visitor React cancellation restores only a still-available actual opener',t=>{
  const f=fixture(t),{d,w}=f;f.open();const dialog=d.querySelector('dialog')!,event=new w.Event('cancel',{cancelable:true});dialog.dispatchEvent(event);assert.equal(event.defaultPrevented,true);assert.equal(dialog.open,false);assert.equal(d.activeElement,f.opener);
  f.open();f.opener.disabled=true;d.querySelector<HTMLButtonElement>('.visitor-close')!.click();assert.notEqual(d.activeElement,f.opener);
});
test('visitor quote retains existing programmatic conversion from a folded planner ancestor',t=>{
  const f=fixture(t);f.d.querySelector('main')!.hidden=true;f.open();assert.equal(f.d.querySelector('dialog')!.open,true);assert.equal(f.requests,1);
});
test('visitor bfcache retains state while full navigation aborts and prevents late resurrection',async t=>{
  const f=fixture(t),{d,w}=f;f.open();const dialog=d.querySelector('dialog'),api=f.binding.api;
  w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(f.binding.active(),true);assert.equal(d.querySelector('dialog'),dialog);assert.equal(f.signals[0]!.aborted,false);
  w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(f.binding.active(),false);assert.equal(f.signals[0]!.aborted,true);assert.equal(d.querySelector('dialog'),null);assert.equal(d.querySelector('[data-visitor-react-host]'),null);
  f.reply();await new Promise(setImmediate);api.requestRates(true);f.open();f.language('jp');assert.equal(f.requests,1);assert.equal(d.querySelector('dialog'),null);assert.deepEqual(api.getRateState().rates,{});
});
test('visitor duplicate mount retains exact API/cache and retired owner cannot mount again',t=>{
  const f=fixture(t);assert.equal(bindVisitorTools(f.d,f.w,reactVisitorView(f.runtime)),f.binding);assert.equal(f.w.JSGVisitorTools,f.binding.api);assert.equal(Object.isFrozen(f.binding.api),true);assert.equal(f.d.querySelectorAll('dialog').length,1);
  f.binding.retire();assert.equal(bindVisitorTools(f.d,f.w,reactVisitorView(f.runtime)),null);assert.equal(f.w.JSGVisitorTools,f.binding.api);
});
test('visitor detached main retires its React view and pending network exactly once',async t=>{
  const f=fixture(t);f.open();f.d.querySelector('main')!.remove();await new Promise(setImmediate);assert.equal(f.binding.active(),false);assert.equal(f.signals[0]!.aborted,true);assert.equal(f.d.querySelector('dialog'),null);f.reply();await new Promise(setImmediate);
});
test('visitor legacy compatibility view shares typed controller and retains non-bubbling native events',async t=>{
  const f=fixture(t,true);f.open();f.reply();await new Promise(setImmediate);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
  const yen=f.d.querySelector<HTMLInputElement>('[name=yen]')!;yen.value='5000';yen.dispatchEvent(new f.w.Event('input'));assert.match(f.d.querySelector('output')!.textContent!,/30/);
  f.language('jp');assert.equal(f.d.querySelector('[name=yen]'),yen);assert.equal(yen.value,'5000');
});
test('visitor enhancements never rewrite React-owned or private editable content',async t=>{
  const f=fixture(t),{d}=f;const main=d.querySelector('main')!;
  // A separate real legacy document exercises reversible enhancements.
  const legacy=fixture(t,true),node=legacy.d.createElement('p');legacy.d.querySelector('main')!.removeAttribute('data-summary-root');node.innerHTML='<span class="saved-note">日本語</span><textarea>日本語</textarea><span contenteditable="true">日本語</span><span>日本語</span>';legacy.d.querySelector('main')!.append(node);legacy.language('en');
  assert.equal(node.querySelector('.saved-note')!.textContent,'日本語');assert.equal(node.querySelector('textarea')!.value,'日本語');assert.equal(node.querySelector('[contenteditable]')!.textContent,'日本語');assert.match(node.lastElementChild!.textContent!,/nihongo/);
  legacy.binding.retire();assert.equal(node.lastElementChild!.textContent,'日本語');assert.equal(legacy.d.querySelector('.visitor-price'),null);assert.equal(main.querySelector('.visitor-reading'),null);
  // The actual compiled React tree is the boundary, not a fake second renderer.
  const scope=d.createElement('span');d.body.append(scope);const owner=f.runtime.joinTravelTree(scope,()=>scope.remove());assert.ok(owner);t.after(()=>owner.retire());
  owner.render(f.runtime.createElement('main',{'data-test-owned':''},f.runtime.createElement('strong',null,'10000 ¥'),f.runtime.createElement('p',null,'日本語')));
  const owned=d.querySelector<HTMLElement>('[data-test-owned]')!,original=owned.innerHTML,enhancer=enhanceVisitorContent(owned,{language:()=> 'en',price:()=> 'Convert',active:()=>true,open:()=>assert.fail('Owned content must not gain native buttons')});
  enhancer.refresh();await new Promise(setImmediate);assert.equal(owned.innerHTML,original);enhancer.dispose();
});

test('visitor rejects foreign document and existing API or dialog without touching their owner',t=>{
  const f=fixture(t),other=new JSDOM('<main><button>keep</button></main>');t.after(()=>other.window.close());
  const before=other.window.document.body.innerHTML;assert.equal(bindVisitorTools(other.window.document,f.w,legacyVisitorView),null);assert.equal(other.window.document.body.innerHTML,before);
  const w=other.window as unknown as VisitorWindow,sentinel={parseYen:()=>null,getRateState:()=>({loading:false,failed:false,stale:false,rates:{}}),requestRates:()=>{}};w.JSGVisitorTools=sentinel;
  assert.equal(bindVisitorTools(w.document,w,legacyVisitorView),null);assert.equal(w.JSGVisitorTools,sentinel);delete w.JSGVisitorTools;
  const dialog=w.document.createElement('dialog');dialog.id='currencyConverter';w.document.body.append(dialog);assert.equal(bindVisitorTools(w.document,w,legacyVisitorView),null);assert.equal(w.document.getElementById('currencyConverter'),dialog);
});

for(const legacy of [false,true])test(`account logout clears a private converter quote and draft (${legacy?'compatibility':'React'})`,async t=>{
 const f=fixture(t,legacy),{d,w}=f;d.body.classList.add('account-page');
 f.open('987654 ¥');const yen=d.querySelector<HTMLInputElement>('[name=yen]')!,rate=d.querySelector<HTMLInputElement>('[name=rate]')!,manual=d.querySelector<HTMLInputElement>('[type=checkbox]')!,dialog=d.querySelector('dialog')!;
 manual.click();rate.value='0.1234';rate.dispatchEvent(new w.Event('input',{bubbles:true}));
 w.dispatchEvent(new w.Event('jsg:account-cleared'));
 assert.equal(dialog.open,false);assert.equal(yen.value,'100000');assert.equal(rate.value,'');assert.equal(manual.checked,false);assert.doesNotMatch(dialog.textContent??'',/987.?654/);
 f.reply();await new Promise(setImmediate);assert.equal(dialog.open,false);assert.equal(yen.value,'100000');assert.notEqual(d.activeElement,f.opener);
});
test('account-clear event does not reset a public travel comparison',t=>{
 const f=fixture(t);f.open('987654 ¥');f.w.dispatchEvent(new f.w.Event('jsg:account-cleared'));assert.equal(f.d.querySelector('dialog')!.open,true);assert.equal(f.d.querySelector<HTMLInputElement>('[name=yen]')!.value,'987654');
});
