import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import type { Map,Marker,GeoJSON,Path,Polyline } from 'leaflet';
import { attachTravelMap } from '../frontend/travel/map-engine';
import type { MapEngineWindow,MapEngineApi,MapEngineBinding } from '../frontend/travel/map-engine';
import { readEngineState,projectMapEngine } from '../frontend/travel/map-engine-model';
import type { EngineState } from '../frontend/travel/map-engine-model';
import { mapEngineCopy,mapCityNames,mapSourceLabels } from '../frontend/travel/map-engine-copy';
import { mapPanelCopyKeys } from '../frontend/travel/map-panels';
import { customCopyKeys } from '../frontend/travel/custom-places';
import { bindMapPanels } from '../frontend/travel/map-panels';
const bootstrap=new JSDOM('<!doctype html><body></body>');
Object.defineProperty(globalThis,'window',{configurable:true,value:bootstrap.window});Object.defineProperty(globalThis,'document',{configurable:true,value:bootstrap.window.document});
const runtime=await import('../frontend/travel-view');bootstrap.window.close();
const html=await readFile('travel.html','utf8'),leafletSource=await readFile('server/owner-map/assets/leaflet.js','utf8');
const geography=JSON.parse(await readFile('server/owner-map/assets/geography.json','utf8'));
const flush=async()=>{await act(async()=>{await new Promise(setImmediate);await new Promise(setImmediate);});};
function deferred<T>(){let resolve!:(value:T)=>void;const promise=new Promise<T>(yes=>{resolve=yes;});return{promise,resolve};}
const state=():EngineState=>({language:'en',filter:'all',activeRouteId:'',mode:'build',adding:false,statuses:{},
  cities:[{id:'tokyo',name:'Tokyo',lat:35.68,lng:139.76,image:'assets/images/travel/tokyo-card.webp',description:{ru:'Токио',en:'Tokyo description',jp:'東京'},tags:{ru:['Город'],en:['City'],jp:['都会']}},
    {id:'kyoto',name:'Kyoto',lat:35.01,lng:135.76,image:'assets/images/travel/kyoto-card.webp',description:'Kyoto description',tags:{en:['Culture'],jp:['文化']}}],
  routes:[{id:'golden-10',category:'classic',icon:'↗',title:{ru:'Маршрут',en:'Golden 10',jp:'コース'},summary:{en:'A real route'},days:10,cityIds:['tokyo','kyoto']}]});
const popup=()=>Object.fromEntries(mapPanelCopyKeys.filter(key=>key.startsWith('popup')||['addMarker','cancelMarker','activeRouteText','clearRoute'].includes(key)).map(key=>[key,key]));
type Fetcher=(url:string,options:RequestInit)=>Promise<{ok:boolean;json:()=>Promise<unknown>}>;
function fixture(t:TestContext,options:{initial?:EngineState;map?:boolean;attach?:boolean;fetch?:Fetcher;setup?:(w:JSDOM['window'],d:Document,map:Map|null)=>void}={}){
  const dom=new JSDOM(html,{url:'https://example.test/travel.html',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document;
  const globals:{key:string;descriptor:PropertyDescriptor|undefined}[]=[],errors:unknown[]=[],actions:string[]=[],requests:{url:string;options:RequestInit}[]=[];
  for(const[key,value]of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true})){
    globals.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});}
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}}) as unknown as MediaQueryList;w.HTMLElement.prototype.scrollIntoView=function(){};
  w.addEventListener('error',event=>errors.push(event.error));w.localStorage.setItem('customJapanPlaces','keep-map-records');
  runInContext(leafletSource,dom.getInternalVMContext());const L=(w as unknown as {L:typeof import('leaflet')}).L;Object.defineProperty(L.Browser,'svg',{value:true,configurable:true});
  const root=d.getElementById('customPlacesList')!;d.getElementById('travelMapSection')!.classList.remove('hidden-content');
  const map=options.map===false?null:L.map(d.getElementById('japanMap')!,{zoomControl:false,attributionControl:false}).setView([37.5,137.5],5);
  const routeLayer=map?L.layerGroup().addTo(map):null;
  const markers:Record<string,Marker>={};if(map)for(const city of state().cities)markers[city.id]=L.marker([city.lat,city.lng]).addTo(map);
  let raw:unknown=options.initial||state(),binding:MapEngineBinding|null=null,removed=false;map?.on('unload',()=>{removed=true;});
  const api:MapEngineApi={getState:()=>raw,getPopupCopy:popup,markers,routeLayer,
    chooseRoute:id=>{actions.push('route:'+id);(raw as EngineState).activeRouteId=id;binding?.render();},clearRoute:()=>{actions.push('clear');(raw as EngineState).activeRouteId='';binding?.render();},
    chooseFilter:id=>{actions.push('filter:'+id);(raw as EngineState).filter=id as EngineState['filter'];binding?.render();},showCity:id=>actions.push('city:'+id),setStatus:(id,status)=>{actions.push('status:'+id+':'+status);(raw as EngineState).statuses[id]=status;binding?.render();},addMarker:()=>actions.push('add'),cancelMarker:()=>actions.push('cancel'),
    getPlaces:()=>[{name:'A place',description:{en:'A full description'},rating:5,tags:{en:['Tag']}}],showBudget:id=>actions.push('budget:'+id),showRouteDetails:id=>actions.push('details:'+id)};
  const host=w as unknown as MapEngineWindow;host.JSGTravelView=runtime;host.JSGTravelPanels={mountMapPanels:(root,targets,view,ports)=>bindMapPanels(root,targets,view,ports,runtime.composeMapPanels)};
  host.fetch=(async(url,request)=>{requests.push({url:String(url),options:request!});return options.fetch?options.fetch(String(url),request!):{ok:true,json:async()=>geography};}) as typeof fetch;
  act(()=>runtime.mountCustomPlaces(root,{language:'en',items:[],copy:Object.fromEntries(customCopyKeys.map(key=>[key,key]))},{create(){throw Error('No place writes');},focus(){},status(){throw Error('No place writes');},delete(){throw Error('No deletes');}}));
  options.setup?.(w,d,map);
  const attach=(value:Map|null=map)=>{act(()=>{binding=attachTravelMap(value,api,host);});return binding!;};if(options.attach!==false)assert.ok(attach().active());
  t.after(async()=>{act(()=>{binding?.destroy();if(!removed)map?.remove();runtime.unmountCustomPlaces(root);});await new Promise(setImmediate);assert.deepEqual(errors,[]);assert.equal(w.localStorage.getItem('customJapanPlaces'),'keep-map-records');w.close();for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  return{w,d,L,root,map,markers,routeLayer,host,api,actions,requests,attach,get binding(){return binding!;},get raw(){return raw as EngineState;},setRaw:(value:unknown)=>{raw=value;},render:()=>act(()=>binding!.render()),route:(fit=false)=>act(()=>binding!.renderRoute(fit))};
}
test('map engine copy and city names are verbatim from the retired controller',()=>{
  assert.equal(createHash('sha256').update(JSON.stringify({copy:mapEngineCopy,names:mapCityNames})).digest('hex'),'9b72c3a1c1a182f0b0aa765dba2c51eb627956563f8d448a9d742860cd186af6');
  assert.deepEqual(mapSourceLabels.en,['Map sources','Leaflet licence']);assert.deepEqual(mapSourceLabels.jp,['地図の出典','Leaflet のライセンス']);
});
test('engine snapshots are detached, bounded and fall back only for language, not invalid route state',()=>{
  const raw=state(),next=readEngineState(raw)!;next.cities[0]!.tags.en!.push('New');next.routes[0]!.cityIds.pop();next.statuses.tokyo='visited';assert.equal(raw.statuses.tokyo,undefined);assert.equal(raw.cities[0]!.tags.en!.length,1);assert.equal(raw.routes[0]!.cityIds.length,2);
  assert.equal(readEngineState({...raw,language:'unknown'})!.language,'ru');for(const value of [{...raw,adding:'yes'},{...raw,filter:'unknown'},{...raw,mode:{}},{...raw,activeRouteId:'missing'}])assert.equal(readEngineState(value),null);
});
test('engine projection retains localized names, route order and Russian stop grammar without altering the model',()=>{
  const raw=state();raw.language='ru';const view=projectMapEngine(raw,popup(),()=>[])!;assert.equal(view.cities[0]!.name,'Токио');assert.equal(view.routes[0]!.meta,'10 дн. · 2 остановки');assert.deepEqual(view.routes[0]!.cityIds,['tokyo','kyoto']);
  raw.language='jp';assert.equal(projectMapEngine(raw,popup(),()=>[])!.cities[0]!.name,'東京');assert.equal(raw.cities[0]!.name,'Tokyo');
});
test('invalid identities, duplicates, coordinates and remote photos cannot become a live projection',()=>{
  const raw=state();assert.equal(readEngineState({...raw,cities:[raw.cities[0],raw.cities[0]]}),null);assert.equal(readEngineState({...raw,cities:[{...raw.cities[0],lat:NaN}]}),null);assert.equal(readEngineState({...raw,routes:[{...raw.routes[0],id:'<img>'}]}),null);
  raw.cities[0]!.image='https://example.test/wrong.webp';assert.equal(projectMapEngine(raw,popup(),()=>[]),null);
});
test('real Leaflet boot requests only the local geography once and shares the React panel root',async t=>{
  const f=fixture(t);await flush();assert.equal(f.requests.length,1);assert.equal(f.requests[0]!.url,'/map-assets/geography.json');assert.equal(f.requests[0]!.options.credentials,'same-origin');assert.ok(f.requests[0]!.options.signal);
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(f.d.querySelectorAll('[data-tm-route]').length,1);assert.ok(f.d.querySelector('#japanMap svg path'));assert.equal(f.d.querySelectorAll('.leaflet-tile').length,0);assert.equal(f.d.getElementById('travelMapStatus')!.hidden,true);
});
test('React marker labels retain their host through locale changes and escape hostile catalogue text',async t=>{
  const f=fixture(t);await flush();const label=f.markers.tokyo!.getTooltip()!.getContent() as HTMLElement;assert.equal(label.textContent,'Tokyo');
  f.raw.language='jp';f.render();assert.equal(f.markers.tokyo!.getTooltip()!.getContent(),label);assert.equal(label.textContent,'東京');
  f.raw.language='en';f.raw.cities[0]!.name='<img src=x onerror=bad()>';f.render();assert.equal(label.textContent,'<img src=x onerror=bad()>');assert.equal(label.querySelector('img'),null);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});
test('reattaching the same map is idempotent and never starts another request or root',async t=>{
  const f=fixture(t);await flush();const binding=f.binding,root=f.d.querySelector('[data-travel-react-root]'),label=f.markers.tokyo!.getTooltip()!.getContent();assert.equal(f.attach(),binding);await flush();assert.equal(f.requests.length,1);assert.equal(f.d.querySelector('[data-travel-react-root]'),root);assert.equal(f.markers.tokyo!.getTooltip()!.getContent(),label);
});
test('offline geography leaves the React routes usable and an explicit retry can recover',async t=>{
  let count=0;const f=fixture(t,{fetch:async()=>{if(++count===1)throw Error('Offline');return{ok:true,json:async()=>geography};}});await flush();assert.match(f.d.getElementById('travelMapStatus')!.textContent!,/could not load/);assert.ok(f.d.querySelector('[data-tm-route]'));
  act(()=>f.d.querySelector<HTMLButtonElement>('#travelMapStatus button')!.click());await flush();assert.equal(count,2);assert.equal(f.d.getElementById('travelMapStatus')!.hidden,true);assert.ok(f.d.querySelector('#japanMap svg path'));
});
test('malformed geography is a visible failure rather than an invented successful empty map',async t=>{
  const f=fixture(t,{fetch:async()=>({ok:true,json:async()=>({type:'FeatureCollection',features:[]})})});await flush();assert.equal(f.d.getElementById('travelMapStatus')!.hidden,false);assert.match(f.d.getElementById('travelMapStatus')!.textContent!,/could not load/);assert.equal(f.d.querySelectorAll('#japanMap svg path').length,0);
});
test('retirement aborts an in-flight fetch and ignores a late successful response',async t=>{
  const pending=deferred<{ok:boolean;json:()=>Promise<unknown>}>(),f=fixture(t,{fetch:()=>pending.promise});const signal=f.requests[0]!.options.signal!;
  act(()=>f.binding.destroy());assert.equal(signal.aborted,true);pending.resolve({ok:true,json:async()=>geography});await flush();assert.equal(f.binding.active(),false);assert.equal(f.d.querySelector('#japanMap svg path'),null);assert.equal(f.binding.popup('city','tokyo'),null);
});
test('a detached workspace aborts pending JSON work and cannot recreate retired panels',async t=>{
  const body=deferred<unknown>(),f=fixture(t,{fetch:async()=>({ok:true,json:()=>body.promise})});await flush();const section=f.d.getElementById('travelMapSection')!,signal=f.requests[0]!.options.signal!;section.remove();await flush();assert.equal(signal.aborted,true);assert.equal(f.binding.active(),false);
  body.resolve(geography);await flush();f.d.querySelector('main')!.append(section);f.render();assert.equal(section.querySelector('#japanMap svg path'),null);assert.equal(f.binding.active(),false);
});
test('the geography deadline aborts its own request at fifteen seconds and exposes retry',async t=>{
  let timeout:(()=>void)|null=null,restore=()=>{};
  const f=fixture(t,{setup(w){const original=w.setTimeout,clear=w.clearTimeout;w.setTimeout=((fn:TimerHandler,ms?:number)=>{if(ms===15000){timeout=fn as ()=>void;return 99999;}return original(fn,ms);}) as typeof w.setTimeout;w.clearTimeout=id=>{if(id!==99999)clear(id);};restore=()=>{w.setTimeout=original;w.clearTimeout=clear;};},
    fetch:async(_url,options)=>new Promise((_yes,no)=>options.signal!.addEventListener('abort',()=>no(Error('Deadline'))))});
  assert.ok(timeout);(timeout as ()=>void)();await flush();assert.match(f.d.getElementById('travelMapStatus')!.textContent!,/could not load/);assert.ok(f.d.querySelector('#travelMapStatus button'));restore();
});
test('bfcache retains the same request while full navigation cancels it and every view',async t=>{
  const pending=deferred<{ok:boolean;json:()=>Promise<unknown>}>(),f=fixture(t,{fetch:()=>pending.promise}),signal=f.requests[0]!.options.signal!;
  act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));assert.equal(signal.aborted,false);assert.equal(f.binding.active(),true);
  act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false})));assert.equal(signal.aborted,true);pending.resolve({ok:true,json:async()=>geography});await flush();assert.equal(f.binding.active(),false);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
});
test('theme changes update only the owned base geography style',async t=>{
  const f=fixture(t);await flush();let layer:GeoJSON|null=null;f.map!.eachLayer(value=>{if(value instanceof f.L.GeoJSON)layer=value;});assert.ok(layer);const path=(layer as GeoJSON).getLayers()[0] as Path;assert.equal(path.options.fillColor,'#fdfdff');f.d.documentElement.dataset.theme='dark';await flush();assert.equal(path.options.fillColor,'#384761');assert.equal(f.binding.active(),true);
});
test('first visible resize fits Japan only once',async t=>{
  let width=0,fits=0;const f=fixture(t,{setup(_w,d,map){d.querySelector<HTMLElement>('.travel-map-workspace')!.getBoundingClientRect=()=>({width} as DOMRect);const original=map!.fitBounds.bind(map);map!.fitBounds=(...args)=>{fits++;return original(...args);};}});await flush();assert.equal(fits,0);width=600;f.w.dispatchEvent(new f.w.Event('resize'));f.w.dispatchEvent(new f.w.Event('resize'));assert.equal(fits,1);
});

test('first visible resize does not overwrite an already selected route viewport',async t=>{
  let fits=0;const initial=state();initial.activeRouteId='golden-10';const f=fixture(t,{initial,setup(_w,d,map){d.querySelector<HTMLElement>('.travel-map-workspace')!.getBoundingClientRect=()=>({width:600} as DOMRect);const original=map!.fitBounds.bind(map);map!.fitBounds=(...args)=>{fits++;return original(...args);};}});
  await flush();f.w.dispatchEvent(new f.w.Event('resize'));assert.equal(fits,0);assert.equal(f.binding.active(),true);assert.equal(f.d.querySelector('[data-tm-route="golden-10"]')!.getAttribute('aria-pressed'),'true');
});
test('no-Leaflet fallback renders real route panels without a fake map or geography request',async t=>{
  const f=fixture(t,{map:false});await flush();assert.equal(f.binding.active(),true);assert.equal(f.requests.length,0);assert.ok(f.d.querySelector('[data-tm-route="golden-10"]'));assert.equal(f.d.querySelector('.leaflet-container'),null);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});
test('missing targets, invalid initial data and foreign map containers fail before modifying hosts',t=>{
  const f=fixture(t,{attach:false});f.raw.cities[0]!.image='https://example.test/wrong.webp';const before=f.d.getElementById('travelMapChoices')!.innerHTML;assert.equal(f.attach().active(),false);assert.equal(f.d.getElementById('travelMapChoices')!.innerHTML,before);assert.equal(f.requests.length,0);
  f.setRaw(state());const foreign=f.d.createElement('div');f.d.body.append(foreign);const foreignMap=f.L.map(foreign,{zoomControl:false,attributionControl:false}).setView([35,139],5);
  try{assert.equal(f.attach(foreignMap).active(),false);assert.equal(f.requests.length,0);assert.equal(f.d.getElementById('travelMapChoices')!.innerHTML,before);}finally{foreignMap.remove();foreign.remove();}
  f.d.getElementById('travelMapStatus')!.remove();assert.equal(f.attach().active(),false);assert.equal(f.requests.length,0);
});
test('Leaflet unload retires the engine and later public callbacks cannot recreate UI',async t=>{
  const f=fixture(t);await flush();act(()=>f.map!.remove());assert.equal(f.binding.active(),false);const count=f.requests.length;f.render();assert.equal(f.binding.popup('city','tokyo'),null);assert.equal(f.requests.length,count);
});
test('invalid refresh is atomic and a repaired model can render without replacing marker label hosts',async t=>{
  const f=fixture(t);await flush();const label=f.markers.tokyo!.getTooltip()!.getContent() as HTMLElement,view=f.d.getElementById('travelMapChoices')!.innerHTML;
  f.setRaw({...state(),adding:'bad'});f.render();assert.equal(f.d.getElementById('travelMapChoices')!.innerHTML,view);assert.equal(label.textContent,'Tokyo');f.setRaw({...state(),language:'jp'});f.render();assert.equal(f.markers.tokyo!.getTooltip()!.getContent(),label);assert.equal(label.textContent,'東京');
});
test('route and popup actions reach the canonical ports once and never write a second saved record',async t=>{
  const f=fixture(t);await flush();act(()=>f.d.querySelector<HTMLButtonElement>('[data-tm-route="golden-10"]')!.click());assert.deepEqual(f.actions,['route:golden-10']);assert.equal(f.raw.activeRouteId,'golden-10');assert.equal(f.map!.hasLayer(f.markers.tokyo!),false);
  let popup!:HTMLElement;act(()=>{popup=f.binding.popup('city','tokyo')!;});assert.ok(popup);f.d.body.append(popup);const want=popup.querySelector<HTMLButtonElement>('[data-travel-action="set-city-status"][data-status="want"]');assert.ok(want);act(()=>want.click());assert.deepEqual(f.actions,['route:golden-10','status:tokyo:want']);assert.equal(f.raw.statuses.tokyo,'want');
  assert.equal(f.w.localStorage.getItem('customJapanPlaces'),'keep-map-records');
});

const routeMarkers=(f:ReturnType<typeof fixture>)=>Array.from(f.routeLayer!.getLayers()).filter((layer):layer is Marker=>layer instanceof f.L.Marker);

test('the typed route renderer preserves the original ordered coordinates and dashed line styling',async t=>{
  const f=fixture(t);await flush();f.raw.activeRouteId='golden-10';f.route();const line=f.routeLayer!.getLayers().find(layer=>layer instanceof f.L.Polyline) as Polyline;
  assert.ok(line);assert.deepEqual(Array.from(line.getLatLngs() as import('leaflet').LatLng[]).map(point=>[point.lat,point.lng]),[[35.68,139.76],[35.01,135.76]]);
  for(const[key,value]of Object.entries({color:'#8076e8',weight:4,opacity:0.88,dashArray:'10 8',lineCap:'round',lineJoin:'round'}))assert.equal(line.options[key as keyof typeof line.options],value);
  assert.deepEqual(routeMarkers(f).map(marker=>marker.options.title),['1. Tokyo','2. Kyoto']);assert.equal(f.requests.length,1);
});

test('route number icons are direct React text spans, with original dimensions and no nested wrapper or HTML string',async t=>{
  const f=fixture(t);await flush();f.raw.activeRouteId='golden-10';f.route();const markers=routeMarkers(f);assert.equal(markers.length,2);
  for(const[ index,marker]of markers.entries()){const icon=marker.options.icon as import('leaflet').DivIcon,span=icon.options.html as HTMLElement;assert.equal(span.tagName,'SPAN');assert.equal(span.textContent,String(index+1));assert.equal(span.children.length,0);assert.equal(marker.getElement()!.firstElementChild,span);assert.equal(marker.getElement()!.classList.contains('route-map-number-marker'),true);assert.deepEqual([...icon.options.iconSize as [number,number]],[34,34]);assert.equal(marker.options.zIndexOffset,900);}
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});

test('route translation keeps React number and label hosts while escaping hostile city labels',async t=>{
  const f=fixture(t);await flush();f.raw.activeRouteId='golden-10';f.route();const first=routeMarkers(f)[0]!,badge=first.getElement()!.firstElementChild,label=first.getTooltip()!.getContent();
  f.raw.language='jp';f.route();assert.equal(routeMarkers(f)[0]!.getElement()!.firstElementChild,badge);assert.equal(routeMarkers(f)[0]!.getTooltip()!.getContent(),label);assert.equal((label as HTMLElement).textContent,'東京');assert.equal(routeMarkers(f)[0]!.options.title,'1. 東京');
  f.raw.language='en';f.raw.cities[0]!.name='<img src=x onerror=bad()>';f.route();assert.equal((label as HTMLElement).textContent,'<img src=x onerror=bad()>');assert.equal((label as HTMLElement).querySelector('img'),null);assert.equal((badge as HTMLElement).textContent,'1');
});

test('route reordering renumbers retained React boundary hosts instead of storing a second route order',async t=>{
  const f=fixture(t);await flush();f.raw.activeRouteId='golden-10';f.route();const tokyo=routeMarkers(f)[0]!.getElement()!.firstElementChild;
  f.raw.routes[0]!.cityIds.reverse();f.route();const markers=routeMarkers(f);assert.equal(markers[1]!.getElement()!.firstElementChild,tokyo);assert.equal(tokyo!.textContent,'2');assert.deepEqual(markers.map(marker=>marker.options.title),['1. Kyoto','2. Tokyo']);
});

test('a multi-city fit uses the original padding and maximum zoom without changing the canonical route',async t=>{
  const f=fixture(t);await flush();let fits=0,options:import('leaflet').FitBoundsOptions|undefined;const original=f.map!.fitBounds.bind(f.map);f.map!.fitBounds=(bounds,next)=>{fits++;options=next;return original(bounds,next);};
  f.raw.activeRouteId='golden-10';f.route(true);assert.equal(fits,1);assert.deepEqual(options,{padding:[36,36],maxZoom:7});assert.equal(f.raw.activeRouteId,'golden-10');assert.ok(f.map!.getZoom()<=7);assert.deepEqual(f.actions,[]);
});

test('a single-city route fits that city at zoom ten and never invents a connecting line',async t=>{
  const f=fixture(t);await flush();f.raw.activeRouteId='golden-10';f.raw.routes[0]!.cityIds=['kyoto'];f.route(true);assert.equal(f.map!.getZoom(),10);assert.equal(f.map!.getCenter().lat,35.01);assert.equal(f.map!.getCenter().lng,135.76);assert.equal(f.routeLayer!.getLayers().length,1);assert.equal(routeMarkers(f)[0]!.options.title,'1. Kyoto');
});

test('clearing the canonical route removes geometry and number contents but restores ordinary city markers',async t=>{
  const f=fixture(t);await flush();f.raw.activeRouteId='golden-10';f.route();const badge=routeMarkers(f)[0]!.getElement()!.firstElementChild!;f.raw.activeRouteId='';f.route();assert.equal(f.routeLayer!.getLayers().length,0);assert.equal(badge.textContent,'');assert.equal(f.map!.hasLayer(f.markers.tokyo!),true);assert.equal(f.map!.hasLayer(f.markers.kyoto!),true);assert.deepEqual(f.actions,[]);
});

test('invalid route refresh leaves the last good geometry and viewport intact and can recover',async t=>{
  const f=fixture(t);await flush();f.raw.activeRouteId='golden-10';f.route();const marker=routeMarkers(f)[0]!,zoom=f.map!.getZoom();f.setRaw({...f.raw,adding:'bad'});f.route(true);assert.equal(routeMarkers(f)[0],marker);assert.equal(f.map!.getZoom(),zoom);
  const repaired=state();repaired.activeRouteId='golden-10';repaired.language='jp';f.setRaw(repaired);f.route();assert.equal(routeMarkers(f)[0]!.options.title,'1. 東京');
});

test('engine retirement clears only its dedicated route layer and cannot recreate route or badge UI',async t=>{
  const f=fixture(t);await flush();const unrelated=f.L.marker([34,136]).addTo(f.map!);f.raw.activeRouteId='golden-10';f.route();const badge=routeMarkers(f)[0]!.getElement()!.firstElementChild!;act(()=>f.binding.destroy());assert.equal(f.routeLayer!.getLayers().length,0);assert.equal(badge.textContent,'');assert.equal(f.map!.hasLayer(unrelated),true);f.route(true);assert.equal(f.routeLayer!.getLayers().length,0);assert.equal(f.binding.active(),false);
});

test('a route layer not owned by the supplied Leaflet map is rejected before any host or network mutation',t=>{
  const f=fixture(t,{attach:false});f.api.routeLayer=f.L.layerGroup();const before=f.d.getElementById('travelMapChoices')!.innerHTML;assert.equal(f.attach().active(),false);assert.equal(f.requests.length,0);assert.equal(f.d.getElementById('travelMapChoices')!.innerHTML,before);
});

test('route drawing without Leaflet remains a real panel-only fallback and never requests geography',async t=>{
  const f=fixture(t,{map:false});await flush();f.raw.activeRouteId='golden-10';f.route(true);assert.equal(f.binding.active(),true);assert.equal(f.requests.length,0);assert.equal(f.routeLayer,null);assert.equal(f.d.querySelector('[data-tm-route="golden-10"]')!.getAttribute('aria-pressed'),'true');assert.equal(f.d.querySelector('.route-map-number-marker'),null);
});
