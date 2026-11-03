import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { calculateTripBudget, tripDay, tripDateRange } from '../frontend/route/trip-budget-model';
import type { TripRates, TripRoute } from '../frontend/route/trip-budget-model';
import type { Language } from '../frontend/lib/i18n';
import { calculatorCopyKeys, calculatorDefaults, calculatorDraftKey, calculatorFields } from '../frontend/travel/calculator-copy';
import type { CalculatorField, CalculatorValues } from '../frontend/travel/calculator-copy';
import type { TripCalculatorView } from '../frontend/travel/calculator';

const bootstrap = new JSDOM('<!doctype html><body></body>');
Object.defineProperty(globalThis,'window',{value:bootstrap.window,configurable:true}); Object.defineProperty(globalThis,'document',{value:bootstrap.window.document,configurable:true});
const runtime = await import('../frontend/travel-view');
const { bindTripCalculator, readTripCalculator } = await import('../frontend/travel/calculator');
bootstrap.window.close();
type Localized = Record<Language,string>;
type Rates = TripRates & { origins: Record<string,{label:Localized;cities:Record<string,{label:Localized;base:number[]}>}>; arrivals:Record<string,{label:Localized;multiplier:number}> };
const scope: Record<string,unknown> = {}; scope.window = scope;
for (const path of ['assets/js/trip-rates.js','assets/js/guide-catalog.js']) runInNewContext(await readFile(path,'utf8'),scope);
const rates = scope.JSGTripRates as Rates, catalog = scope.JSGGuideCatalog as { routes:(TripRoute & {title:Localized})[] };
const html = await readFile('travel.html','utf8');
function packet(language: Language = 'en'): TripCalculatorView {
  return {language,copy:Object.fromEntries(calculatorCopyKeys.map(key=>[key,`${language}:${key}`])) as TripCalculatorView['copy'],
    countries:Object.entries(rates.origins).map(([id,item])=>({id,label:item.label[language],cities:Object.entries(item.cities).map(([id,city])=>({id,label:city.label[language]}))})),
    arrivals:Object.entries(rates.arrivals).map(([id,item])=>({id,label:item.label[language]})),routes:Array.from(catalog.routes,item=>({id:item.id,label:item.title[language],days:item.days}))};
}
function fixture(t: TestContext, setup: (w:JSDOM['window'])=>void = () => {}) {
  const dom = new JSDOM(html,{url:'https://example.test/travel.html',pretendToBeVisual:true}), w=dom.window,d=w.document;
  const changes:{key:string;descriptor:PropertyDescriptor|undefined}[]=[],errors:unknown[]=[],writes:{key:string;value:string}[]=[],actions:string[]=[];
  for(const [key,value] of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true})){
    changes.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  w.HTMLElement.prototype.scrollIntoView=function(){};w.matchMedia=()=>({matches:true} as MediaQueryList);
  w.addEventListener('error',event=>errors.push(event.error));
  w.localStorage.setItem('customJapanPlaces','[keep places');w.localStorage.setItem('japanPlaceStatuses','{keep statuses');w.localStorage.setItem('unrelated','kept');
  setup(w);
  const nativeSet=w.Storage.prototype.setItem;
  w.Storage.prototype.setItem=function(key:string,value:string){writes.push({key,value});nativeSet.call(this,key,value);};
  const root=d.getElementById('tripBudgetCalculator')!,form=d.getElementById('tripBudgetForm')!;
  let view=packet(),binding!:NonNullable<ReturnType<typeof bindTripCalculator>>,calculations=0,currency:ReturnType<typeof runtime.mountBudgetCurrency>;
  const ports={model:{day:tripDay,dateRange:tripDateRange,calculate(input:Record<string,unknown>){calculations++;return calculateTripBudget(input,{},rates,{JSGGuideCatalog:catalog});}},build(){actions.push('build');},route(id:string){actions.push(`route:${id}`);}};
  act(()=>{binding=bindTripCalculator(root,view,ports,runtime)!;});assert.ok(binding);
  t.after(()=>{
    act(()=>{binding.retire();currency?.retire();});assert.deepEqual(errors,[]);w.close();
    for(const {key,descriptor} of changes.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}
  });
  const field=(id:CalculatorField)=>{const node=d.getElementById(id);assert.ok(node instanceof w.HTMLInputElement || node instanceof w.HTMLSelectElement);return node;};
  const edit=(id:CalculatorField,value:string,type='change',bubbles=false)=>act(()=>{const node=field(id);node.value=value;node.dispatchEvent(new w.Event(type,{bubbles}));});
  const values=()=>Object.fromEntries(calculatorFields.map(id=>[id,field(id).value])) as CalculatorValues;
  const set=(patch:Partial<CalculatorValues>)=>{
    if(patch.tripOriginCountry && patch.tripOriginCountry!==field('tripOriginCountry').value)edit('tripOriginCountry',patch.tripOriginCountry);
    act(()=>{for(const [id,value] of Object.entries(patch))field(id as CalculatorField).value=value;field('tripReserveSelect').dispatchEvent(new w.Event('change'));});
  };
  const refresh=(language:Language)=>act(()=>{view=packet(language);assert.equal(binding.refresh(view),true);});
  return {w,d,root,form,binding,ports,writes,actions,field,edit,set,values,refresh,calculations:()=>calculations,
    currency(){act(()=>{currency=runtime.mountBudgetCurrency(root,{getRateState:()=>({rates:{USD:{rate:.006,date:'2026-11-03'}}}),requestRates(){},parseYen(text:string){const matches=text.match(/¥[\d,]+/g);return matches?.map(value=>Number(value.slice(1).replaceAll(',',''))) ?? null;}},()=>view.language);});assert.ok(currency);return currency;}};
}

test('calculator projection preserves every real origin (including southeastAsia), arrival and route without sharing mutable data',()=>{
  const raw=packet(),before=structuredClone(raw),next=readTripCalculator(raw)!;assert.deepEqual(next,before);
  assert.ok(next.countries.some(item=>item.id==='southeastAsia'));assert.equal(next.routes.length,14);
  next.countries[0]!.cities[0]!.label='Changed';next.routes[0]!.label='Changed';next.copy.tripRouteLabel='Changed';assert.deepEqual(raw,before);
});

test('malformed, duplicate, unsafe and oversized calculator packets are rejected atomically',()=>{
  const cases:unknown[]=[null,[],{}, {...packet(),language:'ja'},{...packet(),countries:[]},{...packet(),arrivals:[]},{...packet(),copy:{}}];
  for(const change of [{id:'__proto__'},{id:'https://bad'},{id:'x'.repeat(81)},{label:null},{cities:[]}]){const raw=packet();Object.assign(raw.countries[0]!,change);cases.push(raw);}
  for(const change of [{id:'custom'},{days:0},{days:61},{days:'7'},{label:'x'.repeat(1001)}]){const raw=packet();Object.assign(raw.routes[0]!,change);cases.push(raw);}
  const duplicate=packet();duplicate.countries.push(duplicate.countries[0]!);cases.push(duplicate);
  const routes=packet();routes.routes.push(routes.routes[0]!);cases.push(routes);
  for(const value of cases)assert.equal(readTripCalculator(value),null);
});

test('React owns four grouped form sections, all eleven original fields, yen spans and tips in the existing shared tree',t=>{
  const f=fixture(t);assert.equal(f.d.getElementById('tripBudgetForm'),f.form);assert.equal(f.form.querySelectorAll('fieldset').length,4);assert.equal(f.form.querySelectorAll('legend').length,4);
  for(const id of calculatorFields){assert.equal(f.root.querySelectorAll(`#${id}`).length,1);assert.ok(f.form.querySelector(`label[for="${id}"]`));}
  assert.deepEqual(f.values(),calculatorDefaults);assert.ok(f.root.querySelector('#tripTotalRange .yen-range'));assert.ok(f.root.querySelector('#tripBudgetTips #tripPerPersonRange'));
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(f.root.querySelectorAll('#tripBudgetStatus').length,1);assert.deepEqual(f.writes,[]);
});

for(const language of ['ru','en','jp'] as const)test(`form adapter matches the canonical TypeScript calculation and complete account snapshot (${language})`,t=>{
  const f=fixture(t);f.refresh(language);
  for(const country of ['russia','korea','southeastAsia'])for(const style of ['economy','standard','comfort'])for(const housing of ['free','business'])for(const transport of ['onecity','wide']){
    const origin=packet().countries.find(item=>item.id===country)!.cities.at(-1)!.id;
    f.set({tripOriginCountry:country,tripOriginCity:origin,tripArrivalCity:'osaka',tripStartDate:'2028-02-28',tripEndDate:'2028-03-02',tripTravelers:'2',tripTravelStyle:style,tripAccommodation:housing,tripTransportMode:transport,tripRouteSelect:'golden-10',tripReserveSelect:'0'});
    const expected=calculateTripBudget({days:4,start:'2028-02-28',end:'2028-03-02',travelers:2,routeId:'golden-10',country,origin,arrival:'osaka',city:'osaka',housing,style,transport,reserve:0,extra:0},{},rates,{JSGGuideCatalog:catalog});
    assert.deepEqual(f.binding.snapshot(),JSON.parse(JSON.stringify(expected)));
    const yen=f.d.getElementById('tripTotalRange')!.textContent!;assert.ok(yen.includes(expected.totalLow!.toLocaleString('en-US')));assert.ok(yen.includes(expected.total!.toLocaleString('en-US')));
  }
});

test('country changes rebuild only its city choices, keep the actual select and save the new matching city',t=>{
  const f=fixture(t),country=f.field('tripOriginCountry'),city=f.field('tripOriginCity');
  f.edit('tripOriginCountry','korea');assert.equal(f.field('tripOriginCountry'),country);assert.equal(f.field('tripOriginCity'),city);assert.equal(city.value,'seoul');
  f.edit('tripOriginCity','busan');f.refresh('jp');assert.equal(city.value,'busan');assert.ok(city instanceof f.w.HTMLSelectElement);assert.equal(city.options.length,3);
  const saved=JSON.parse(f.w.localStorage.getItem(calculatorDraftKey)!);assert.equal(saved.fields.tripOriginCountry,'korea');assert.equal(saved.fields.tripOriginCity,'busan');
});

test('translations preserve all fields, raw native editing, keyboard focus, currency choice and open manual details without saving',t=>{
  const f=fixture(t);f.currency();f.set({tripStartDate:'2027-04-01',tripEndDate:'2027-04-08',tripTravelers:'2',tripRouteSelect:'golden-10'});
  const input=f.field('tripTravelers'),date=f.field('tripStartDate'),choice=f.d.getElementById('tripCurrencySelect'),manual=f.d.getElementById('tripManualRateInput') as HTMLInputElement,details=f.d.getElementById('tripManualRate') as HTMLDetailsElement;
  input.value='';input.focus();manual.value='0.015';details.open=true;const before=f.writes.length;
  for(const language of ['jp','ru','en'] as const){f.refresh(language);assert.equal(f.field('tripTravelers'),input);assert.equal(input.value,'');assert.equal(f.d.activeElement,input);assert.equal(f.field('tripStartDate'),date);assert.equal(f.d.getElementById('tripCurrencySelect'),choice);assert.equal(manual.value,'0.015');assert.equal(details.open,true);}
  assert.equal(f.writes.length,before);assert.equal(f.binding.snapshot(),null);
});

test('input and bubbling React change routes serialize exactly once per event, never on initial render or refresh',t=>{
  const f=fixture(t);assert.equal(f.writes.length,0);f.refresh('jp');assert.equal(f.writes.length,0);
  f.edit('tripTravelers','2','input',true);assert.equal(f.writes.length,1);f.edit('tripTravelers','3','change',true);assert.equal(f.writes.length,2);
  assert.equal(f.binding.snapshot()!.travelers,3);assert.equal(f.form.dataset.draftStatus,'saved');
  assert.deepEqual(f.writes.map(item=>item.key),[calculatorDraftKey,calculatorDraftKey]);
});

test('valid v1 drafts restore dependent cities, invalid numeric drafts remain invalid and snapshots are detached',t=>{
  const saved={...calculatorDefaults,tripOriginCountry:'korea',tripOriginCity:'busan',tripStartDate:'2027-04-01',tripEndDate:'2027-04-08',tripTravelers:'0',tripRouteSelect:'golden-10'};
  const f=fixture(t,w=>w.localStorage.setItem(calculatorDraftKey,JSON.stringify({version:1,fields:saved})));
  assert.deepEqual(f.values(),saved);assert.equal(f.form.dataset.draftStatus,'restored');assert.equal(f.binding.snapshot(),null);assert.equal(f.field('tripTravelers').getAttribute('aria-invalid'),'true');assert.equal(f.writes.length,0);
  f.edit('tripTravelers','2');const snap=f.binding.snapshot()!,before=f.binding.snapshot();snap.state.country='mutated';snap.lines[0]!.low=0;assert.deepEqual(f.binding.snapshot(),before);
});

test('malformed saved envelopes and unsafe fields are preserved, bounded and never executed or reported as a successful save',t=>{
  const raw=JSON.stringify({version:1,fields:{...calculatorDefaults,tripOriginCountry:'<img>',tripOriginCity:'<script>',tripStartDate:'2027-02-31',tripRouteSelect:'x'.repeat(81)}});
  const f=fixture(t,w=>w.localStorage.setItem(calculatorDraftKey,raw));assert.equal(f.form.dataset.draftStatus,'invalid');assert.equal(f.w.localStorage.getItem(calculatorDraftKey),raw);assert.equal(f.values().tripStartDate,'');assert.equal(f.values().tripRouteSelect,'custom');assert.equal(f.root.querySelector('script,img[onerror]'),null);assert.ok(f.binding.snapshot());assert.deepEqual(f.writes,[]);
});

for(const raw of ['{broken',JSON.stringify({version:99,fields:{}}),'x'.repeat(4097)])test(`unreadable draft remains untouched (${raw.slice(0,12)})`,t=>{
  const f=fixture(t,w=>w.localStorage.setItem(calculatorDraftKey,raw));assert.equal(f.form.dataset.draftStatus,'invalid');assert.equal(f.w.localStorage.getItem(calculatorDraftKey),raw);assert.ok(f.binding.snapshot());assert.deepEqual(f.writes,[]);
});

test('storage read/write failures retain usable calculations and report unavailable rather than saved',t=>{
  const f=fixture(t,w=>{w.Storage.prototype.getItem=function(){throw Error('blocked');};w.Storage.prototype.setItem=function(){throw Error('blocked');};});
  assert.equal(f.form.dataset.draftStatus,'unavailable');assert.ok(f.binding.snapshot());f.edit('tripTravelers','2');assert.equal(f.form.dataset.draftStatus,'unavailable');assert.equal(f.binding.snapshot()!.travelers,2);
});

test('invalid dates, partial dates, overlong trips and bad party counts show no false zero totals',t=>{
  const f=fixture(t);
  for(const people of ['','0','9','1.5','-1']){f.edit('tripTravelers',people);assert.equal(f.binding.snapshot(),null);assert.equal(f.d.getElementById('tripTotalRange')!.textContent,'—');assert.equal(f.field('tripTravelers').getAttribute('aria-invalid'),'true');}
  f.edit('tripTravelers','1');
  for(const dates of [['2027-04-05',''],['2027-04-05','2027-04-01'],['2027-01-01','2027-04-01'],['1900-01-01','1900-01-02']]){
    f.set({tripStartDate:dates[0]!,tripEndDate:dates[1]!});assert.equal(f.binding.snapshot(),null);assert.equal(f.field('tripStartDate').getAttribute('aria-invalid'),'true');assert.equal(f.d.getElementById('tripBudgetTips')!.children.length,0);assert.equal(f.d.getElementById('tripTotalRange')!.textContent,'—');
  }
  f.set({tripStartDate:'',tripEndDate:'',tripReserveSelect:'0'});assert.equal(f.binding.snapshot()!.lines.find(item=>item.key==='reserve')!.low,0);assert.notEqual(f.d.getElementById('tripTotalRange')!.textContent,'—');
});

test('route/date mismatches use all inclusive days, and one leap-day trip has zero hotel nights',t=>{
  const f=fixture(t);f.set({tripStartDate:'2028-02-29',tripEndDate:'2028-02-29',tripRouteSelect:'golden-10'});
  const model=f.binding.snapshot()!;assert.equal(model.days,1);assert.equal(model.nights,0);assert.equal(model.lines.find(item=>item.key==='stay')!.low,0);assert.match(f.d.getElementById('tripBudgetStatus')!.textContent!,/1 days.*10 days/);
});

test('reset affects only the trip draft and keeps date/number nodes, currency draft and badges synchronized',t=>{
  const f=fixture(t);f.currency();const start=f.field('tripStartDate'),people=f.field('tripTravelers'),manual=f.d.getElementById('tripManualRateInput') as HTMLInputElement;
  f.set({tripStartDate:'2027-04-01',tripEndDate:'2027-04-08',tripTravelers:'3'});manual.value='0.015';
  act(()=>f.d.getElementById('tripResetBtn')!.click());assert.deepEqual(f.values(),calculatorDefaults);assert.equal(f.field('tripStartDate'),start);assert.equal(f.field('tripTravelers'),people);assert.equal(manual.value,'0.015');assert.equal(f.d.getElementById('tripDateBadge')!.textContent,'No dates selected');
  assert.equal(f.w.localStorage.getItem(calculatorDraftKey),null);assert.equal(f.w.localStorage.getItem('customJapanPlaces'),'[keep places');assert.equal(f.w.localStorage.getItem('japanPlaceStatuses'),'{keep statuses');assert.equal(f.w.localStorage.getItem('unrelated'),'kept');assert.equal(f.form.dataset.draftStatus,'cleared');assert.equal(f.d.activeElement,f.field('tripOriginCountry'));
});

test('submit prevents navigation, focuses invalid input or the result, and explicit route/build buttons use only their original ports',t=>{
  const f=fixture(t);f.edit('tripTravelers','0');act(()=>assert.equal(f.form.dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true})),false));assert.equal(f.d.activeElement,f.field('tripTravelers'));
  f.edit('tripTravelers','2');act(()=>f.form.dispatchEvent(new f.w.Event('submit',{bubbles:true,cancelable:true})));assert.equal(f.d.activeElement,f.d.getElementById('tripResult'));
  f.edit('tripRouteSelect','food-night');act(()=>{f.d.getElementById('tripOpenSelectedRouteBtn')!.click();f.d.getElementById('tripBuildOwnBtn')!.click();});assert.deepEqual(f.actions,['route:food-night','build']);
});

test('hidden, inert, disabled, read-only, detached and forged controls cannot save or dispatch an action',t=>{
  const f=fixture(t),people=f.field('tripTravelers') as HTMLInputElement,button=f.d.getElementById('tripBuildOwnBtn') as HTMLButtonElement,before=f.writes.length;
  for(const attr of ['hidden','inert']){f.form.setAttribute(attr,'');f.edit('tripTravelers','2');act(()=>button.click());f.form.removeAttribute(attr);}
  people.disabled=true;f.edit('tripTravelers','3');people.disabled=false;people.readOnly=true;f.edit('tripTravelers','4');people.readOnly=false;
  button.disabled=true;act(()=>button.click());button.disabled=false;
  const forged=f.d.createElement('input');forged.id='tripTravelers';f.form.append(forged);act(()=>forged.dispatchEvent(new f.w.Event('change',{bubbles:true})));forged.remove();
  assert.equal(f.writes.length,before);assert.deepEqual(f.actions,[]);f.root.remove();assert.equal(f.binding.refresh(packet()),false);assert.equal(f.binding.save(),false);assert.equal(f.binding.snapshot(),null);
});

test('malformed refreshes retain the good UI, hostile labels stay text and a repeated mount keeps the same binding',t=>{
  const f=fixture(t),field=f.field('tripOriginCountry'),before=f.root.innerHTML;
  act(()=>assert.equal(f.binding.refresh({...packet(),routes:[{}]}),false));assert.equal(f.root.innerHTML,before);
  const hostile=packet();hostile.copy.tripOriginCountryLabel='<img src=x onerror=alert(1)>';act(()=>assert.equal(f.binding.refresh(hostile),true));assert.equal(f.root.querySelector('label[for="tripOriginCountry"] img'),null);
  act(()=>assert.equal(bindTripCalculator(f.root,packet(),f.ports,runtime),f.binding));assert.equal(f.field('tripOriginCountry'),field);
});

test('bfcache retains the live form, full navigation retires all callbacks and late mounts without saving',t=>{
  const f=fixture(t),field=f.field('tripTravelers'),button=f.d.getElementById('tripBuildOwnBtn')!,before=f.writes.length;
  act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));assert.equal(f.binding.active(),true);assert.equal(f.field('tripTravelers'),field);
  act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false})));assert.equal(f.binding.active(),false);assert.equal(f.binding.snapshot(),null);act(()=>button.click());assert.deepEqual(f.actions,[]);assert.equal(f.writes.length,before);
  assert.equal(bindTripCalculator(f.root,packet(),f.ports,runtime),null);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
});

test('an early native choice and focused field survive first mount without being silently saved',t=>{
  const f=fixture(t,w=>{const field=w.document.getElementById('tripTravelers') as HTMLInputElement;field.value='3';field.focus();});
  assert.equal(f.field('tripTravelers').value,'3');assert.equal(f.d.activeElement,f.field('tripTravelers'));assert.equal(f.binding.snapshot()!.travelers,3);assert.deepEqual(f.writes,[]);
});

test('missing scaffolds or model callbacks never erase native content or start a second renderer',t=>{
  const f=fixture(t),root=f.d.createElement('section');root.innerHTML='<form id="tripBudgetForm">Keep this content</form>';f.d.body.append(root);
  const before=root.outerHTML;assert.equal(bindTripCalculator(root,packet(),f.ports,runtime),null);assert.equal(root.outerHTML,before);
  assert.equal(bindTripCalculator(root,packet(),{...f.ports,model:null} as unknown as typeof f.ports,runtime),null);assert.equal(root.outerHTML,before);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.deepEqual(f.writes,[]);
});

test('the typed route setter owns the controlled choice, calculates the canonical model and writes one compatible draft',t=>{
  const f=fixture(t),select=f.field('tripRouteSelect'),before=f.writes.length;act(()=>assert.equal(f.binding.selectRoute('golden-10'),true));assert.equal(f.field('tripRouteSelect'),select);assert.equal(select.value,'golden-10');assert.equal(f.binding.snapshot()!.state.routeId,'golden-10');assert.equal(f.binding.snapshot()!.days,10);assert.equal(f.writes.length,before+1);assert.equal(JSON.parse(f.writes.at(-1)!.value).fields.tripRouteSelect,'golden-10');assert.deepEqual(f.actions,[]);
});

test('programmatic route selection preserves all other raw fields and the independent currency draft',t=>{
  const f=fixture(t);f.currency();f.set({tripOriginCountry:'korea',tripOriginCity:'busan',tripStartDate:'2028-02-28',tripEndDate:'2028-03-02',tripTravelers:'2'});const prior=f.values(),input=f.field('tripTravelers'),date=f.field('tripStartDate'),manual=f.d.getElementById('tripManualRateInput') as HTMLInputElement;manual.value='0.015';
  act(()=>assert.equal(f.binding.selectRoute('golden-10'),true));assert.deepEqual(f.values(),{...prior,tripRouteSelect:'golden-10'});assert.equal(f.field('tripTravelers'),input);assert.equal(f.field('tripStartDate'),date);assert.equal(manual.value,'0.015');assert.equal(f.binding.snapshot()!.days,4);
});

test('opening a route budget reveals only its real details and focuses the retained route field',t=>{
  const f=fixture(t),details=f.d.getElementById('tripBudgetDetails') as HTMLDetailsElement,select=f.field('tripRouteSelect');details.open=false;act(()=>assert.equal(f.binding.selectRoute('golden-10',true),true));assert.equal(details.open,true);assert.equal(f.d.activeElement,select);assert.equal(f.field('tripRouteSelect'),select);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});

test('unknown, malformed and reserved route setters are atomic and do not overwrite the previous draft',t=>{
  const f=fixture(t);act(()=>assert.equal(f.binding.selectRoute('golden-10'),true));const before=f.root.innerHTML,draft=f.w.localStorage.getItem(calculatorDraftKey),writes=f.writes.length;for(const id of [null,{},'custom','missing','<img>'])act(()=>assert.equal(f.binding.selectRoute(id,true),false));assert.equal(f.root.innerHTML,before);assert.equal(f.w.localStorage.getItem(calculatorDraftKey),draft);assert.equal(f.writes.length,writes);
});

test('selected route and draft remain stable through all locale refreshes without dispatching route actions',t=>{
  const f=fixture(t);act(()=>assert.equal(f.binding.selectRoute('golden-10'),true));const select=f.field('tripRouteSelect'),draft=f.w.localStorage.getItem(calculatorDraftKey),writes=f.writes.length;for(const language of ['jp','ru','en'] as const){f.refresh(language);assert.equal(f.field('tripRouteSelect'),select);assert.equal(select.value,'golden-10');assert.equal(f.binding.snapshot()!.state.routeId,'golden-10');}assert.equal(f.writes.length,writes);assert.equal(f.w.localStorage.getItem(calculatorDraftKey),draft);assert.deepEqual(f.actions,[]);
});

test('a route can change while native input is incomplete without erasing that edit or inventing a valid total',t=>{
  const f=fixture(t),people=f.field('tripTravelers');people.value='';act(()=>assert.equal(f.binding.selectRoute('golden-10'),true));assert.equal(people.value,'');assert.equal(f.binding.snapshot(),null);assert.equal(f.field('tripRouteSelect').value,'golden-10');assert.equal(JSON.parse(f.writes.at(-1)!.value).fields.tripTravelers,'');
});

test('storage failure does not undo an accepted controlled route choice or clear unrelated records',t=>{
  const f=fixture(t,w=>{w.Storage.prototype.setItem=function(){throw Error('Blocked storage');};});act(()=>assert.equal(f.binding.selectRoute('golden-10'),true));assert.equal(f.field('tripRouteSelect').value,'golden-10');assert.equal(f.binding.snapshot()!.state.routeId,'golden-10');assert.equal(f.form.dataset.draftStatus,'unavailable');assert.equal(f.w.localStorage.getItem('customJapanPlaces'),'[keep places');
});

test('detached controls and retired route setters cannot write drafts or revive a calculator after full navigation',t=>{
  const f=fixture(t),select=f.field('tripRouteSelect'),before=f.writes.length;select.remove();act(()=>assert.equal(f.binding.selectRoute('golden-10',true),false));assert.equal(f.writes.length,before);f.form.append(select);act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false})));assert.equal(f.binding.selectRoute('golden-10',true),false);assert.equal(f.writes.length,before);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
});
