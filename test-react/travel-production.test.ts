import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { runInContext } from 'node:vm';
import type { MapEngineApi,MapEngineBinding } from '../frontend/travel/map-engine';
import type { TravelMapController,createTravelMapController } from '../frontend/travel/map-controller';
import type {TravelPageController} from '../frontend/travel/page-contract';

test('the real production ESM graph boots once with existing drafts, map, translations and native calculator', async t => {
  const html=await readFile(new URL('../dist/pages/travel.html',import.meta.url),'utf8');
  const dom=new JSDOM(html,{url:'https://example.test/travel.html?route=golden-10#readyRoutes',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,d=w.document,errors:unknown[]=[],requests:string[]=[],changes:{key:string;descriptor:PropertyDescriptor|undefined}[]=[];
  const originalTimeout=globalThis.setTimeout,originalClear=globalThis.clearTimeout,timers=new Set<ReturnType<typeof setTimeout>>();
  let map:{remove:()=>void}|null=null,mapRemovals=0,mapAPI:unknown,engineApi:MapEngineApi|null=null,engineBinding:MapEngineBinding|null=null,mapController:TravelMapController|null=null;
  Object.defineProperty(w,'JSGTravelMap',{configurable:true,get:()=>mapAPI,set:(value:{attach:(map:unknown,api:MapEngineApi)=>MapEngineBinding;createController:typeof createTravelMapController})=>{
    mapAPI={...value,createController(...args:Parameters<typeof createTravelMapController>){return mapController=value.createController(...args);},attach(instance:{remove:()=>void},api:MapEngineApi){map=instance;const remove=instance.remove.bind(instance);instance.remove=()=>{mapRemovals++;return remove();};engineApi=api;return engineBinding=value.attach(instance,api);}};
  }});
  w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){},dispatchEvent(){return true;},media:'',onchange:null,addListener(){},removeListener(){}});
  w.HTMLElement.prototype.scrollIntoView=function(){};
  w.addEventListener('error',event=>errors.push(event.error));
  const geography=JSON.parse(await readFile(new URL('../server/owner-map/assets/geography.json',import.meta.url),'utf8'));
  w.fetch=async(input,options)=>{const path=String(input);requests.push(path);assert.ok(!options?.method || options.method==='GET','This production boot/guest test must never write account data');
    if(path==='/map-assets/geography.json')return {ok:true,json:async()=>geography} as Response;
    if(path==='/api/auth/me')return {ok:false,status:401,json:async()=>({error:{code:'AUTH_REQUIRED'}})} as Response;
    if(path==='/api/exchange-rates')return {ok:false,status:503,json:async()=>({error:{code:'TEST_OFFLINE'}})} as Response;
    throw Error('Unexpected request: '+path);
  };
  w.localStorage.setItem('siteLanguage','en');w.localStorage.setItem('customJapanPlaces',JSON.stringify([{id:'esm-kept',name:'Keep ESM place',lat:35,lng:139,status:'want',note:'Unchanged'}]));
  const saved=w.localStorage.getItem('customJapanPlaces');
  t.after(async()=>{
    const view=(w as unknown as {JSGTravelView?:{unmountCustomPlaces:(root:HTMLElement|null)=>void;unmountTravelCities:(root:HTMLElement|null)=>void;unmountReadyRoutes:(root:HTMLElement|null)=>void;unmountBudgetCurrency:(root:HTMLElement|null)=>void}}).JSGTravelView;
    w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));view?.unmountCustomPlaces(d.getElementById('customPlacesList'));view?.unmountTravelCities(d.getElementById('buildTripSection'));view?.unmountReadyRoutes(d.getElementById('readyRoutes'));view?.unmountBudgetCurrency(d.getElementById('tripBudgetCalculator'));if(!mapRemovals)map?.remove();w.close();
    // ESM runs in the Node realm. Drain jsdom mutation microtasks and cancel only this fixture's timers before restoring globals.
    await new Promise(setImmediate); for(const timer of timers)originalClear(timer);timers.clear();
    for(const {key,descriptor} of changes.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}
    for(const error of errors) t.diagnostic(error instanceof Error ? error.stack ?? error.message : String(error));
    assert.deepEqual(errors,[]);
  });
  // Execute only the unchanged classic prerequisites. The entry itself is a real ESM import, not VM-evaluated legacy code.
  for(const script of d.querySelectorAll<HTMLScriptElement>('script[src]')){
    if(script.type==='module')break;
    const path=new URL(script.src).pathname;
    const file=path.startsWith('/map-assets/')?'server/owner-map/assets/'+path.slice('/map-assets/'.length):path.startsWith('/react-assets/')?'dist/client/'+path.slice('/react-assets/'.length):path.slice(1);
    runInContext(await readFile(new URL('../'+file,import.meta.url),'utf8'),dom.getInternalVMContext());
  }
  const scope=w as unknown as Record<string,unknown>;
  const originalMarkerIcon=(scope.L as {Marker:typeof import('leaflet').Marker}).Marker.prototype.options.icon;
  (scope.L as {Browser:{svg:boolean}}).Browser.svg=true;
  const keys=['window','document','location','navigator','localStorage','Element','HTMLElement','HTMLInputElement','HTMLSelectElement','HTMLTextAreaElement','HTMLButtonElement','HTMLFormElement','HTMLDialogElement','Event','CustomEvent','MouseEvent','MutationObserver','Node','NodeFilter','DOMParser','fetch','L',...Object.keys(scope).filter(key=>key.startsWith('JSG'))];
  for(const key of new Set(keys)){changes.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:key==='window'?w:scope[key]});}
  for(const [key,value] of Object.entries({
    setTimeout(handler:(...args:unknown[])=>void,delay?:number,...args:unknown[]){const timer=originalTimeout(()=>{timers.delete(timer);handler(...args);},delay);timers.add(timer);return timer;},
    clearTimeout(timer:ReturnType<typeof setTimeout>){timers.delete(timer);originalClear(timer);},
  })){changes.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});}
  const manifest=JSON.parse(await readFile(new URL('../dist/client/.vite/manifest.json',import.meta.url),'utf8'));
  const url=new URL('../dist/client/'+manifest['frontend/travel-main.ts'].file,import.meta.url).href;
  const oldMode=d.querySelector('[data-travel-target="readyRoutes"]');
  await import(url);await new Promise(resolve=>setTimeout(resolve,30));
  const tree=d.querySelector('[data-travel-react-root]');assert.ok(tree);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);
  assert.equal((tree as HTMLElement).hidden,false);assert.ok(tree.contains(d.querySelector('main[data-travel-shell]')));
  const pageApi=scope.JSGTravelPage as {mount:(doc:Document)=>TravelPageController|null},page=pageApi.mount(d);assert.ok(page);assert.equal(pageApi.mount(d),page);assert.equal(page.inspect.mapController,mapController);assert.equal(Object.hasOwn(scope,'selectedCityId'),false);
  const catalogueApi=scope.JSGTravelCatalogue as {read:(doc:Document,routeIds:string[])=>import('../frontend/travel/catalogue').TravelCatalogue};
  const guide=scope.JSGGuideCatalog as {routes:{id:string}[]},routeIds=Array.from(guide.routes,route=>route.id);
  const catalogue=catalogueApi.read(d,routeIds);assert.equal(catalogue.cities.length,10);assert.equal(catalogue.cityPlaces.tokyo!.length,11);
  assert.equal(catalogueApi.read(d,routeIds),catalogue);assert.equal(d.querySelectorAll('#travelCatalogueData').length,1);
  const chrome=d.querySelector<HTMLElement>('[data-travel-chrome-owned]');assert.ok(chrome);assert.equal(d.querySelectorAll('.header').length,1);assert.equal(d.querySelectorAll('.footer').length,1);
  const menu=chrome.querySelector<HTMLButtonElement>('.site-menu-toggle')!;menu.click();assert.equal(menu.getAttribute('aria-expanded'),'true');
  menu.dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true,key:'Escape'}));assert.equal(menu.getAttribute('aria-expanded'),'false');assert.equal(d.activeElement,menu);
  const jp=chrome.querySelector<HTMLButtonElement>('[data-lang="jp"]')!,en=chrome.querySelector<HTMLButtonElement>('[data-lang="en"]')!;
  jp.click();assert.equal(d.documentElement.lang,'ja');assert.equal(jp.getAttribute('aria-pressed'),'true');en.click();assert.equal(d.documentElement.lang,'en');
  const theme=chrome.querySelector<HTMLButtonElement>('.theme-toggle')!;theme.click();await new Promise(setImmediate);assert.equal(d.documentElement.dataset.theme,'dark');assert.equal(theme.getAttribute('aria-pressed'),'true');theme.click();await new Promise(setImmediate);assert.equal(d.documentElement.dataset.theme,'light');
  assert.equal(d.querySelectorAll('.footer nav a').length,2);assert.equal(w.localStorage.getItem('customJapanPlaces'),saved);
  const routeMode=d.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;assert.notEqual(routeMode,oldMode);assert.equal(routeMode.getAttribute('aria-expanded'),'true');assert.ok(routeMode.classList.contains('is-active'));
  assert.equal(d.querySelectorAll('[data-route-card]').length,14);assert.equal(d.querySelector('[data-tm-route="golden-10"]')?.getAttribute('aria-pressed'),'true');
  assert.ok(d.querySelector('#japanMap .leaflet-overlay-pane svg path'));assert.match(d.getElementById('customPlacesList')!.textContent!,/Keep ESM place/);
  const attached=engineApi as MapEngineApi|null,engine=engineBinding as MapEngineBinding|null;assert.ok(attached);assert.ok(engine);assert.ok(engine.active());const label=attached.markers.tokyo!.getTooltip()!.getContent() as HTMLElement;assert.equal(label.textContent,'Tokyo');
  const controller=mapController as TravelMapController|null;assert.ok(controller?.active());assert.equal(controller!.map,map);assert.equal(controller!.cityMarkers,attached.markers);assert.equal((scope.L as {Marker:typeof import('leaflet').Marker}).Marker.prototype.options.icon,originalMarkerIcon);assert.equal((d.getElementById('tripRouteSelect') as HTMLSelectElement).value,'golden-10');
  const bootBadge=d.querySelector('.route-map-number-marker > span');assert.ok(bootBadge);assert.equal(bootBadge.textContent,'1');assert.equal(bootBadge.childElementCount,0);
  const picker=d.getElementById('citySelect') as HTMLSelectElement;assert.equal(picker.options.length,11);
  const mode=scope.activateTravelMode as (mode:string,options:unknown)=>void;mode('build',{scroll:false});
  assert.equal(bootBadge.textContent,'');assert.equal(attached.routeLayer!.getLayers().length,0);
  assert.equal(routeMode.getAttribute('aria-expanded'),'false');assert.equal(d.querySelector('[data-travel-target="buildTripSection"]')!.getAttribute('aria-expanded'),'true');
  picker.value='nara';picker.dispatchEvent(new w.Event('change',{bubbles:true}));assert.match(d.getElementById('cityPlacesTitle')!.textContent!,/Nara/);
  const app=scope.appI18n as {changeLanguage:(language:string)=>void};for(const language of ['jp','ru','en']){app.changeLanguage(language);assert.equal(d.getElementById('citySelect'),picker);assert.equal(picker.value,'nara');}
  mode('routes',{scroll:false});
  assert.equal(d.querySelector('[data-travel-target="readyRoutes"]'),routeMode);assert.equal(routeMode.getAttribute('aria-expanded'),'true');
  d.querySelector<HTMLButtonElement>('[data-tm-route="golden-10"]')!.click();
  const routeBadge=d.querySelector('.route-map-number-marker > span');assert.ok(routeBadge);assert.equal(routeBadge.textContent,'1');assert.equal(routeBadge.childElementCount,0);
  const stop=d.querySelector<HTMLButtonElement>('[data-tm-city="kyoto"]')!,inspection=d.querySelector<HTMLDetailsElement>('[data-tm-stop="kyoto"] details')!;
  inspection.open=true;stop.focus();app.changeLanguage('jp');assert.equal(d.querySelector('[data-tm-city="kyoto"]'),stop);assert.equal(inspection.open,true);assert.equal(d.activeElement,stop);
  assert.equal(attached.markers.tokyo!.getTooltip()!.getContent(),label);assert.equal(label.textContent,'東京');assert.equal(label.querySelector('span'),null);
  assert.equal(d.querySelector('.route-map-number-marker > span'),routeBadge);assert.equal(routeBadge.textContent,'1');
  stop.click();assert.ok(d.querySelector('[data-tm-stop="kyoto"]')!.classList.contains('is-focused'));
  d.querySelector<HTMLButtonElement>('[data-tm-filter="nature"]')!.click();assert.equal(d.querySelector('[data-tm-filter="nature"]')!.getAttribute('aria-pressed'),'true');
  assert.ok(d.querySelector('[data-tm-city="kyoto"]'));d.querySelector<HTMLButtonElement>('[data-tm-action="budget"]')!.click();assert.equal((d.getElementById('tripBudgetDetails') as HTMLDetailsElement).open,true);
  d.querySelector<HTMLElement>('.route-map-number-marker')!.click();
  const popup=d.querySelector<HTMLElement>('.leaflet-popup-content .route-map-popup');assert.ok(popup);assert.match(popup.querySelector('h3')!.textContent!,/^1\. Tokyo$/);
  popup.querySelector<HTMLButtonElement>('button')!.click();assert.equal(picker.value,'tokyo');assert.ok(d.querySelector('#cityPlacesGrid .city-place-card'));
  const add=d.getElementById('addMarkerBtn') as HTMLButtonElement,cancel=d.getElementById('cancelAddMarkerBtn')!;
  add.click();assert.equal(add.disabled,true);assert.equal(cancel.classList.contains('show'),true);
  app.changeLanguage('en');assert.equal(d.getElementById('addMarkerBtn'),add);assert.equal(add.disabled,true);
  cancel.click();assert.equal(add.disabled,false);assert.equal(cancel.classList.contains('show'),false);
  const calculator=scope.JSGTravelCalculator as {snapshot:()=>{travelers:number}|null};assert.ok(calculator.snapshot());
  const form=d.getElementById('tripBudgetForm'),people=d.getElementById('tripTravelers') as HTMLInputElement,manual=d.getElementById('tripManualRateInput') as HTMLInputElement;
  people.value='2';people.dispatchEvent(new w.Event('input',{bubbles:true}));manual.value='0.015';manual.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(calculator.snapshot()!.travelers,2);const draft=w.localStorage.getItem('jsg-travel-budget-draft-v1');assert.ok(draft);
  app.changeLanguage('jp');assert.equal(d.getElementById('tripBudgetForm'),form);assert.equal(d.getElementById('tripTravelers'),people);assert.equal(people.value,'2');assert.equal(manual.value,'0.015');assert.equal(w.localStorage.getItem('jsg-travel-budget-draft-v1'),draft);
  const save=d.getElementById('tripSaveAccountBtn') as HTMLButtonElement;assert.ok(save);assert.match(save.textContent!,/マイページ/);save.click();await new Promise(setImmediate);
  assert.equal(d.querySelector('.trip-save-dialog'),null);assert.equal(d.querySelector('.tb-account-save a')!.getAttribute('href'),'account.html?continue=trip');
  app.changeLanguage('en');assert.equal(d.getElementById('tripSaveAccountBtn'),save);assert.equal(d.activeElement,save);assert.match(d.querySelector('.tb-account-save [role="status"]')!.textContent!,/Sign in/);
  const hero=d.querySelector<HTMLAnchorElement>('.tl-hero a[href="#tripBudgetCalculator"]')!,poster=d.querySelector<HTMLImageElement>('[data-travel-video-poster]')!;
  hero.focus();app.changeLanguage('jp');assert.equal(d.activeElement,hero);assert.equal(d.querySelector('[data-travel-video-poster]'),poster);assert.match(d.getElementById('travelLandingTitle')!.textContent!,/日本旅/);assert.equal(people.value,'2');
  d.querySelector<HTMLAnchorElement>('[data-travel-build-link]')!.click();assert.equal(d.getElementById('buildTripSection')!.classList.contains('hidden-content'),false);
  d.querySelector<HTMLAnchorElement>('.tl-shortcuts a[href="#readyRoutes"]')!.click();assert.equal(d.getElementById('readyRoutes')!.classList.contains('hidden-content'),false);
  const before=calculator.snapshot(),api=scope.JSGTravelView;await import(url);assert.equal(scope.JSGTravelView,api);assert.deepEqual(calculator.snapshot(),before);
  assert.equal(scope.JSGTravelPage,pageApi);assert.equal(pageApi.mount(d),page);assert.equal(page.calculator,calculator);
  assert.equal(catalogueApi.read(d,routeIds),catalogue);assert.equal(catalogue.routeCityNames.tokyo![2],'東京');
  assert.equal(d.querySelector('[data-travel-react-root]'),tree);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);
  assert.equal(w.localStorage.getItem('customJapanPlaces'),saved);assert.equal(requests.filter(path=>path==='/map-assets/geography.json').length,1);assert.deepEqual(errors,[]);
  const converterApi=scope.JSGVisitorTools as {requestRates:()=>Promise<void>|void;getRateState:()=>{loading:boolean}};assert.ok(converterApi);assert.equal(Object.isFrozen(converterApi),true);
  const currencyHost=d.querySelector('[data-visitor-react-host]');assert.ok(currencyHost);const converter=d.querySelector<HTMLDialogElement>('#currencyConverter')!;assert.ok(converter);assert.equal(converter.open,false);
  const show=w.HTMLDialogElement.prototype.showModal,close=w.HTMLDialogElement.prototype.close;
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  const price=d.querySelector<HTMLButtonElement>('[data-route-card] .visitor-price')!;assert.ok(price);price.click();assert.equal(converter.open,true);await new Promise(setImmediate);
  const yen=converter.querySelector<HTMLInputElement>('[name=yen]')!;yen.value='345';yen.dispatchEvent(new w.Event('input',{bubbles:true}));app.changeLanguage('en');assert.equal(converter.querySelector('[name=yen]'),yen);assert.equal(yen.value,'345');assert.equal(d.activeElement,yen);
  assert.equal(d.querySelector('[data-travel-react-root]'),tree);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(d.querySelectorAll('[data-visitor-react-host]').length,1);
  converter.querySelector<HTMLButtonElement>('.visitor-close')!.click();assert.equal(converter.open,false);assert.equal(d.activeElement,price);app.changeLanguage('jp');
  w.HTMLDialogElement.prototype.showModal=show;w.HTMLDialogElement.prototype.close=close;
  w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(engine.active(),true);assert.equal(controller!.active(),true);assert.equal(label.textContent,'東京');assert.equal(mapRemovals,0);
  w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(engine.active(),false);assert.equal(controller!.active(),false);assert.equal(Object.keys(controller!.customMarkers).length,0);assert.equal(label.textContent,'');assert.equal(routeBadge.textContent,'');assert.equal(attached.routeLayer!.getLayers().length,0);assert.equal(w.localStorage.getItem('customJapanPlaces'),saved);
  assert.equal(mapRemovals,1);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,0);
  assert.equal(page.active(),false);assert.equal(pageApi.mount(d),null);assert.equal(calculator.snapshot(),null);assert.equal(page.commands.activateRouteOnMap('golden-10'),false);
  assert.equal(d.querySelector('#currencyConverter'),null);assert.equal(d.querySelector('[data-visitor-react-host]'),null);const rateRequests=requests.filter(path=>path==='/api/exchange-rates').length;converterApi.requestRates();assert.equal(requests.filter(path=>path==='/api/exchange-rates').length,rateRequests);
});
