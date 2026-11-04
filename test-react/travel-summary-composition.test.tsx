import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {act} from 'react';
import {JSDOM} from 'jsdom';
import {bindTravelShell} from '../frontend/travel/shell';
import {createTravelComposition} from '../frontend/travel/composition';
import {bindTripCalculator} from '../frontend/travel/calculator';
import type {TripCalculatorView,TripCalculatorRuntime} from '../frontend/travel/calculator';
import {bindBudgetCurrency} from '../frontend/travel/currency-controller';
import {prepareCurrency} from '../frontend/travel/currency-presentation';
import {calculatorCopyKeys,calculatorDraftKey} from '../frontend/travel/calculator-copy';
import {calculateTripBudget,tripDay,tripDateRange} from '../frontend/route/trip-budget-model';
import type {TripRates,TripRoute} from '../frontend/route/trip-budget-model';
import {parseVisitorYen} from '../frontend/visitor/model';
import {budgetText,currencyStorageName} from '../frontend/travel/budget-currency';
import {legacyMessages} from '../frontend/preferences/legacy-copy';
import type {Language} from '../frontend/lib/i18n';
import {semantic} from './helpers/travel-content';

const bootstrap=new JSDOM('<!doctype html><body>');
Object.defineProperty(globalThis,'window',{value:bootstrap.window,configurable:true});Object.defineProperty(globalThis,'document',{value:bootstrap.window.document,configurable:true});
const sourceRuntime=await import('../frontend/travel-view');bootstrap.window.close();Reflect.deleteProperty(globalThis,'window');Reflect.deleteProperty(globalThis,'document');
const html=readFileSync('travel.html','utf8'),core=readFileSync('dist/client/assets/travel-view.js','utf8'),compiledCalculator=readFileSync('dist/client/assets/trip-calculator-view.js','utf8');
type Localized=Record<Language,string>;
type Rates=TripRates&{origins:Record<string,{label:Localized;cities:Record<string,{label:Localized}>}>;arrivals:Record<string,{label:Localized}>};
const providers:Record<string,unknown>={};providers.window=providers;
for(const file of ['assets/js/trip-rates.js','assets/js/guide-catalog.js'])runInNewContext(readFileSync(file,'utf8'),providers,{timeout:1000});
const rates=providers.JSGTripRates as Rates,catalog=providers.JSGGuideCatalog as{routes:(TripRoute&{title:Localized})[]};
function packet(language:Language):TripCalculatorView{
  return{language,copy:Object.fromEntries(calculatorCopyKeys.map(key=>[key,legacyMessages[language][key]])) as TripCalculatorView['copy'],
    countries:Object.entries(rates.origins).map(([id,item])=>({id,label:item.label[language],cities:Object.entries(item.cities).map(([id,item])=>({id,label:item.label[language]}))})),
    arrivals:Object.entries(rates.arrivals).map(([id,item])=>({id,label:item.label[language]})),routes:catalog.routes.map(item=>({id:item.id,label:item.title[language],days:item.days}))};
}
function fixture(t:TestContext,{classic=false,compose=true,language='ru' as Language}={}){
  const dom=new JSDOM(html,{url:'https://example.test/travel.html',pretendToBeVisual:true,runScripts:'outside-only'}),w=dom.window,d=w.document;
  const globals=Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true}).map(([key,value])=>{
    const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{value,configurable:true});return{key,descriptor};
  });
  if(classic){w.eval(core);w.eval(compiledCalculator);}
  const base=classic?Reflect.get(w,'JSGTravelView') as typeof sourceRuntime:sourceRuntime,keys:(string|null|undefined)[]=[],errors:unknown[]=[],writes:string[]=[];
  const runtime={...base,createPortal(children,container,key){keys.push(key==null?key:String(key));return base.createPortal(children,container,key);}} satisfies TripCalculatorRuntime;
  w.addEventListener('error',event=>errors.push(event.error));w.HTMLElement.prototype.scrollIntoView=function(){};w.matchMedia=()=>({matches:true} as MediaQueryList);
  let closed=false,calculations=0,mode:''|'build'|'routes'='',state:unknown={loading:false,failed:false,stale:false,rates:{USD:{rate:.006,date:'2026-11-04'}}};
  const native=w.Storage.prototype.setItem;w.Storage.prototype.setItem=function(key,value){writes.push(key);native.call(this,key,value);};
  let shell!:NonNullable<ReturnType<typeof bindTravelShell>>,calculator!:NonNullable<ReturnType<typeof bindTripCalculator>>,currency!:NonNullable<ReturnType<typeof bindBudgetCurrency>>;
  act(()=>{
    shell=bindTravelShell(d,{language:()=>language,translate:key=>legacyMessages[language][key],state:()=>({mode,activeRoute:false}),...(compose?{compose:(root:HTMLElement,paint:()=>boolean)=>createTravelComposition(root,paint,runtime)}:{})},runtime)!;assert.ok(shell);
    const root=d.getElementById('tripBudgetCalculator')!;
    calculator=bindTripCalculator(root,packet(language),{model:{calculate(input){calculations++;return calculateTripBudget(input,{},rates,{JSGGuideCatalog:catalog});},day:tripDay,dateRange:tripDateRange},build(){},route(){}},runtime)!;assert.ok(calculator);
    const api={getRateState:()=>state,parseYen:parseVisitorYen,requestRates(){}};
    currency=classic?base.mountBudgetCurrency(root,api,()=>language)!:bindBudgetCurrency(root,api,()=>language,prepareCurrency,runtime)!;assert.ok(currency);
  });
  const close=()=>{if(closed)return;closed=true;act(()=>shell.retire());assert.deepEqual(errors,[]);w.close();for(const{key,descriptor}of globals.reverse())if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);};t.after(close);
  const field=(id:string)=>d.getElementById(id) as HTMLInputElement|HTMLSelectElement;
  const edit=(id:string,value:string,type='input')=>act(()=>{const node=field(id);node.value=value;node.dispatchEvent(new w.Event(type,{bubbles:true}));});
  const notify=(name='jsg:trip-budget-updated')=>act(()=>w.dispatchEvent(new w.Event(name)));
  return{w,d,root:d.getElementById('tripBudgetCalculator')!,shell,calculator,currency,keys,writes,field,edit,notify,close,calculations:()=>calculations,
    locale(next:Language){act(()=>{language=next;w.dispatchEvent(new w.Event('languageChanged'));calculator.refresh(packet(language));});},
    setState(next:unknown){state=next;notify('jsg:exchange-rates-updated');},mode(next:typeof mode){mode=next;act(()=>shell.refresh());}};
}

const variants=['default','manual','yen','invalid','dates','stale','zero-reserve'] as const;
function scenario(f:ReturnType<typeof fixture>,variant:typeof variants[number]){
  f.edit('tripOriginCountry','korea','change');f.edit('tripOriginCity','busan','change');f.edit('tripTravelers','3');act(()=>f.calculator.selectRoute('golden-10'));
  if(variant==='manual')f.edit('tripManualRateInput','.015');
  if(variant==='yen')f.edit('tripCurrencySelect','JPY','change');
  if(variant==='invalid')f.edit('tripTravelers','');
  if(variant==='dates'){f.edit('tripStartDate','2028-04-01');f.edit('tripEndDate','2028-04-10');}
  if(variant==='stale')f.setState({failed:true,stale:true,rates:{USD:{rate:.006,date:'2026-11-04'}}});
  if(variant==='zero-reserve')f.edit('tripReserveSelect','0','change');
}
for(const language of ['ru','en','jp'] as const)test(`complete inline budget DOM matches the actual retained adapters across seven variants (${language})`,t=>{
  for(const variant of variants){const before=fixture(t,{language,compose:false});scenario(before,variant);const expected=semantic(before.root);before.close();
    const after=fixture(t,{language});scenario(after,variant);assert.deepEqual(semantic(after.root),expected,variant);after.close();}
});

for(const classic of [false,true]){
  const name=classic?'compiled classic':'source ESM';
  test(`summary and conversions are direct children, with canonical math and no duplicate calculation (${name})`,t=>{
    const f=fixture(t,{classic});scenario(f,'default');assert.equal(f.calculator.snapshot()!.totalLow,704940);assert.equal(f.calculator.snapshot()!.total,1275660);
    if(!classic){assert.ok(!f.keys.some(key=>key?.startsWith('calculator')||key?.startsWith('target:')||key?.startsWith('copy:')));assert.equal(f.keys.length,0,'form, summary and currency have no target portals at all');}
    const count=f.calculations();f.edit('tripManualRateInput','.015');f.setState({loading:false,rates:{}});f.notify();assert.equal(f.calculations(),count,'presentation repaint must not recalculate a trip');
    assert.equal(f.root.querySelector('[data-trip-converted="tripTotalRange"]')!.textContent,'≈ '+new Intl.NumberFormat('ru-RU',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(10574.1)+' – '+new Intl.NumberFormat('ru-RU',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(19134.9));
    assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(f.d.querySelectorAll('#tripBudgetStatus').length,1);
  });
  test(`no post-mount clearing, holder creation or hidden-attribute toggling touches direct content (${name})`,t=>{
    const f=fixture(t,{classic}),manual=f.field('tripManualRateInput'),select=f.field('tripCurrencySelect'),people=f.field('tripTravelers');
    const nativeCreate=f.d.createElement.bind(f.d);f.d.createElement=function<K extends keyof HTMLElementTagNameMap>(tag:K,options?:ElementCreationOptions){assert.notEqual(tag,'small','converted holders must be React-owned');return nativeCreate(tag,options);};
    for(const node of f.root.querySelectorAll<HTMLElement>('[data-trip-converted],#tripManualRate,#tripBudgetForm,#tripTotalRange,#tripBudgetTips,[data-budget-copy]')){
      node.replaceChildren=()=>assert.fail('Direct content must not be cleared manually');node.toggleAttribute=()=>assert.fail('Visibility must be a React prop');
    }
    for(const language of ['en','jp','ru'] as const){f.edit('tripManualRateInput','.015');f.locale(language);f.mode('build');f.mode('routes');f.edit('tripCurrencySelect','JPY','change');assert.equal(f.d.getElementById('tripManualRate')!.hidden,true);f.edit('tripCurrencySelect','USD','change');}
    assert.equal(f.field(manual.id),manual);assert.equal(f.field(select.id),select);assert.equal(f.field(people.id),people);
  });
  test(`invalid/valid summary cycles retain editing buffers, draft writes and exactly one set of rows/icons (${name})`,t=>{
    const f=fixture(t,{classic});scenario(f,'default');const people=f.field('tripTravelers'),manual=f.field('tripManualRateInput');manual.value='.015';f.writes.length=0;
    for(let i=0;i<3;i++){
      f.edit(people.id,'');people.focus();f.locale('jp');assert.equal(f.d.activeElement,people);assert.equal(people.value,'');assert.equal(f.d.getElementById('tripBudgetTips')!.children.length,0);assert.equal(f.calculator.snapshot(),null);
      f.edit(people.id,'3');assert.equal(f.root.querySelectorAll('[data-trip-converted]').length,10);assert.equal(f.d.getElementById('tripBudgetTips')!.querySelectorAll('svg use').length,3);assert.equal(f.root.querySelectorAll('.trip-summary-lines-pro svg use').length,7);
      assert.equal(f.field(manual.id),manual);assert.equal(manual.value,'.015');assert.equal(f.root.querySelector('[data-budget-copy="private"]')!.textContent,budgetText('draftSaved','jp'));
    }
    assert.deepEqual(f.writes,Array(6).fill(calculatorDraftKey));assert.ok(!f.writes.includes(currencyStorageName));
    act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));f.notify('pageshow');assert.equal(f.field(people.id),people);
    act(()=>f.shell.retire());assert.equal(f.calculator.active(),false);assert.equal(f.currency.active(),false);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
  });
}
