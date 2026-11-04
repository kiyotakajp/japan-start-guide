import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act} from 'react';
import {JSDOM} from 'jsdom';
import {bindTravelShell} from '../frontend/travel/shell';
import {createTravelComposition} from '../frontend/travel/composition';
import {readTravelComposition} from '../frontend/travel/composition-contract';
import {bindBudgetCurrency} from '../frontend/travel/currency-controller';
import type {TravelCurrencyApi,PrepareCurrency} from '../frontend/travel/currency-controller';
import {prepareCurrency} from '../frontend/travel/currency-presentation';
import {parseVisitorYen} from '../frontend/visitor/model';
import {legacyMessages} from '../frontend/preferences/legacy-copy';
import {budgetText,currencyAmountIds,currencyStorageName} from '../frontend/travel/budget-currency';
import type {Language} from '../frontend/lib/i18n';
import type {CurrencyRuntime} from '../frontend/travel/CurrencyView';

const bootstrap=new JSDOM('<!doctype html><body>');
Object.defineProperty(globalThis,'window',{value:bootstrap.window,configurable:true});Object.defineProperty(globalThis,'document',{value:bootstrap.window.document,configurable:true});
const sourceRuntime=await import('../frontend/travel-view');bootstrap.window.close();Reflect.deleteProperty(globalThis,'window');Reflect.deleteProperty(globalThis,'document');
const html=readFileSync('travel.html','utf8'),core=readFileSync('dist/client/assets/travel-view.js','utf8'),calculator=readFileSync('dist/client/assets/trip-calculator-view.js','utf8');
interface Runtime extends CurrencyRuntime {mountBudgetCurrency:typeof sourceRuntime.mountBudgetCurrency;unmountBudgetCurrency:typeof sourceRuntime.unmountBudgetCurrency}
function fixture(t:TestContext,classic=false,setup?:(w:JSDOM['window'])=>void){
  const dom=new JSDOM(html,{url:'https://example.test/travel.html',pretendToBeVisual:true,runScripts:'outside-only'}),w=dom.window,d=w.document;
  const globals=Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true}).map(([key,value])=>{
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{value,configurable:true});return{key,descriptor};
  });
  const errors:unknown[]=[],writes:string[]=[],loads:boolean[]=[],keys:(string|null|undefined)[]=[];
  w.addEventListener('error',event=>errors.push(event.error));setup?.(w);
  if(classic){w.eval(core);w.eval(calculator);}
  const runtime=classic?Reflect.get(w,'JSGTravelView') as Runtime:sourceRuntime;
  assert.deepEqual(Object.keys(runtime).sort(),Object.keys(sourceRuntime).sort(),'classic and ESM public APIs stay identical');
  const presentationRuntime={...runtime,createPortal(children,container,key){keys.push(key==null?key:String(key));return runtime.createPortal(children,container,key);}} satisfies CurrencyRuntime;
  let language:Language='ru',state:unknown={loading:false,failed:false,stale:false,rates:{USD:{rate:.006,date:'2026-11-04'}}};
  let request:TravelCurrencyApi['requestRates']=force=>{loads.push(force??false);};
  const api:TravelCurrencyApi={getRateState:()=>state,requestRates:force=>request(force),parseYen:parseVisitorYen};
  let shell!:NonNullable<ReturnType<typeof bindTravelShell>>;
  act(()=>{shell=bindTravelShell(d,{language:()=>language,translate:key=>Reflect.get(legacyMessages[language],key) as string,state:()=>({mode:'',activeRoute:false}),compose:(root,paint)=>createTravelComposition(root,paint,runtime)},runtime)!;});assert.ok(shell);
  const root=d.getElementById('tripBudgetCalculator')!;
  for(const id of currencyAmountIds){const yen=d.getElementById(id);if(yen)yen.textContent='¥10,000–20,000';}
  const native=w.Storage.prototype.setItem;
  w.Storage.prototype.setItem=function(key,value){writes.push(key);native.call(this,key,value);};
  let binding:ReturnType<typeof runtime.mountBudgetCurrency>;
  act(()=>{binding=classic?runtime.mountBudgetCurrency(root,api,()=>language):bindBudgetCurrency(root,api,()=>language,prepareCurrency,presentationRuntime);});assert.ok(binding!);
  const field=(id:string)=>d.getElementById(id) as HTMLInputElement|HTMLSelectElement;
  const edit=(id:string,value:string,type='change')=>act(()=>{const node=field(id);node.value=value;node.dispatchEvent(new w.Event(type,{bubbles:true}));});
  const notify=(name='jsg:trip-budget-updated')=>act(()=>w.dispatchEvent(new w.Event(name)));
  t.after(()=>{act(()=>shell.retire());assert.deepEqual(errors,[]);w.close();for(const{key,descriptor}of globals.reverse())if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);});
  return{w,d,root,runtime,shell,api,binding:binding!,loads,writes,keys,field,edit,notify,content:readTravelComposition(d)!,
    locale(next:Language){language=next;notify('languageChanged');},setState(next:unknown){state=next;notify('jsg:exchange-rates-updated');},setRequest(next:typeof request){request=next;}};
}

for(const classic of [false,true]){
  const name=classic?'compiled classic':'source ESM';
  test(`currency controls compose inline in the existing root (${name})`,t=>{
    const f=fixture(t,classic),snapshot=f.content.read();assert.ok(snapshot.currency);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
    assert.equal(f.d.querySelectorAll('#tripCurrencySelect').length,1);assert.equal(f.d.querySelectorAll('#tripCurrencyRetry').length,1);assert.equal(f.root.querySelectorAll('[data-travel-currency-root]').length,1);
    assert.equal(f.d.querySelector('[data-travel-currency-seed] select'),f.field('tripCurrencySelect'));
    assert.deepEqual(f.writes,[]);assert.deepEqual(f.loads,[]);
    if(!classic){for(const key of ['currency','retry','status','date','manual-summary','manual-label','manual-hint'])assert.ok(!f.keys.includes(key),`${key} must be a direct child, not a control portal`);assert.ok(f.keys.some(key=>key?.startsWith('target:')),'converted amounts remain real shared-tree portals');}
    const select=f.field('tripCurrencySelect'),manual=f.field('tripManualRateInput');manual.focus();f.edit(manual.id,'.015','input');
    const own=f.d.getElementById('tripManualRate') as HTMLDetailsElement;own.open=true;
    for(const language of ['en','jp','ru'] as const){
      f.locale(language);assert.equal(f.field(select.id),select);assert.equal(f.field(manual.id),manual);assert.equal(manual.value,'.015');assert.equal(f.d.activeElement,manual);assert.equal(own.open,true);
      assert.match(f.d.getElementById('tripCurrencyStatus')!.textContent!,/0.015 USD/);assert.equal(manual.getAttribute('aria-invalid'),'false');assert.equal(f.root.querySelector('[data-trip-converted="tripTotalRange"]')!.textContent,'≈ '+new Intl.NumberFormat({ru:'ru-RU',en:'en-US',jp:'ja-JP'}[language],{style:'currency',currency:'USD',maximumFractionDigits:0}).format(150)+' – '+new Intl.NumberFormat({ru:'ru-RU',en:'en-US',jp:'ja-JP'}[language],{style:'currency',currency:'USD',maximumFractionDigits:0}).format(300));
    }
    assert.deepEqual(f.writes,[]);assert.deepEqual(f.loads,[]);
  });
  test(`reference, invalid manual, JPY and retry flags remain declarative and recoverable (${name})`,async t=>{
    const f=fixture(t,classic),manual=f.field('tripManualRateInput'),own=f.d.getElementById('tripManualRate') as HTMLDetailsElement;
    f.edit(manual.id,'-1','input');assert.equal(manual.getAttribute('aria-invalid'),'true');assert.equal(f.root.querySelector('[data-trip-converted="tripTotalRange"]')!.textContent,'—');
    f.edit('tripCurrencySelect','JPY');assert.equal(own.hidden,true);assert.equal(manual.value,'');assert.equal(manual.getAttribute('aria-invalid'),'false');assert.equal(f.d.getElementById('tripCurrencyRetry')!.hidden,true);
    for(const target of f.root.querySelectorAll<HTMLElement>('[data-trip-converted]'))assert.equal(target.hidden,true);
    assert.deepEqual(f.loads,[]);assert.deepEqual(f.writes,[currencyStorageName]);
    f.edit('tripCurrencySelect','EUR');assert.equal(own.hidden,false);assert.deepEqual(f.loads,[false]);
    f.setState({loading:true,rates:{}});assert.equal((f.d.getElementById('tripCurrencyRetry') as HTMLButtonElement).disabled,true);
    f.setState({failed:true,loading:false,rates:{}});const retry=f.d.getElementById('tripCurrencyRetry') as HTMLButtonElement;assert.equal(retry.hidden,false);assert.equal(retry.disabled,false);
    f.setRequest(()=>Promise.reject(Error('Offline')));await act(async()=>{retry.click();await Promise.resolve();});assert.equal(f.d.getElementById(retry.id),retry);assert.equal(retry.hidden,false);
    f.edit('tripCurrencySelect','USD');f.setState({loading:false,failed:false,stale:false,rates:{USD:{rate:.006,date:'2026-11-04'}}});
    const link=f.d.querySelector<HTMLAnchorElement>('#tripCurrencyStatus a')!;assert.equal(link.href,'https://frankfurter.dev/');assert.equal(link.rel,'noopener noreferrer');assert.equal(link.target,'_blank');
    f.locale('jp');assert.equal(f.d.getElementById(retry.id),retry);assert.equal(f.d.getElementById('tripCurrencyStatus')!.textContent!.includes(budgetText('rateDate','jp')),true);
    assert.deepEqual(f.writes,[currencyStorageName,currencyStorageName,currencyStorageName]);
  });
  test(`early choice, native disabled flags and focus survive composition (${name})`,t=>{
    const f=fixture(t,classic,w=>{w.localStorage.setItem(currencyStorageName,'RUB');const field=w.document.getElementById('tripCurrencySelect') as HTMLSelectElement;field.value='EUR';field.disabled=true;field.focus();});
    const select=f.field('tripCurrencySelect');assert.equal(select.value,'EUR');assert.equal(select.disabled,true);assert.deepEqual(f.writes,[]);
    f.edit(select.id,'USD');assert.deepEqual(f.writes,[]);assert.deepEqual(f.loads,[]);f.locale('jp');assert.equal(select.disabled,true);
  });
  test(`one lifecycle rejects late rates, preserves bfcache and retires inline controls (${name})`,async t=>{
    const f=fixture(t,classic),select=f.field('tripCurrencySelect');
    act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));assert.equal(f.binding.active(),true);f.notify('pageshow');assert.equal(f.field(select.id),select);
    let resolve!:()=>void;f.setRequest(()=>new Promise<void>(yes=>{resolve=yes;}));f.edit(select.id,'EUR');
    act(()=>f.binding.retire());assert.equal(f.content.read().currency,undefined);assert.equal(f.binding.active(),false);assert.equal(f.d.getElementById('tripCurrencySelect'),null);
    const before=f.root.innerHTML;await act(async()=>{resolve();await Promise.resolve();});f.notify();assert.equal(f.root.innerHTML,before);assert.equal(f.binding.refresh(),false);assert.equal(f.runtime.mountBudgetCurrency(f.root,f.api,()=> 'ru'),null);
    assert.equal(f.shell.active(),true);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
  });
}

test('presentation rejection does not touch scaffolding, write storage or request rates',()=>{
  const dom=new JSDOM(html,{url:'https://example.test/travel.html'}),d=dom.window.document,root=d.getElementById('tripBudgetCalculator')!,before=root.innerHTML;
  let prepared=0;const reject:PrepareCurrency=()=>{prepared++;return null;};
  try{assert.equal(bindBudgetCurrency(root,{getRateState:()=>assert.fail('rate read'),parseYen:()=>assert.fail('parse'),requestRates:()=>assert.fail('request')},()=>assert.fail('language'),reject,sourceRuntime),null);assert.equal(prepared,1);assert.equal(root.innerHTML,before);assert.equal(dom.window.localStorage.length,0);}
  finally{dom.window.close();}
});

test('classic currency factory is required before any DOM mutation; its chunk contains no second React runtime',()=>{
  const dom=new JSDOM(html,{url:'https://example.test/travel.html',runScripts:'outside-only'}),w=dom.window,d=w.document,root=d.getElementById('tripBudgetCalculator')!,before=root.innerHTML;
  try{
    w.eval(core);const runtime=Reflect.get(w,'JSGTravelView') as Runtime;
    const api={getRateState(){assert.fail('read');},parseYen(){assert.fail('parse');},requestRates(){assert.fail('load');}};
    assert.equal(runtime.mountBudgetCurrency(root,api,()=> 'ru'),null);
    Reflect.set(w,'JSGTripCalculatorView',{prepareCurrency(){assert.fail('foreign mutable factory');}});assert.equal(runtime.mountBudgetCurrency(root,api,()=> 'ru'),null);
    assert.equal(root.innerHTML,before);assert.doesNotMatch(calculator,/rendererPackageName|react\.transitional\.element|react-dom-client/);
  }finally{w.close();}
});
