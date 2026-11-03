import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { createTravelMapController } from '../frontend/travel/map-controller';
import type { MapControllerWindow,TravelMapController,MapControllerPorts } from '../frontend/travel/map-controller';
import { readMapControllerState } from '../frontend/travel/map-controller-model';
import type { MapControllerState } from '../frontend/travel/map-controller-model';
import { attachTravelMap } from '../frontend/travel/map-engine';
import type { MapEngineBinding,MapEngineWindow } from '../frontend/travel/map-engine';
import { bindMapPanels,mapPanelCopyKeys } from '../frontend/travel/map-panels';
import { customCopyKeys } from '../frontend/travel/custom-places';
import type { CustomPlacesBinding } from '../frontend/travel/custom-places-binding';
const bootstrap=new JSDOM('<!doctype html><body></body>');
Object.defineProperty(globalThis,'window',{configurable:true,value:bootstrap.window});Object.defineProperty(globalThis,'document',{configurable:true,value:bootstrap.window.document});
const runtime=await import('../frontend/travel-view');bootstrap.window.close();
const html=await readFile('travel.html','utf8'),leaflet=await readFile('server/owner-map/assets/leaflet.js','utf8'),geography=JSON.parse(await readFile('server/owner-map/assets/geography.json','utf8'));
const flush=async()=>act(async()=>{await new Promise(setImmediate);await new Promise(setImmediate);});
type Source=Omit<MapControllerState,'customPlaces'>&{customPlaces:(MapControllerState['customPlaces'][number]&{name:string;note:string})[]};
const packet=():Source=>({cities:[{id:'tokyo',name:'Tokyo',lat:35.68,lng:139.76},{id:'kyoto',name:'Kyoto',lat:35.01,lng:135.76}],customPlaces:[{id:'kept',name:'My saved place',note:'Keep note',lat:35.7,lng:139.8}],
  places:{tokyo:[{lat:35.71,lng:139.81},null,{lat:35.72,lng:139.82}],kyoto:[{lat:35.02,lng:135.77}]},routeIds:['golden-10','kyoto-day'],selectedCityId:'',activeRouteId:'',mode:'build',adding:false});
function fixture(t:TestContext,options:{initial?:unknown;create?:boolean;leaflet?:boolean}={}){
  const dom=new JSDOM(html,{url:'https://example.test/travel.html',pretendToBeVisual:true,runScripts:'outside-only'}),w=dom.window,d=w.document,errors:unknown[]=[],actions:string[]=[],requests:string[]=[];
  const globals=Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true}).map(([key,value])=>{const descriptor=Object.getOwnPropertyDescriptor(globalThis,key);Object.defineProperty(globalThis,key,{configurable:true,value});return{key,descriptor};});
  w.matchMedia=()=>({matches:true} as MediaQueryList);const scrolls:string[]=[];w.HTMLElement.prototype.scrollIntoView=function(){scrolls.push(this.id||this.className);};w.addEventListener('error',event=>errors.push(event.error));
  w.localStorage.setItem('customJapanPlaces','[keep saved places');w.localStorage.setItem('japanPlaceStatuses','{keep statuses');
  const pending=new Map<number,{fn:()=>void;delay:number}>(),nativeTimeout=w.setTimeout,nativeClear=w.clearTimeout;let nextTimer=100000;
  w.setTimeout=((fn:TimerHandler,delay?:number)=>{if(delay===400||delay===500){const id=nextTimer++;pending.set(id,{fn:fn as ()=>void,delay});return id;}return nativeTimeout(fn,delay);}) as typeof w.setTimeout;
  w.clearTimeout=id=>{if(id===undefined||!pending.delete(id))nativeClear(id);};
  runInContext(leaflet,dom.getInternalVMContext());const L=(w as unknown as {L:typeof import('leaflet')}).L;Object.defineProperty(L.Browser,'svg',{configurable:true,value:true});const originalIcon=L.Marker.prototype.options.icon;
  if(options.leaflet===false)Reflect.deleteProperty(w,'L');
  d.getElementById('travelMapSection')!.classList.remove('hidden-content');const element=d.getElementById('japanMap')!,root=d.getElementById('customPlacesList')!;
  const host=w as unknown as MapControllerWindow & MapEngineWindow;host.JSGTravelView=runtime;host.JSGTravelPanels={mountMapPanels:(root,targets,view,ports)=>bindMapPanels(root,targets,view,ports,runtime.composeMapPanels)};
  host.fetch=(async url=>{requests.push(String(url));return{ok:true,json:async()=>geography};}) as typeof fetch;
  let raw:unknown=options.initial??packet(),controller:TravelMapController|null=null,engine:MapEngineBinding|null=null,custom:CustomPlacesBinding|null=null,cityLive=true,removed=false;
  const state=()=>raw as Source;
  const ports:MapControllerPorts={getState:()=>raw,getExplorer:()=>engine,getCustomView:()=>custom,
    // A read-only city binding port: controller tests exercise geometry, not a
    // fake city UI. Full production ESM tests use the actual city component.
    getCityView:()=>({active:()=>cityLive}),renderCustom(){const source=state();custom=runtime.mountCustomPlaces(root,{language:'en',items:source.customPlaces.map(place=>({id:place.id,name:place.name,note:place.note,status:'want'})),copy:Object.fromEntries(customCopyKeys.map(key=>[key,key]))},{create(){throw Error('No writes');},focus:id=>controller!.focusCustom(id),status(){throw Error('No writes');},delete(){throw Error('No deletes');}});},
    renderCities(){actions.push('cities');engine?.render();},renderRoutes(){actions.push('routes');engine?.render();},
    activateMode(mode){actions.push('mode:'+mode);state().mode=mode;if(mode==='build'){state().activeRouteId='';engine?.renderRoute(false);}else controller?.clearCities();controller?.cancelCustomFocus();engine?.render();},
    setSelectedCity(id){state().selectedCityId=id;},setActiveRoute(id){actions.push('route:'+id);state().activeRouteId=id;},selectBudgetRoute(id){actions.push('budget:'+id);},
    attachExplorer(){const c=controller!;engine=attachTravelMap(c.map,{getState:()=>({...state(),language:'en',filter:'all',statuses:{},cities:state().cities.map(city=>({...city,image:`assets/images/travel/${city.id}-card.webp`,description:'About '+city.name,tags:{en:['City']}})),routes:state().routeIds.map(id=>({id,category:'classic',icon:'',title:id,summary:'Route',days:10,cityIds:id==='golden-10'?['tokyo','kyoto']:['kyoto']}))}),
      getPopupCopy:()=>Object.fromEntries(mapPanelCopyKeys.map(key=>[key,key])),markers:c.cityMarkers,routeLayer:c.routeLayer,chooseRoute:id=>c.activateRoute(id),clearRoute(){state().activeRouteId='';engine!.renderRoute(false);},chooseFilter(){},showCity:id=>c.selectCity(id),setStatus(){throw Error('No writes');},addMarker(){state().adding=true;engine!.render();},cancelMarker(){state().adding=false;engine!.render();},
      getPlaces:id=>(state().places[id]??[]).map((_point,index)=>({name:'Place '+index,description:'Description '+index,rating:5,tags:{en:['Tag']}}))},host);}
  };
  const views:{lat:number;lng:number;zoom:number|undefined}[]=[],observedMaps=new WeakSet<import('leaflet').Map>();
  const create=()=>{act(()=>{controller=createTravelMapController(element,ports,host);});const map=controller?.map;if(map&&!observedMaps.has(map)){observedMaps.add(map);map.on('unload',()=>{removed=true;});const original=map.setView.bind(map);map.setView=(...args)=>{const point=L.latLng(args[0]);views.push({lat:point.lat,lng:point.lng,zoom:args[1]});return original(...args);};}return controller;};
  if(options.create!==false){assert.ok(create());act(()=>assert.equal(controller!.start(),true));}
  t.after(async()=>{act(()=>{controller?.destroy();if(!removed)controller?.map?.remove();runtime.unmountCustomPlaces(root);});await new Promise(setImmediate);assert.deepEqual(errors,[]);assert.equal(w.localStorage.getItem('customJapanPlaces'),'[keep saved places');assert.equal(w.localStorage.getItem('japanPlaceStatuses'),'{keep statuses');w.close();for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  return{w,d,L,dom,element,root,host,ports,actions,requests,scrolls,pending,views,originalIcon,create,get controller(){return controller!;},get engine(){return engine!;},get custom(){return custom!;},get raw(){return state();},setRaw(value:unknown){raw=value;},setCityLive(value:boolean){cityLive=value;},
    do(work:()=>void){act(work);},timer(delay:number){const entry=[...pending].find(([,item])=>item.delay===delay);assert.ok(entry);return entry[1].fn;},run(fn:()=>void){for(const[id,item]of pending)if(item.fn===fn)pending.delete(id);act(fn);}};
}

test('controller snapshots are detached and retain missing attraction coordinates at their original indices',()=>{
  const raw=packet(),next=readMapControllerState(raw)!;assert.ok(next);next.cities[0]!.lat=1;next.routeIds.pop();next.customPlaces[0]!.lng=1;next.places.tokyo![0]!.lat=1;assert.equal(raw.cities[0]!.lat,35.68);assert.equal(raw.routeIds.length,2);assert.equal(raw.customPlaces[0]!.lng,139.8);assert.equal(raw.places.tokyo![0]!.lat,35.71);assert.equal(next.places.tokyo![1],null);
});
test('invalid controller modes, coordinates, flags and bounded collections fail closed',()=>{
  const raw=packet();for(const value of [null,[],{}, {...raw,mode:'edit'},{...raw,adding:1},{...raw,cities:[{...raw.cities[0],lat:NaN}]},{...raw,customPlaces:[{...raw.customPlaces[0],lng:181}]},{...raw,routeIds:Array(51).fill('golden-10')}])assert.equal(readMapControllerState(value),null);
});
test('controller identities and cross references reject duplicates without forbidding compatible arbitrary custom ids',()=>{
  const raw=packet();for(const value of [{...raw,cities:[raw.cities[0],raw.cities[0]]},{...raw,customPlaces:[raw.customPlaces[0],raw.customPlaces[0]]},{...raw,routeIds:['golden-10','golden-10']},{...raw,selectedCityId:'missing'},{...raw,activeRouteId:'missing'}])assert.equal(readMapControllerState(value),null);raw.customPlaces[0]!.id='__proto__';assert.ok(readMapControllerState(raw));
});
test('real Leaflet construction retains map options and uses unique CSS icons without changing its global marker prototype',async t=>{
  const f=fixture(t);await flush();const map=f.controller.map!;for(const[key,value]of Object.entries({minZoom:4,maxZoom:15,zoomSnap:.25,zoomControl:false,scrollWheelZoom:false,maxBoundsViscosity:.8,zoomAnimation:false,fadeAnimation:false}))assert.equal(map.options[key as keyof typeof map.options],value);
  assert.equal(f.L.Marker.prototype.options.icon,f.originalIcon);const icons=[...f.d.querySelectorAll('.tm-point > span')];assert.equal(icons.length,3);assert.equal(new Set(icons).size,3);assert.equal(f.d.querySelector('#japanMap img'),null);assert.equal(f.d.querySelector('.leaflet-tile'),null);assert.equal(map.getZoom(),5);
});
test('repeated controller construction and startup keep the same map, markers, request and React root',async t=>{
  const f=fixture(t);await flush();const c=f.controller,marker=c.customMarkers.kept,tree=f.d.querySelector('[data-travel-react-root]');f.do(()=>{assert.equal(f.create(),c);assert.equal(c.start(),true);});await flush();assert.equal(c.customMarkers.kept,marker);assert.equal(f.requests.length,1);assert.equal(f.d.querySelector('[data-travel-react-root]'),tree);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});
test('no-Leaflet startup retains actual React route panels and canonical route actions without inventing a map',async t=>{
  const f=fixture(t,{leaflet:false});await flush();assert.equal(f.controller.map,null);assert.equal(f.controller.routeLayer,null);assert.equal(f.requests.length,0);f.do(()=>assert.equal(f.controller.activateRoute('golden-10'),true));assert.equal(f.raw.activeRouteId,'golden-10');assert.ok(f.d.querySelector('[data-tm-route]'));assert.equal(f.pending.size,0);
});
test('invalid initial state is rejected before constructor, rendering ports or network effects',t=>{
  const f=fixture(t,{create:false,initial:{...packet(),adding:'bad'}}),before=f.element.innerHTML;assert.equal(f.create(),null);assert.equal(f.element.innerHTML,before);assert.equal(f.d.querySelector('.leaflet-container'),null);assert.deepEqual(f.requests,[]);assert.deepEqual(f.actions,[]);
});
test('foreign documents, detached targets and already-initialized Leaflet containers are not claimed',t=>{
  const f=fixture(t,{create:false}),other=new JSDOM('<section class="map-section"><div></div></section>');assert.equal(createTravelMapController(other.window.document.querySelector('div')!,f.ports,f.host),null);other.window.close();const original=f.element.parentElement!;f.element.remove();assert.equal(f.create(),null);original.append(f.element);const foreign=f.L.map(f.element,{zoomControl:false,attributionControl:false});try{assert.equal(f.create(),null);}finally{foreign.remove();}assert.equal(f.requests.length,0);
});
test('detaching the workspace retires pending focus and cannot revive UI after reinsertion',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.focusCustom('kept'));const late=f.timer(500),section=f.element.closest('.map-section')!;section.remove();await flush();assert.equal(f.controller.active(),false);assert.equal(f.pending.size,0);f.d.querySelector('main')!.append(section);f.run(late);assert.equal(f.controller.focusCustom('kept'),false);assert.equal(f.d.querySelector('.leaflet-popup'),null);
});
test('explicit retirement removes only owned map effects and leaves unrelated layers and stored records alone',async t=>{
  const f=fixture(t);await flush();const unrelated=f.L.circleMarker([34,136]).addTo(f.controller.map!);f.do(()=>f.controller.destroy());assert.equal(f.controller.active(),false);assert.equal(f.controller.map!.hasLayer(unrelated),true);assert.equal(f.controller.cityLayer!.getLayers().length,0);assert.equal(Object.keys(f.controller.customMarkers).length,0);assert.equal(f.raw.customPlaces.length,1);
});
test('bfcache keeps focus work but full navigation cancels every controller callback',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.focusCustom('kept'));const pending=f.timer(500);f.do(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));assert.equal(f.controller.active(),true);assert.equal(f.pending.size,1);f.do(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false})));assert.equal(f.controller.active(),false);assert.equal(f.pending.size,0);f.run(pending);assert.equal(f.d.querySelector('.leaflet-popup'),null);
});
test('selecting a city updates the canonical selection once and focuses its real marker at zoom eleven',async t=>{
  const f=fixture(t);await flush();f.do(()=>assert.equal(f.controller.selectCity('kyoto'),true));assert.equal(f.raw.selectedCityId,'kyoto');assert.equal(f.controller.map!.getZoom(),11);assert.deepEqual(f.views.at(-1),{lat:35.01,lng:135.76,zoom:11});assert.deepEqual(f.actions,['cities']);assert.ok(f.scrolls.includes('cityPlacesSection'));
});
test('clearing city inspection empties attraction geometry without resetting the current viewport',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.selectCity('kyoto'));const center=f.controller.map!.getCenter(),zoom=f.controller.map!.getZoom();f.do(()=>f.controller.clearCity(true));assert.equal(f.raw.selectedCityId,'');assert.equal(f.controller.cityLayer!.getLayers().length,0);assert.equal(f.controller.map!.getZoom(),zoom);assert.ok(f.controller.map!.getCenter().equals(center));assert.ok(f.scrolls.includes('citiesGrid'));
});
test('attraction markers retain source indices and original circle styling while missing coordinates are skipped',async t=>{
  const f=fixture(t);await flush();f.do(()=>assert.equal(f.controller.showPlaces('tokyo'),true));const markers=f.controller.cityLayer!.getLayers() as import('leaflet').CircleMarker[];assert.equal(markers.length,2);assert.deepEqual(Array.from(markers,marker=>(marker.options as {cityPlaceIndex:number}).cityPlaceIndex),[0,2]);for(const marker of markers){assert.equal(marker.options.radius,8);assert.equal(marker.options.fillColor,'#f59e0b');assert.equal(marker.options.color,'#111827');assert.ok(marker.getPopup());}
});
test('attraction focus waits five hundred milliseconds and opens the actual React place popup',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.selectCity('tokyo'));f.do(()=>assert.equal(f.controller.focusPlace('tokyo',2),true));assert.equal(f.controller.map!.getZoom(),11);f.run(f.timer(500));assert.equal(f.controller.map!.getZoom(),15);assert.deepEqual(f.views.at(-1),{lat:35.72,lng:139.82,zoom:15});assert.match(f.d.querySelector('.map-popup')!.textContent!,/Place 2/);
});
test('a newer attraction focus cancels the older callback even if its queued function is invoked late',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.selectCity('tokyo'));f.do(()=>f.controller.focusPlace('tokyo',0));const stale=f.timer(500);f.do(()=>f.controller.focusPlace('tokyo',2));const next=f.timer(500);f.run(stale);assert.equal(f.controller.map!.getZoom(),11);f.run(next);assert.deepEqual(f.views.at(-1),{lat:35.72,lng:139.82,zoom:15});
});
test('changing the selected city prevents an older attraction callback from jumping back',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.selectCity('tokyo'));f.do(()=>f.controller.focusPlace('tokyo',0));const stale=f.timer(500);f.do(()=>f.controller.selectCity('kyoto'));f.run(stale);assert.equal(f.controller.map!.getZoom(),11);assert.deepEqual(f.views.at(-1),{lat:35.01,lng:135.76,zoom:11});
});
test('route mode prevents a delayed attraction callback from reopening its popup',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.selectCity('tokyo'));f.do(()=>f.controller.focusPlace('tokyo',0));const stale=f.timer(500);f.raw.mode='routes';f.run(stale);assert.equal(f.controller.map!.getZoom(),11);
});
test('a retired city binding prevents delayed attraction effects without needing a second city store',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.selectCity('tokyo'));f.do(()=>f.controller.focusPlace('tokyo',0));const stale=f.timer(500);f.setCityLive(false);f.run(stale);assert.equal(f.controller.map!.getZoom(),11);assert.equal(f.controller.selectCity('kyoto'),false);
});
test('custom focus retains its five hundred millisecond delay and opens the saved-place React popup at zoom fourteen',async t=>{
  const f=fixture(t);await flush();f.do(()=>assert.equal(f.controller.focusCustom('kept'),true));assert.equal(f.controller.map!.getZoom(),5);f.run(f.timer(500));assert.equal(f.controller.map!.getZoom(),14);assert.match(f.d.querySelector('.leaflet-popup')!.textContent!,/My saved place/);assert.match(f.d.querySelector('.leaflet-popup')!.textContent!,/Keep note/);
});
test('selecting a city cancels a pending custom-place focus rather than overwriting the new viewport',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.focusCustom('kept'));const stale=f.timer(500);f.do(()=>f.controller.selectCity('kyoto'));f.run(stale);assert.equal(f.controller.map!.getZoom(),11);assert.deepEqual(f.views.at(-1),{lat:35.01,lng:135.76,zoom:11});
});
test('a removed canonical custom place cannot be focused by an older queued callback',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.focusCustom('kept'));const stale=f.timer(500);f.do(()=>{f.controller.removeCustom('kept');f.raw.customPlaces=[];f.ports.renderCustom();});f.run(stale);assert.equal(f.controller.map!.getZoom(),5);assert.equal(f.controller.customMarkers.kept,undefined);assert.equal(f.controller.focusCustom('kept'),false);
});
test('route mode stops custom-place focus even if the saved record still exists',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.focusCustom('kept'));const stale=f.timer(500);f.raw.mode='routes';f.run(stale);assert.equal(f.controller.map!.getZoom(),5);assert.equal(f.d.querySelector('.leaflet-popup'),null);
});
test('retiring the actual custom React cohort rejects pending focus and map editor callbacks',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.focusCustom('kept'));const stale=f.timer(500);f.do(()=>runtime.unmountCustomPlaces(f.root));await flush();f.run(stale);assert.equal(f.controller.active(),false);assert.equal(f.controller.openEditor(35,139),false);assert.equal(f.d.querySelector('#customPlaceNameInput'),null);
});
test('adding the same custom marker twice keeps its real marker and popup identity through a React record refresh',async t=>{
  const f=fixture(t);await flush();const marker=f.controller.customMarkers.kept!,popup=marker.getPopup()!.getContent();f.raw.customPlaces[0]!.name='Updated saved place';f.do(()=>{f.ports.renderCustom();assert.equal(f.controller.addCustom('kept'),true);});assert.equal(f.controller.customMarkers.kept,marker);assert.equal(marker.getPopup()!.getContent(),popup);assert.match((popup as HTMLElement).textContent!,/Updated saved place/);assert.equal(f.raw.customPlaces.length,1);
});
test('map clicks open the actual React editor only in adding mode and closing the popup retires that editor',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.map!.fire('click',{latlng:{lat:35,lng:139}}));assert.equal(f.d.querySelector('#customPlaceNameInput'),null);f.raw.adding=true;f.do(()=>f.controller.map!.fire('click',{latlng:{lat:35,lng:139}}));assert.ok(f.d.querySelector('#customPlaceNameInput'));f.do(()=>f.controller.closePopup());assert.equal(f.d.querySelector('#customPlaceNameInput'),null);assert.equal(f.custom.saveEditor(35,139),false);assert.equal(f.controller.openEditor(NaN,139),false);
});
test('route activation updates canonical mode, route and calculator ports once before the four hundred millisecond redraw',async t=>{
  const f=fixture(t);await flush();f.do(()=>assert.equal(f.controller.activateRoute('golden-10'),true));assert.equal(f.raw.activeRouteId,'golden-10');assert.deepEqual(f.actions,['mode:routes','route:golden-10','budget:golden-10','routes']);assert.ok(f.d.querySelector('.route-map-number-marker'));const timer=f.timer(400);f.run(timer);assert.equal(f.pending.size,0);assert.deepEqual(f.actions,['mode:routes','route:golden-10','budget:golden-10','routes']);
});
test('rapid route changes ignore the older queued redraw and unknown route ids cannot change the canonical model',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.activateRoute('golden-10'));const stale=f.timer(400);f.do(()=>f.controller.activateRoute('kyoto-day'));const next=f.timer(400),before=f.controller.map!.getCenter();f.run(stale);assert.ok(f.controller.map!.getCenter().equals(before));f.run(next);assert.equal(f.raw.activeRouteId,'kyoto-day');assert.equal(f.controller.activateRoute('missing'),false);
});
test('clearing a route or leaving route mode prevents a pending redraw from restoring obsolete geometry',async t=>{
  const f=fixture(t);await flush();f.do(()=>f.controller.activateRoute('golden-10'));const stale=f.timer(400);f.do(()=>{f.controller.cancelRouteFocus();f.raw.activeRouteId='';f.raw.mode='build';f.engine.renderRoute(false);});f.run(stale);assert.equal(f.controller.routeLayer!.getLayers().length,0);assert.equal(f.pending.size,0);
});
test('custom ids cannot mutate object prototypes and invalid or retired public actions create no geometry or writes',async t=>{
  const initial=packet();initial.customPlaces[0]!.id='__proto__';const f=fixture(t,{initial});await flush();assert.equal(Object.getPrototypeOf(f.controller.customMarkers),null);assert.ok(f.controller.customMarkers.__proto__);assert.equal(f.controller.focusPlace('tokyo',-1),false);assert.equal(f.controller.openEditor(91,139),false);assert.equal(f.controller.selectCity('<img>'),false);f.do(()=>f.controller.destroy());assert.equal(f.controller.activateRoute('golden-10'),false);assert.equal(f.controller.addCustom('__proto__'),false);assert.equal(f.pending.size,0);
});
