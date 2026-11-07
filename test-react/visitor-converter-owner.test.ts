import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';
import {browserFixtures} from '../test/helpers/browser-fixtures.js';
const [entry,route,account,arrival]=await Promise.all([readFile('assets/js/visitor-tools.js','utf8'),readFile('dist/client/assets/route-languages.js','utf8'),readFile('dist/client/assets/account-arrival-react.js','utf8'),readFile('assets/js/arrival-model.js','utf8')]);
async function fixture(t:TestContext,page='personal-route',ready=true){
 const errors:string[]=[],console=new VirtualConsole();for(const kind of ['error','warn'] as const)console.on(kind,value=>errors.push(String(value)));console.on('jsdomError',value=>errors.push(String(value)));
 const dom=new JSDOM('<!doctype html><html lang="en"><body class="'+page+'-page"><main data-summary-root><button type="button" id="quote">Quote</button></main><script src="/react-assets/assets/'+(page==='account'?'account-arrival-react':'route-languages')+'.js"></script></body></html>',{url:'https://guide.example/'+page+'.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console});
 const w=dom.window,d=w.document;let requests=0,resolve!:(value:Response)=>void;const signals:AbortSignal[]=[];
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){if(this.open){this.open=false;this.dispatchEvent(new w.Event('close'));}};
 w.fetch=(_path,options)=>{requests++;signals.push(options!.signal!);return new Promise(done=>{resolve=done;});};
 function load(){if(page==='account'){w.eval(arrival);w.eval(account);}else w.eval(route);}
 if(ready)load();
 const host=w as unknown as import('../frontend/visitor/entry-binding').VisitorEntryWindow;
 const run=()=>w.eval(entry),quote=()=>w.dispatchEvent(new w.CustomEvent('jsg:convert-yen',{detail:{text:'50,000–100,000 JPY',trigger:d.getElementById('quote')}}));
 t.after(()=>{w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));w.close();assert.deepEqual(errors,[]);});
 return{w,d,host,load,run,quote,errors,signals,requests:()=>requests,reply:async()=>{resolve(new Response(JSON.stringify({base:'JPY',rates:{USD:{rate:0.006,date:'2026-11-06'},RUB:{rate:0.5,date:'2026-11-06'}}})));await new Promise(setImmediate);}};
}

for(const page of ['personal-route','account'])test(`actual ${page} renderer is borrowed and one existing sibling tree survives converter retirement`,async t=>{
 const f=await fixture(t,page),runtime=page==='account'?f.host.JSGAccountReact!.documentChromeRuntime!:f.host.JSGRouteLanguages!.housingReactRuntime!.documentChromeRuntime!;
 const marker=f.d.createElement('span');f.d.body.append(marker);const sibling=runtime.joinTravelTree(marker,()=>marker.remove());assert.ok(sibling);sibling.render(runtime.createPortal(runtime.createElement('p',{'data-sibling':''},'keep'),f.d.body));
 const tree=f.d.querySelector('[data-travel-react-root]');f.run();const owner=f.host.JSGVisitorToolsModule!;assert.equal(owner.version,1);assert.equal(Object.isFrozen(owner),true);
 assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(f.d.querySelector('#currencyConverter')!.parentElement,f.d.body);
 f.quote();assert.equal(f.requests(),1);owner.retire();assert.equal(f.d.querySelector('#currencyConverter'),null);assert.equal(f.d.querySelector('[data-travel-react-root]'),tree);assert.equal(f.d.querySelector('[data-sibling]')!.textContent,'keep');assert.equal(f.signals[0]!.aborted,true);sibling.retire();
});

test('compiled facade reevaluation retains one entry, view, API, pending request and shared tree',async t=>{
 const f=await fixture(t);f.run();const owner=f.host.JSGVisitorToolsModule,api=f.host.JSGVisitorTools,dialog=f.d.querySelector('#currencyConverter');f.quote();
 f.run();f.run();assert.equal(f.host.JSGVisitorToolsModule,owner);assert.equal(f.host.JSGVisitorTools,api);assert.equal(f.d.querySelector('#currencyConverter'),dialog);assert.equal(f.requests(),1);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
 owner!.mount(f.d);assert.equal(f.requests(),1);
});

test('pending account renderer readiness is waited for without creating visible fallback UI, a loader or another renderer',async t=>{
 const f=await fixture(t,'account',false),script=f.d.querySelector('script')!;f.run();const owner=f.host.JSGVisitorToolsModule!;
 assert.equal(owner.mount(f.d),null);assert.equal(f.host.JSGVisitorTools,undefined);assert.equal(f.d.querySelector('dialog'),null);assert.equal(f.d.querySelectorAll('script').length,1);
 f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));f.load();script.dispatchEvent(new f.w.Event('load'));assert.equal(owner.active(),true);assert.equal(f.d.querySelectorAll('#currencyConverter').length,1);
 script.dispatchEvent(new f.w.Event('load'));assert.equal(f.d.querySelectorAll('#currencyConverter').length,1);assert.equal(f.requests(),0);
});

test('full navigation retires a still-pending renderer subscription and refuses late load or explicit remount',async t=>{
 const f=await fixture(t,'personal-route',false);f.run();const owner=f.host.JSGVisitorToolsModule!;f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));f.load();f.d.querySelector('script')!.dispatchEvent(new f.w.Event('load'));f.run();
 assert.equal(owner.active(),false);assert.equal(owner.mount(f.d),null);assert.equal(f.host.JSGVisitorTools,undefined);assert.equal(f.d.querySelector('dialog'),null);
});

test('classic controls preserve non-bubbling events and real clicks without duplicate conversion signals',async t=>{
 const f=await fixture(t);f.run();f.quote();await f.reply();let signals=0;f.w.addEventListener('jsg:exchange-rates-updated',()=>signals++);
 const manual=f.d.querySelector<HTMLInputElement>('[type=checkbox]')!,rate=f.d.querySelector<HTMLInputElement>('[name=rate]')!,currency=f.d.querySelector<HTMLSelectElement>('[name=currency]')!;
 manual.click();assert.equal(manual.checked,true);assert.equal(rate.parentElement!.hidden,false);assert.equal(signals,1);rate.value='0.01234';rate.dispatchEvent(new f.w.Event('input'));assert.equal(signals,2);
 currency.value='RUB';currency.dispatchEvent(new f.w.Event('change'));assert.equal(signals,3);assert.equal(manual.checked,false);assert.equal(rate.value,'');
 manual.checked=true;manual.dispatchEvent(new f.w.Event('change',{bubbles:true}));assert.equal(signals,4);assert.equal(manual.checked,true);assert.equal(f.requests(),1);
});

test('cached navigation retains input identity and source-event behavior while detaching main refuses late work',async t=>{
 const f=await fixture(t);f.run();const owner=f.host.JSGVisitorToolsModule!;f.quote();const yen=f.d.querySelector<HTMLInputElement>('[name=yen]')!;yen.value='234567';yen.dispatchEvent(new f.w.Event('input'));
 f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(owner.active(),true);assert.equal(f.d.querySelector('[name=yen]'),yen);assert.equal(yen.value,'234567');
 f.d.querySelector('main')!.remove();await new Promise(setImmediate);assert.equal(owner.active(),false);assert.equal(f.d.querySelector('dialog'),null);assert.equal(f.signals[0]!.aborted,true);await f.reply();assert.equal(owner.mount(f.d),null);assert.equal(f.d.querySelector('dialog'),null);
});

test('foreign documents and malformed module/runtime owners are refused without taking over their content',async t=>{
 const f=await fixture(t),{installVisitorEntry}=await import('../frontend/visitor/entry-binding');const other=new JSDOM('<main>keep</main>');t.after(()=>other.window.close());assert.equal(installVisitorEntry(other.window.document,f.host),null);
 const bad={version:1,document:f.d};Object.defineProperty(f.w,'JSGVisitorToolsModule',{value:bad,configurable:true});assert.equal(installVisitorEntry(f.d,f.host),null);assert.equal(f.d.querySelector('dialog'),null);assert.equal(f.host.JSGVisitorToolsModule,bad);
});

test('the shared browser fixture emits one real-lifecycle pagehide before removing direct-body JSX portal targets',t=>{
 const errors:string[]=[],console=new VirtualConsole();console.on('error',value=>errors.push(String(value)));console.on('jsdomError',value=>errors.push(String(value)));
 const pages=browserFixtures(),dom=pages.track(new JSDOM('<html lang="en"><body><main data-summary-root>keep</main></body></html>',{url:'https://guide.example/personal-route.html',runScripts:'outside-only',virtualConsole:console})),w=dom.window;
 t.after(()=>pages.closeAll());let hides=0,bodyPresent=false;w.addEventListener('pagehide',()=>{hides++;bodyPresent=Boolean(w.document.body);});
 w.eval(route);w.eval(entry);const owner=(w as unknown as import('../frontend/visitor/entry-binding').VisitorEntryWindow).JSGVisitorToolsModule!;assert.equal(owner.active(),true);
 pages.closeAll();pages.closeAll();assert.equal(hides,1);assert.equal(bodyPresent,true);assert.equal(owner.active(),false);assert.deepEqual(errors,[]);
});
