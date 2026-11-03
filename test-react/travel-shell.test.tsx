import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext,runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {act} from 'react';
import type {TestContext} from 'node:test';
import type {Language} from '../frontend/lib/i18n';
import type {TravelShellPorts} from '../frontend/travel/shell';
import {bindTravelShell} from '../frontend/travel/shell';
import {bindTripCalculator} from '../frontend/travel/calculator';
import {calculatorCopyKeys,calculatorFields,calculatorDraftKey} from '../frontend/travel/calculator-copy';
import {calculateTripBudget,tripDay,tripDateRange} from '../frontend/route/trip-budget-model';
import type {TripRates,TripRoute} from '../frontend/route/trip-budget-model';
import {createTravelModes} from '../frontend/travel/modes';
import {createTravelMapController} from '../frontend/travel/map-controller';
import type {MapControllerWindow} from '../frontend/travel/map-controller';
import {travelCatalogueData} from '../frontend/travel/catalogue-data';
const source=readFileSync('travel.html','utf8');
const bootstrap=new JSDOM('<!doctype html><body></body>');
Object.defineProperty(globalThis,'window',{configurable:true,value:bootstrap.window});Object.defineProperty(globalThis,'document',{configurable:true,value:bootstrap.window.document});
const runtime=await import('../frontend/travel-view');bootstrap.window.close();
const modelScope:{window?:unknown;JSGTripRates?:TripRates;JSGGuideCatalog?:{routes:TripRoute[]}}={};modelScope.window=modelScope;
for(const file of ['assets/js/trip-rates.js','assets/js/guide-catalog.js'])runInNewContext(readFileSync(file,'utf8'),modelScope);
const calculatorPacket=()=>({language:'ru',copy:Object.fromEntries(calculatorCopyKeys.map(key=>[key,key])),
  countries:[{id:'russia',label:'Россия',cities:[{id:'moscow',label:'Москва'}]}],arrivals:[{id:'tokyo',label:'Токио'}],routes:[{id:'golden-10',label:'Golden',days:10}]});
function calculator(d:Document){
  const root=d.getElementById('tripBudgetCalculator')!;let binding:ReturnType<typeof bindTripCalculator>=null;
  act(()=>{binding=bindTripCalculator(root,calculatorPacket(),{model:{calculate:input=>calculateTripBudget(input,{},modelScope.JSGTripRates!,{JSGGuideCatalog:modelScope.JSGGuideCatalog!}),day:tripDay,dateRange:tripDateRange},build(){},route(){}},runtime);});
  assert.ok(binding);return binding as NonNullable<ReturnType<typeof bindTripCalculator>>;
}
function fixture(t:TestContext){
  const dom=new JSDOM(source,{url:'https://example.test/travel.html?route=golden-10#readyRoutes',pretendToBeVisual:true,runScripts:'outside-only'}),w=dom.window,d=w.document;
  const globals:{key:string;descriptor:PropertyDescriptor|undefined}[]=[],errors:unknown[]=[];
  for(const[key,value]of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true})){
    globals.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  w.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){},dispatchEvent(){return true;},media:'',onchange:null,addListener(){},removeListener(){}});
  w.HTMLElement.prototype.scrollIntoView=function(){};w.addEventListener('error',event=>errors.push(event.error));
  let language:Language='ru',mode:''|'build'|'routes'='',activeRoute=false;
  const ports:TravelShellPorts={language:()=>language,translate:key=>`${language}:${key}`,state:()=>({mode,activeRoute})};
  t.after(()=>{act(()=>{w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));});w.close();assert.deepEqual(errors,[]);for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  const mount=()=>{let result:ReturnType<typeof bindTravelShell>=null;act(()=>{result=bindTravelShell(d,ports,runtime);});assert.ok(result);return result as NonNullable<ReturnType<typeof bindTravelShell>>;};
  const update=(nextMode:typeof mode,nextRoute=activeRoute,nextLanguage=language)=>{mode=nextMode;activeRoute=nextRoute;language=nextLanguage;};
  const map=(element=d.getElementById('japanMap')!)=>{
    runInContext(readFileSync('server/owner-map/assets/leaflet.js','utf8'),dom.getInternalVMContext());
    const noop=()=>{};
    const controller=createTravelMapController(element,{getState:()=>({cities:travelCatalogueData.cities,places:travelCatalogueData.cityPlaces,customPlaces:[],routeIds:Object.keys(travelCatalogueData.routeCovers),selectedCityId:'',activeRouteId:'',mode:'build',adding:false}),
      getExplorer:()=>null,getCustomView:()=>null,getCityView:()=>null,renderCustom:noop,renderCities:noop,attachExplorer:noop,renderRoutes:noop,activateMode:noop,setSelectedCity:noop,setActiveRoute:noop,selectBudgetRoute:noop},w as unknown as MapControllerWindow);
    assert.ok(controller?.map);let removals=0;const original=controller.map.remove.bind(controller.map);controller.map.remove=()=>{removals++;return original();};
    return{controller,removals:()=>removals};
  };
  return{w,d,ports,mount,update,map};
}
test('travel main is real JSX in one visible page root rather than retained native parents',t=>{
  const f=fixture(t),before=f.d.querySelector('main')!,shell=f.mount(),root=f.d.querySelector<HTMLElement>('[data-travel-react-root]')!;
  assert.equal(root.hidden,false);assert.ok(root.contains(f.d.querySelector('main[data-travel-shell]')));assert.notEqual(f.d.querySelector('main'),before);assert.equal(before.isConnected,false);
  assert.equal(f.d.querySelectorAll('main').length,1);assert.equal(shell.active(),true);
});
test('React props own build route map and saved-place parent visibility',t=>{
  const f=fixture(t),shell=f.mount(),main=f.d.querySelector('main')!;
  for(const mode of ['build','routes','build'] as const){f.update(mode,mode==='routes');act(()=>{assert.equal(shell.refresh(),true);});
    assert.equal(f.d.getElementById('buildTripSection')!.classList.contains('hidden-content'),mode!=='build');
    assert.equal(f.d.getElementById('readyRoutes')!.classList.contains('hidden-content'),mode!=='routes');
    assert.equal(f.d.getElementById('travelMapSection')!.classList.contains('hidden-content'),false);
    assert.equal(f.d.getElementById('customPlacesList')!.classList.contains('hidden-content'),mode==='routes');
    assert.equal(f.d.querySelector('.map-toolbar')!.classList.contains('hidden-content'),mode==='routes');
    assert.equal(f.d.getElementById('activeRouteMapPanel')!.classList.contains('hidden-content'),mode!=='routes');assert.equal(f.d.querySelector('main'),main);
  }
});
test('the handoff retains every preboot calculator control, its flags and its focus until real React replacement',t=>{
  const f=fixture(t),people=f.d.getElementById('tripTravelers') as HTMLInputElement;
  people.value='3';people.readOnly=true;people.focus();const oldControls=calculatorFields.map(id=>f.d.getElementById(id));
  f.mount();for(const[id,index]of calculatorFields.map((id,index)=>[id,index] as const))assert.equal(f.d.getElementById(id),oldControls[index]);
  assert.equal(f.d.activeElement,people);assert.equal(people.readOnly,true);
  calculator(f.d);const next=f.d.getElementById('tripTravelers') as HTMLInputElement;
  assert.notEqual(next,people);assert.equal(next.value,'3');assert.equal(next.readOnly,true);assert.equal(f.d.activeElement,next);
});
test('preboot date number and select edits override an older saved v1 draft without a mount-time write',t=>{
  const f=fixture(t),people=f.d.getElementById('tripTravelers') as HTMLInputElement,start=f.d.getElementById('tripStartDate') as HTMLInputElement,end=f.d.getElementById('tripEndDate') as HTMLInputElement;
  people.value='4';start.value='2027-06-01';end.value='2027-06-10';(f.d.getElementById('tripTravelStyle') as HTMLSelectElement).value='economy';
  const saved=JSON.stringify({version:1,fields:{tripTravelers:'2',tripStartDate:'2028-01-01',tripEndDate:'2028-01-07',tripTravelStyle:'comfort'}});
  f.w.localStorage.setItem(calculatorDraftKey,saved);f.mount();const binding=calculator(f.d);
  assert.equal((f.d.getElementById('tripTravelers') as HTMLInputElement).value,'4');assert.equal((f.d.getElementById('tripStartDate') as HTMLInputElement).value,'2027-06-01');
  assert.equal((f.d.getElementById('tripTravelStyle') as HTMLSelectElement).value,'economy');assert.equal(binding.snapshot()!.travelers,4);
  assert.equal(f.w.localStorage.getItem(calculatorDraftKey),saved);
});
test('an untouched fallback still restores the existing v1 budget draft',t=>{
  const f=fixture(t);f.w.localStorage.setItem(calculatorDraftKey,JSON.stringify({version:1,fields:{tripTravelers:'2',tripStartDate:'2027-04-01',tripEndDate:'2027-04-10'}}));
  f.mount();const binding=calculator(f.d);assert.equal((f.d.getElementById('tripTravelers') as HTMLInputElement).value,'2');assert.equal(binding.snapshot()!.travelers,2);
});
test('shell translations and mode changes retain actual calculator input identity and raw editing',t=>{
  const f=fixture(t),shell=f.mount();calculator(f.d);const people=f.d.getElementById('tripTravelers') as HTMLInputElement,form=f.d.getElementById('tripBudgetForm');
  people.value='';people.focus();
  for(const language of ['en','jp','ru'] as const){f.update('build',false,language);act(()=>{shell.refresh();});assert.equal(f.d.getElementById('tripTravelers'),people);assert.equal(people.value,'');assert.equal(f.d.activeElement,people);assert.equal(f.d.getElementById('tripBudgetForm'),form);}
});
test('manual currency input, flags and open details survive the page handoff and translations',t=>{
  const f=fixture(t),manual=f.d.getElementById('tripManualRateInput') as HTMLInputElement;
  manual.value='0.015';manual.readOnly=true;manual.focus();(f.d.getElementById('tripManualRate') as HTMLDetailsElement).open=true;
  const shell=f.mount(),next=f.d.getElementById('tripManualRateInput') as HTMLInputElement;assert.equal(next.value,'0.015');assert.equal(next.readOnly,true);assert.equal(f.d.activeElement,next);
  const details=f.d.getElementById('tripManualRate') as HTMLDetailsElement;assert.equal(details.open,true);details.open=false;
  f.update('routes',true,'jp');act(()=>{shell.refresh();});assert.equal(f.d.getElementById('tripManualRateInput'),next);assert.equal(details.open,false);assert.equal(next.value,'0.015');
});
test('budget details are uncontrolled native disclosures and are not reset by parent rerenders',t=>{
  const f=fixture(t);(f.d.getElementById('tripBudgetDetails') as HTMLDetailsElement).open=true;const shell=f.mount(),details=f.d.getElementById('tripBudgetDetails') as HTMLDetailsElement;
  assert.equal(details.open,true);details.open=false;f.update('build');act(()=>{shell.refresh();});assert.equal(details.open,false);details.open=true;f.update('routes');act(()=>{shell.refresh();});assert.equal(details.open,true);
});
test('initial mode control disabled hidden inert flags and keyboard focus are retained',t=>{
  const f=fixture(t),button=f.d.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;button.focus();button.setAttribute('inert','');button.disabled=true;
  f.mount();assert.equal(f.d.querySelector('[data-travel-target="readyRoutes"]'),button);assert.equal(button.disabled,true);assert.equal(button.hasAttribute('inert'),true);
});
test('invalid copy leaves the complete native fallback and its input draft untouched',t=>{
  const f=fixture(t),before=f.d.querySelector('main'),input=f.d.getElementById('tripTravelers') as HTMLInputElement;input.value='5';f.ports.translate=()=>'';
  assert.equal(bindTravelShell(f.d,f.ports,runtime),null);assert.equal(f.d.querySelector('main'),before);assert.equal(input.value,'5');assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
});
test('throwing translation or state readers never remove the fallback',t=>{
  const f=fixture(t),before=f.d.querySelector('main');f.ports.state=()=>{throw Error('unavailable');};assert.equal(bindTravelShell(f.d,f.ports,runtime),null);assert.equal(f.d.querySelector('main'),before);
});
test('invalid language mode or active-route projections fail before mounting a root',t=>{
  const f=fixture(t);for(const state of [null,[],{mode:'invalid',activeRoute:false},{mode:'build',activeRoute:'yes'}]){f.ports.state=()=>state;assert.equal(bindTravelShell(f.d,f.ports,runtime),null);}
  f.ports.language=()=> 'invalid';assert.equal(bindTravelShell(f.d,f.ports,runtime),null);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
});
test('missing or duplicate handoff controls do not produce a partial page',t=>{
  const f=fixture(t),before=f.d.querySelector('main');f.d.getElementById('tripTravelers')!.remove();assert.equal(bindTravelShell(f.d,f.ports,runtime),null);assert.equal(f.d.querySelector('main'),before);
});
test('hidden or inert fallback scopes never become enabled through React initialization',t=>{
  const f=fixture(t),main=f.d.querySelector('main')!;main.setAttribute('inert','');assert.equal(bindTravelShell(f.d,f.ports,runtime),null);assert.equal(main.hasAttribute('inert'),true);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
});
test('malformed mode targets are rejected without discarding the original form',t=>{
  const f=fixture(t),form=f.d.getElementById('tripBudgetForm');f.d.querySelector<HTMLElement>('[data-travel-target="readyRoutes"]')!.dataset.travelTarget='unknown';assert.equal(bindTravelShell(f.d,f.ports,runtime),null);assert.equal(f.d.getElementById('tripBudgetForm'),form);
});
test('repeat installation refreshes the same shell and does not replace its descendants',t=>{
  const f=fixture(t),first=f.mount(),main=f.d.querySelector('main');calculator(f.d);const input=f.d.getElementById('tripTravelers');assert.equal(f.mount(),first);assert.equal(f.d.querySelector('main'),main);assert.equal(f.d.getElementById('tripTravelers'),input);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});
test('bfcache preserves the visible root and every live child client',t=>{
  const f=fixture(t),shell=f.mount();calculator(f.d);const root=f.d.querySelector('[data-travel-react-root]'),input=f.d.getElementById('tripTravelers');act(()=>{f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));});
  assert.equal(shell.active(),true);assert.equal(f.d.querySelector('[data-travel-react-root]'),root);assert.equal(f.d.getElementById('tripTravelers'),input);
});
test('full navigation retires the whole page once and rejects late refresh or installation',t=>{
  const f=fixture(t),shell=f.mount();calculator(f.d);act(()=>{f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));});assert.equal(shell.active(),false);assert.equal(shell.refresh(),false);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);assert.equal(bindTravelShell(f.d,f.ports,runtime),null);
});
test('the shell never changes account records local saved places URL or query parameters',t=>{
  const f=fixture(t);f.w.localStorage.setItem('customJapanPlaces','saved untouched');f.w.localStorage.setItem('japanPlaceStatuses','statuses untouched');const url=f.w.location.href,shell=f.mount();f.update('routes',true,'jp');act(()=>{shell.refresh();});
  assert.equal(f.w.location.href,url);assert.equal(f.w.localStorage.getItem('customJapanPlaces'),'saved untouched');assert.equal(f.w.localStorage.getItem('japanPlaceStatuses'),'statuses untouched');
});
test('the real typed mode coordinator does not imperatively overwrite React-owned parent classes',t=>{
  const f=fixture(t),shell=f.mount(),main=f.d.querySelector<HTMLElement>('main')!;let mode:''|'build'|'routes'='';
  const noop=()=>{};const modes=createTravelModes(main,{getMode:()=>mode,setMode:value=>{mode=value;f.update(value);shell.refresh();},clearRoute:noop,clearCities:noop,cancelFocus:noop,stopAdding:noop,closePopup:noop,renderMap:noop,hasMap:()=>false,hasExplorer:()=>false,invalidate:noop,hasRoute:()=>false,redrawRoute:noop},shell.active,noop)!;
  for(const id of ['buildTripSection','readyRoutes','travelMapSection','customPlacesList']){const list=f.d.getElementById(id)!.classList;list.toggle=()=>{throw Error('React parent must be set by props');};list.remove=()=>{throw Error('React parent must be set by props');};}
  act(()=>{assert.equal(modes.activate('build',{scroll:false}),true);assert.equal(modes.activate('routes',{scroll:false}),true);});assert.equal(f.d.getElementById('readyRoutes')!.classList.contains('hidden-content'),false);modes.dispose();
});
test('the full page owns real Leaflet removal exactly once on navigation',t=>{
  const f=fixture(t),shell=f.mount(),map=f.map();let released=0;assert.equal(shell.manageMap(map.controller,()=>{released++;}),true);act(()=>{f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));});
  assert.equal(map.removals(),1);assert.equal(map.controller.active(),false);assert.equal(released,1);act(()=>{shell.retire();});assert.equal(map.removals(),1);assert.equal(released,1);
});
test('registering the same real map twice does not duplicate cleanup',t=>{
  const f=fixture(t),shell=f.mount(),map=f.map();assert.equal(shell.manageMap(map.controller),true);assert.equal(shell.manageMap(map.controller),true);act(()=>{shell.retire();});assert.equal(map.removals(),1);
});
test('bfcache never removes the Leaflet instance',t=>{
  const f=fixture(t),shell=f.mount(),map=f.map();shell.manageMap(map.controller);act(()=>{f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));});assert.equal(map.removals(),0);assert.equal(map.controller.active(),true);
});
test('an externally removed map is not removed again by page cleanup',t=>{
  const f=fixture(t),shell=f.mount(),map=f.map();shell.manageMap(map.controller);map.controller.map!.remove();assert.equal(map.removals(),1);act(()=>{shell.retire();});assert.equal(map.removals(),1);
});
test('a map outside the page root is never adopted or removed by the shell',t=>{
  const f=fixture(t),shell=f.mount(),section=f.d.createElement('section'),element=f.d.createElement('div');section.className='map-section';section.append(element);f.d.body.append(section);
  const map=f.map(element);assert.equal(shell.manageMap(map.controller),false);act(()=>{shell.retire();});assert.equal(map.removals(),0);map.controller.map!.remove();
});
test('detaching the page retires its real map and blocks late refresh',async t=>{
  const f=fixture(t),shell=f.mount(),map=f.map();shell.manageMap(map.controller);f.d.querySelector('[data-travel-page]')!.remove();await act(async()=>{await new Promise(setImmediate);});assert.equal(map.removals(),1);assert.equal(shell.refresh(),false);
});
test('every original symbol shape is preserved as JSX',t=>{
  const f=fixture(t),before=Array.from(f.d.querySelectorAll('.tl-symbols symbol')).map(node=>({id:node.id,viewBox:node.getAttribute('viewBox'),children:Array.from(node.children).map(child=>({tag:child.tagName,attributes:Array.from(child.attributes).map(attr=>[attr.name,attr.value]).sort()}))}));
  f.mount();const after=Array.from(f.d.querySelectorAll('.tl-symbols symbol')).map(node=>({id:node.id,viewBox:node.getAttribute('viewBox'),children:Array.from(node.children).map(child=>({tag:child.tagName,attributes:Array.from(child.attributes).map(attr=>[attr.name,attr.value]).sort()}))}));assert.deepEqual(after,before);
});
test('static IDs and map source URLs remain unique with safe external-link attributes',t=>{
  const f=fixture(t);f.mount();const ids=Array.from(f.d.querySelectorAll('main [id]'),node=>node.id);assert.equal(new Set(ids).size,ids.length);
  const links=Array.from(f.d.querySelectorAll<HTMLAnchorElement>('main a[target="_blank"]'));assert.equal(links.length,3);for(const link of links){assert.match(link.rel,/noopener/);assert.match(link.rel,/noreferrer/);}
  assert.equal(f.d.getElementById('travelMapLicence')!.getAttribute('href'),'/map-assets/LEAFLET-LICENSE.txt');
});
test('an incomplete native manual-rate edit keeps its fallback rather than losing raw browser input',t=>{
  const f=fixture(t),input=f.d.getElementById('tripManualRateInput')!,main=f.d.querySelector('main');Object.defineProperty(input,'validity',{get:()=>({badInput:true})});assert.equal(bindTravelShell(f.d,f.ports,runtime),null);assert.equal(f.d.querySelector('main'),main);assert.equal(f.d.getElementById('tripManualRateInput'),input);
});
test('hostile copy stays inert text rather than becoming injected HTML',t=>{
  const f=fixture(t);f.ports.translate=()=>'<img src=x onerror=alert(1)>';f.mount();assert.equal(f.d.querySelector('main img[src="x"],main [onerror]'),null);assert.equal(f.d.getElementById('tripResultTitle')!.textContent,'<img src=x onerror=alert(1)>');
});
