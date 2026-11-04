import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import type {TravelPageController,TravelPageWindow} from '../frontend/travel/page-contract';
import type {Language} from '../frontend/lib/i18n';
import {composeTravelPage} from '../scripts/travel-page';

const html=await readFile(new URL('../dist/pages/travel.html',import.meta.url),'utf8');
const nativeHTML=composeTravelPage(await readFile(new URL('../travel.html',import.meta.url),'utf8'),{entry:'assets/fixture.js',styles:[],preloads:[]});
const files=['server/owner-map/assets/leaflet.js','assets/js/script.js','assets/js/guide-catalog.js','assets/js/trip-rates.js',
  'dist/client/assets/planning-models.js','assets/js/trip-budget.js','assets/js/trip-plan.js','dist/client/assets/travel-view.js',
  'dist/client/assets/travel-panels.js','dist/client/assets/travel-map-engine.js','dist/client/assets/trip-calculator-view.js',
  'dist/client/assets/travel-account-view.js','dist/client/assets/travel-landing-view.js','dist/client/assets/travel-document-view.js',
  'dist/client/assets/travel-catalogue.js','dist/client/assets/travel-shell.js','dist/client/assets/travel-page-controller.js'];
const scripts=await Promise.all(files.map(file=>readFile(new URL('../'+file,import.meta.url),'utf8')));
const geography=JSON.parse(await readFile(new URL('../server/owner-map/assets/geography.json',import.meta.url),'utf8')) as unknown;
const tick=()=>new Promise<void>(resolve=>setTimeout(resolve,30));
interface Options {
  query?:string;leaflet?:boolean;defer?:boolean;pending?:boolean;native?:boolean;
  setup?:(window:TravelPageWindow)=>void;
}
async function fixture(t:TestContext,options:Options={}){
  const dom=new JSDOM(options.native?nativeHTML:html,{url:'https://example.test/travel.html'+(options.query??''),runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window as unknown as TravelPageWindow,d=w.document,errors:unknown[]=[],requests:string[]=[],writes:unknown[]=[];
  let page:TravelPageController|null=null,release:((response:Response)=>void)|null=null;
  t.after(()=>{page?.destroy();dom.window.close();assert.deepEqual(errors,[],errors.map(error=>error instanceof Error?error.stack:String(error)).join('\n'));});
  w.matchMedia=()=>({matches:true,media:'',onchange:null,addEventListener(){},removeEventListener(){},dispatchEvent(){return true;},addListener(){},removeListener(){}});
  w.HTMLElement.prototype.scrollIntoView=function(){};
  w.addEventListener('error',event=>errors.push(event.error));
  w.fetch=async input=>{const path=String(input);requests.push(path);assert.equal(path,'/map-assets/geography.json');
    if(options.pending)return new Promise<Response>(resolve=>{release=resolve;});
    return {ok:true,json:async()=>geography} as Response;
  };
  w.localStorage.setItem('siteLanguage','en');
  w.localStorage.setItem('customJapanPlaces','[{"id":"page-kept","name":"Keep page place","lat":35,"lng":139,"status":"want","note":"Keep","unknown":7}]');
  w.localStorage.setItem('japanPlaceStatuses','{"tokyo":"favorite","unknown":"retain"}');
  w.JapanStartAccount={saveItem:item=>{writes.push(item);},removeItem:(kind,id)=>{writes.push([kind,id]);}};
  options.setup?.(w);
  for(const [index,source]of scripts.entries()){
    if(index===0&&options.leaflet===false)continue;
    dom.window.eval(source);
    if(index===0)(w as unknown as {L:{Browser:{svg:boolean}}}).L.Browser.svg=true;
  }
  const api=(w as TravelPageWindow & {JSGTravelPage:{mount:(doc:Document)=>TravelPageController|null}}).JSGTravelPage;
  const listeners=new Set<unknown>(),add=w.addEventListener.bind(w),remove=w.removeEventListener.bind(w);
  Object.defineProperty(w,'addEventListener',{configurable:true,value:(type:string,handler:EventListenerOrEventListenerObject,options?:boolean|AddEventListenerOptions)=>{if(type==='languageChanged')listeners.add(handler);add(type,handler,options);}});
  Object.defineProperty(w,'removeEventListener',{configurable:true,value:(type:string,handler:EventListenerOrEventListenerObject,options?:boolean|EventListenerOptions)=>{if(type==='languageChanged')listeners.delete(handler);remove(type,handler,options);}});
  const mount=()=>{const next=api.mount(d);if(next)page=next;return next;};
  if(!options.defer)page=mount();
  await tick();
  return {w,d,api,page,mount,requests,writes,listeners,release:()=>{assert.ok(release);release({ok:true,json:async()=>geography} as Response);}};
}

test('typed page registration has no boot side effects; mounting is idempotent and borrows every canonical provider',async t=>{
  const f=await fixture(t,{defer:true}),serverRoot=f.d.querySelector('[data-travel-react-root]'),serverInput=f.d.getElementById('tripTravelers');assert.ok(serverRoot?.hasAttribute('data-travel-ssr'));assert.equal(Reflect.has(f.w,'JSGTravelComposition'),false);assert.deepEqual(f.requests,[]);assert.deepEqual(f.writes,[]);
  assert.equal(Object.isFrozen(f.api),true);const page=f.mount();assert.ok(page);assert.equal(f.api.mount(f.d),page);
  assert.equal(f.d.querySelector('[data-travel-react-root]'),serverRoot);assert.equal(f.d.getElementById('tripTravelers'),serverInput);
  assert.equal(page.inspect.readyRoutes,f.w.JSGGuideCatalog.routes);
  assert.equal(page.inspect.catalogue,f.w.JSGTravelCatalogue.read(f.d,page.inspect.readyRoutes.map(route=>route.id)));
  assert.equal(page.inspect.records.places,page.inspect.records.places);assert.equal(page.inspect.mapMarkers,page.inspect.mapController!.cityMarkers);
  assert.equal(f.w.JSGTravelCalculator,page.calculator);assert.equal(f.w.selectCity,page.commands.selectCity);
  assert.equal(Object.isFrozen(page),true);assert.equal(Object.isFrozen(page.inspect),true);assert.equal(Object.isFrozen(page.commands),true);
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.ok(f.d.querySelector('main[data-travel-shell]'));
  await tick();assert.equal(f.requests.length,1);assert.deepEqual(f.writes,[]);
});

test('mounting another document is rejected without changing either page or reading another storage',async t=>{
  const f=await fixture(t),foreign=new JSDOM(html),foreignRoot=foreign.window.document.querySelector('[data-travel-react-root]');t.after(()=>foreign.window.close());
  assert.equal(f.api.mount(foreign.window.document),null);assert.equal(foreign.window.document.querySelector('[data-travel-react-root]'),foreignRoot);
  assert.equal(f.api.mount(f.d),f.page);assert.deepEqual(f.writes,[]);
});

for(const language of ['ru','en','jp'] as const)test(`canonical city/filter/route state survives locale ${language}, repeated bootstrap and raw form edits`,async t=>{
  const f=await fixture(t,{query:'?route=golden-10#buildTripSection'}),page=f.page!;
  assert.equal(page.inspect.activeRouteId,'golden-10');assert.equal(page.inspect.currentTravelMode,'routes');
  const people=f.d.getElementById('tripTravelers') as HTMLInputElement;people.value='3';people.dispatchEvent(new f.w.Event('input',{bubbles:true}));
  const draft=f.w.localStorage.getItem('jsg-travel-budget-draft-v1');assert.ok(draft);
  page.commands.activateTravelMode('build',{scroll:false});assert.equal(page.commands.selectCity('kyoto'),true);
  const picker=f.d.getElementById('citySelect');f.d.querySelector<HTMLButtonElement>('[data-season="spring"]')!.click();
  const map=page.inspect.japanMap,main=f.d.querySelector('main'),root=f.d.querySelector('[data-travel-react-root]');
  f.w.appI18n.changeLanguage(language);assert.equal(f.api.mount(f.d),page);
  assert.equal(page.inspect.selectedCityId,'kyoto');assert.equal(page.inspect.currentSeason,'spring');assert.equal(page.inspect.currentTravelMode,'build');
  assert.equal(f.d.getElementById('citySelect'),picker);assert.equal(f.d.getElementById('tripTravelers'),people);assert.equal(people.value,'3');
  assert.equal(f.d.querySelector('main'),main);assert.equal(f.d.querySelector('[data-travel-react-root]'),root);assert.equal(page.inspect.japanMap,map);
  assert.equal(f.w.localStorage.getItem('jsg-travel-budget-draft-v1'),draft);assert.deepEqual(f.writes,[]);
});

test('full navigation retires the actual root, removes Leaflet exactly once, unregisters language listeners and rejects stale commands',async t=>{
  const f=await fixture(t,{query:'?route=golden-10'}),page=f.page!,map=page.inspect.japanMap!;
  let removed=0;const remove=map.remove.bind(map);map.remove=()=>{removed++;return remove();};
  const stored=[f.w.localStorage.getItem('customJapanPlaces'),f.w.localStorage.getItem('japanPlaceStatuses')];assert.ok(f.listeners.size>0);
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));
  assert.equal(page.active(),false);assert.equal(page.inspect.japanMap,null);assert.equal(removed,1);assert.equal(f.listeners.size,0);
  assert.equal(f.d.querySelector('[data-travel-react-root]'),null);assert.equal(f.api.mount(f.d),null);
  assert.equal(page.commands.selectCity('tokyo'),false);assert.equal(page.commands.activateRouteOnMap('golden-10'),false);
  assert.equal(page.commands.focusCityPlace('tokyo',0),false);assert.equal(page.commands.setPlaceStatus('tokyo','want'),false);assert.equal(page.commands.saveCustomPlace(35,139),false);
  assert.equal(f.w.setPlaceStatus?.('tokyo','want'),false);assert.equal(f.w.selectCity?.('tokyo'),false);assert.equal(f.w.activateRouteOnMap?.('golden-10'),false);assert.equal(f.w.JSGTravelCalculator?.snapshot(),null);
  for(const language of ['ru','jp','en'] satisfies Language[])f.w.appI18n.changeLanguage(language);
  page.commands.activateTravelMode('build');page.commands.clearActiveRouteMap();page.destroy();assert.equal(removed,1);
  assert.deepEqual([f.w.localStorage.getItem('customJapanPlaces'),f.w.localStorage.getItem('japanPlaceStatuses')],stored);assert.deepEqual(f.writes,[]);
});

test('bfcache preserves the controller, real map, focused field, current route and one geography request',async t=>{
  const f=await fixture(t,{query:'?route=golden-10'}),page=f.page!,map=page.inspect.japanMap,field=f.d.getElementById('tripTravelers') as HTMLInputElement;
  field.focus();field.value='4';field.dispatchEvent(new f.w.Event('input',{bubbles:true}));
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));
  assert.equal(page.active(),true);assert.equal(f.api.mount(f.d),page);assert.equal(page.inspect.japanMap,map);assert.equal(f.d.activeElement,field);
  assert.equal(page.inspect.activeRouteId,'golden-10');assert.equal(field.value,'4');assert.equal(f.requests.length,1);assert.deepEqual(f.writes,[]);
});

test('removing the JSX main retires pending geography and cannot resurrect UI or save records after completion',async t=>{
  const f=await fixture(t,{pending:true}),page=f.page!,main=f.d.querySelector('main')!;
  main.remove();await tick();assert.equal(page.active(),false);assert.equal(page.inspect.japanMap,null);assert.equal(f.listeners.size,0);
  f.release();await tick();assert.equal(f.d.querySelector('[data-travel-react-root]'),null);assert.equal(f.d.querySelector('main'),null);
  assert.equal(page.commands.setPlaceStatus('tokyo','visited'),false);assert.deepEqual(f.writes,[]);
});

test('full teardown restores original global descriptors but never overwrites a later integration replacement',async t=>{
  const prior=()=>false,external=()=>true;
  const f=await fixture(t,{setup:w=>{Object.defineProperty(w,'selectCity',{configurable:true,writable:false,enumerable:false,value:prior});}}),page=f.page!;
  assert.notEqual(f.w.selectCity,prior);f.w.activateRouteOnMap=external;page.destroy();
  assert.deepEqual(Object.getOwnPropertyDescriptor(f.w,'selectCity'),{configurable:true,writable:false,enumerable:false,value:prior});
  assert.equal(f.w.activateRouteOnMap,external);assert.equal(f.w.JSGTravelCalculator,page.calculator);assert.equal(f.w.JSGTravelCalculator?.snapshot(),null);
});

test('a locked global refuses bootstrap atomically, retaining source controls and raw stored data',async t=>{
  const prior=()=>false;
  const f=await fixture(t,{defer:true,setup:w=>{Object.defineProperty(w,'selectCity',{configurable:false,value:prior});}});
  const form=f.d.getElementById('tripBudgetForm'),stored=f.w.localStorage.getItem('customJapanPlaces'),serverRoot=f.d.querySelector('[data-travel-react-root]');
  assert.equal(f.mount(),null);assert.equal(f.w.selectCity,prior);assert.equal(Object.hasOwn(f.w,'setPlaceStatus'),false);
  assert.equal(f.d.getElementById('tripBudgetForm'),form);assert.equal(f.d.querySelector('[data-travel-react-root]'),serverRoot);assert.equal(f.requests.length,0);
  assert.equal(f.w.localStorage.getItem('customJapanPlaces'),stored);assert.deepEqual(f.writes,[]);
});

test('invalid public commands cannot change canonical mode, city, route or saved place records',async t=>{
  const f=await fixture(t,{query:'?route=golden-10'}),page=f.page!,state=[page.inspect.activeRouteId,page.inspect.selectedCityId,page.inspect.currentTravelMode];
  const raw=[f.w.localStorage.getItem('customJapanPlaces'),f.w.localStorage.getItem('japanPlaceStatuses')];
  for(const id of [null,{},'__proto__','constructor','<img src=x onerror=x()>']){
    assert.equal(page.commands.selectCity(id),false);assert.equal(page.commands.activateRouteOnMap(id),false);assert.equal(page.commands.setPlaceStatus(id,'favorite'),false);
    page.commands.activateTravelMode(id);page.commands.deleteCustomPlace(id);page.commands.setCustomPlaceStatus(id,'want');
  }
  assert.deepEqual([page.inspect.activeRouteId,page.inspect.selectedCityId,page.inspect.currentTravelMode],state);
  assert.deepEqual([f.w.localStorage.getItem('customJapanPlaces'),f.w.localStorage.getItem('japanPlaceStatuses')],raw);assert.equal(f.d.querySelector('[onerror]'),null);assert.deepEqual(f.writes,[]);
});

test('without Leaflet the same typed bootstrap keeps React routes, cities, budget and lifecycle with no fake map',async t=>{
  const f=await fixture(t,{leaflet:false,query:'?route=golden-10'}),page=f.page!;
  assert.equal(page.inspect.japanMap,null);assert.equal(page.inspect.activeRouteId,'golden-10');assert.equal(page.inspect.mapController?.active(),true);
  assert.equal(f.d.querySelectorAll('[data-route-card]').length,14);assert.ok(page.calculator.snapshot());assert.deepEqual(f.requests,[]);
  page.commands.activateTravelMode('build',{scroll:false});assert.equal(page.commands.selectCity('kyoto'),true);assert.equal(page.inspect.selectedCityId,'kyoto');
  page.destroy();assert.equal(page.active(),false);assert.equal(f.listeners.size,0);assert.deepEqual(f.writes,[]);
});

test('unrepresentable preboot manual-rate input keeps the safe fallback and still has a typed controller and complete teardown',async t=>{
  const f=await fixture(t,{defer:true,native:true});const input=f.d.getElementById('tripManualRateInput') as HTMLInputElement;
  Object.defineProperty(input,'validity',{configurable:true,value:{badInput:true}});
  const page=f.mount()!;assert.ok(page);assert.equal(f.d.querySelector('[data-travel-shell]'),null);assert.equal(f.d.getElementById('tripManualRateInput'),input);
  assert.ok(page.inspect.japanMap);assert.equal(f.d.querySelectorAll('[data-route-card]').length,14);
  let removed=0;const map=page.inspect.japanMap!,remove=map.remove.bind(map);map.remove=()=>{removed++;return remove();};page.destroy();page.destroy();
  assert.equal(removed,1);assert.equal(f.listeners.size,0);assert.deepEqual(f.writes,[]);
});

test('corrupt place JSON is never repaired or deleted merely by bootstrap, translations or repeated mount',async t=>{
  const damaged='[{not valid JSON';const f=await fixture(t,{setup:w=>{w.localStorage.setItem('customJapanPlaces',damaged);}}),page=f.page!;
  assert.equal(page.inspect.records.places.length,0);
  for(const language of ['ru','en','jp'] as const){f.w.appI18n.changeLanguage(language);assert.equal(f.api.mount(f.d),page);}
  assert.equal(f.w.localStorage.getItem('customJapanPlaces'),damaged);assert.deepEqual(f.writes,[]);
});
