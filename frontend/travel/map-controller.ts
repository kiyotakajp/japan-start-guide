import type { Map as LeafletMap,Marker,LayerGroup,Popup,LeafletMouseEvent,CircleMarkerOptions,CircleMarker } from 'leaflet';
import type { MapEngineBinding } from './map-engine';
import type { CustomPlacesBinding } from './custom-places-binding';
import { isPlaceCoordinates } from './custom-places';
import { readMapControllerState } from './map-controller-model';

type Leaflet=Pick<typeof import('leaflet'),'map'|'control'|'divIcon'|'layerGroup'|'marker'|'circleMarker'|'popup'>;
export type MapControllerWindow=Window & typeof globalThis & {L?:Leaflet};
export interface MapControllerPorts {
  getState:()=>unknown;getExplorer:()=>MapEngineBinding|null;getCustomView:()=>CustomPlacesBinding|null;getCityView:()=>{active:()=>boolean}|null;
  renderCustom:()=>void;renderCities:()=>void;attachExplorer:()=>void;renderRoutes:()=>void;
  activateMode:(mode:'build'|'routes',options:{scroll:false})=>void;setSelectedCity:(id:string)=>void;setActiveRoute:(id:string)=>void;selectBudgetRoute:(id:string)=>void;
}
export interface TravelMapController {
  readonly map:LeafletMap|null;readonly routeLayer:LayerGroup|null;readonly cityLayer:LayerGroup|null;
  readonly cityMarkers:Record<string,Marker>;readonly customMarkers:Record<string,Marker>;
  active:()=>boolean;start:()=>boolean;destroy:()=>void;invalidate:()=>void;closePopup:()=>void;
  clearCities:()=>void;showPlaces:(cityId:unknown)=>boolean;selectCity:(cityId:unknown)=>boolean;clearCity:(back:unknown)=>boolean;
  refreshPopups:()=>void;openEditor:(lat:unknown,lng:unknown)=>boolean;addCustom:(id:unknown)=>boolean;removeCustom:(id:unknown)=>void;
  openCustom:(id:unknown)=>void;openCity:(id:unknown)=>void;focusCustom:(id:unknown)=>boolean;focusPlace:(id:unknown,index:unknown)=>boolean;
  cancelCustomFocus:()=>void;cancelRouteFocus:()=>void;activateRoute:(id:unknown)=>boolean;
}
const controllers=new WeakMap<HTMLElement,TravelMapController>();
/** Leaflet effect owner. Visible content comes from the existing React bindings. */
export function createTravelMapController(element:HTMLElement,ports:MapControllerPorts,win:MapControllerWindow=window as MapControllerWindow):TravelMapController|null {
  const previous=controllers.get(element);if(previous)return previous;
  const doc=win.document,section=element.closest<HTMLElement>('.map-section');
  if(element.ownerDocument!==doc||!element.isConnected||!section||'_leaflet_id' in element||!ports||['getState','getExplorer','getCustomView','getCityView','renderCustom','renderCities','attachExplorer','renderRoutes','activateMode','setSelectedCity','setActiveRoute','selectBudgetRoute'].some(key=>typeof ports[key as keyof MapControllerPorts]!=='function'))return null;
  const snapshot=()=>{try{return readMapControllerState(ports.getState());}catch{return null;}};
  const initial=snapshot();if(!initial)return null;
  let disposed=false,started=false;
  const live=()=>!disposed&&element.isConnected&&element.closest('.map-section')===section&&(!started||!ports.getExplorer()||ports.getExplorer()!.active());
  const L=win.L,reduce=()=>win.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
  const map=L?L.map(element,{attributionControl:false,minZoom:4,maxZoom:15,zoomSnap:.25,zoomControl:false,scrollWheelZoom:false,maxBounds:[[20,117],[50,154]],maxBoundsViscosity:.8,zoomAnimation:!reduce(),fadeAnimation:!reduce()}).setView([37.5,137.5],5):null;
  if(map)L!.control.zoom({position:'bottomright'}).addTo(map);
  const routeLayer=map?L!.layerGroup().addTo(map):null,cityLayer=map?L!.layerGroup().addTo(map):null;
  const cityMarkers:Record<string,Marker>=Object.create(null),customMarkers:Record<string,Marker>=Object.create(null),placeMarkers=new Map<number,CircleMarker>();
  const pointIcon=()=>L!.divIcon({className:'tm-point',html:doc.createElement('span'),iconSize:[30,30],iconAnchor:[15,15]});
  if(map)for(const city of initial.cities)cityMarkers[city.id]=L!.marker([city.lat,city.lng],{icon:pointIcon(),title:city.name,alt:city.name}).addTo(map);
  type Timer='city'|'custom'|'route';const timers=new Map<Timer,number>(),editors=new Map<HTMLElement,{popup:Popup;view:CustomPlacesBinding}>();
  const cancel=(key:Timer)=>{const timer=timers.get(key);if(timer!==undefined)win.clearTimeout(timer);timers.delete(key);};
  const schedule=(key:Timer,delay:number,work:()=>void)=>{cancel(key);const timer=win.setTimeout(()=>{if(timers.get(key)!==timer)return;timers.delete(key);if(live())work();},delay);timers.set(key,timer);};
  const scroll=(id:string,motion:'smooth'|'auto')=>{const matches=doc.querySelectorAll<HTMLElement>(`#${id}`);if(matches.length===1)matches[0]!.scrollIntoView?.({behavior:motion,block:'start'});};
  const scrollMap=()=>section.scrollIntoView?.({behavior:'smooth',block:'start'});
  function clearCities(){cancel('city');cityLayer?.clearLayers();placeMarkers.clear();}
  function refreshPopups(){
    if(!live())return;const state=snapshot();if(!state)return;const explorer=ports.getExplorer();explorer?.render();
    for(const city of state.cities){const marker=cityMarkers[city.id],popup=explorer?.popup('city',city.id);if(marker&&popup&&marker.getPopup()?.getContent()!==popup)marker.bindPopup(popup);}
  }
  function showPlaces(id:unknown):boolean {
    if(!live()||!map||!cityLayer||typeof id!=='string')return false;const state=snapshot();if(!state?.cities.some(city=>city.id===id))return false;
    clearCities();const explorer=ports.getExplorer();explorer?.render();
    state.places[id]!.forEach((point,index)=>{if(!point)return;const options:CircleMarkerOptions&{cityPlaceIndex:number}={radius:8,color:'#111827',fillColor:'#f59e0b',fillOpacity:.9,weight:2,cityPlaceIndex:index};
      const marker=L!.circleMarker([point.lat,point.lng],options),popup=explorer?.popup('place',id,index);if(popup)marker.bindPopup(popup);marker.addTo(cityLayer);placeMarkers.set(index,marker);});return true;
  }
  function openEditor(lat:unknown,lng:unknown):boolean {
    if(!live()||!map||typeof lat!=='number'||typeof lng!=='number'||!isPlaceCoordinates({lat,lng}))return false;
    ports.renderCustom();const view=ports.getCustomView();if(!view?.active())return false;
    const target=doc.createElement('div');if(!view.openEditor(target, { lat, lng }))return false;
    const popup=L!.popup().setLatLng([lat,lng]).setContent(target);editors.set(target,{popup,view});
    popup.on('remove',()=>{editors.delete(target);view.closeEditor(target);});popup.openOn(map);return true;
  }
  function addCustom(id:unknown):boolean {
    if(!live()||!map||typeof id!=='string')return false;const place=snapshot()?.customPlaces.find(place=>place.id===id);if(!place)return false;
    const existing=customMarkers[id],popup=ports.getCustomView()?.popup(id);
    if(existing){existing.setLatLng([place.lat,place.lng]);if(popup&&existing.getPopup()?.getContent()!==popup)existing.bindPopup(popup);return true;}
    const marker=L!.marker([place.lat,place.lng],{icon:pointIcon()}).addTo(map);if(popup)marker.bindPopup(popup);customMarkers[id]=marker;return true;
  }
  const click=(event:LeafletMouseEvent)=>{if(live()&&snapshot()?.adding)openEditor(event.latlng.lat,event.latlng.lng);};
  function destroy(){
    if(disposed)return;disposed=true;for(const key of ['city','custom','route'] as const)cancel(key);observer.disconnect();win.removeEventListener('pagehide',hide);map?.off('click',click);map?.off('unload',destroy);
    for(const [target,{popup,view}]of editors){popup.remove();view.closeEditor(target);}editors.clear();ports.getExplorer()?.destroy();clearCities();routeLayer?.clearLayers();
    // The map is shared with the engine and external library consumers. Retire
    // only our effects/layers; the host remains responsible for Leaflet.remove.
    for(const markers of [cityMarkers,customMarkers])for(const id of Object.keys(markers)){markers[id]!.remove();delete markers[id];}
  }
  const observer=new win.MutationObserver(()=>{if(!live())destroy();});observer.observe(doc.body,{childList:true,subtree:true});
  const hide=(event:PageTransitionEvent)=>{if(!event.persisted)destroy();};win.addEventListener('pagehide',hide);map?.on('unload',destroy);
  const controller:TravelMapController={map,routeLayer,cityLayer,cityMarkers,customMarkers,active:live,destroy,
    start(){if(started)return live();if(!live())return false;started=true;if(!map)win.console.log('Leaflet не загрузился. Проверь интернет или ссылку leaflet.js');ports.renderCustom();
      for(const place of initial.customPlaces)addCustom(place.id);map?.on('click',click);ports.attachExplorer();if(map){refreshPopups();ports.renderCustom();ports.getExplorer()?.renderRoute(false);}return live();},
    invalidate(){if(live())map?.invalidateSize();},closePopup(){if(live())map?.closePopup();},
    clearCities(){if(live())clearCities();},showPlaces,refreshPopups,openEditor,addCustom,
    selectCity(id){if(!live()||typeof id!=='string'||!ports.getCityView()?.active())return false;const state=snapshot(),city=state?.cities.find(city=>city.id===id);if(!city)return false;
      cancel('custom');if(state!.mode!=='build')ports.activateMode('build',{scroll:false});if(!live())return false;ports.setSelectedCity(id);ports.renderCities();showPlaces(id);scroll('cityPlacesSection',reduce()?'auto':'smooth');map?.setView([city.lat,city.lng],11);cityMarkers[id]?.openPopup();return true;},
    clearCity(back){if(!live()||!ports.getCityView()?.active())return false;cancel('custom');ports.setSelectedCity('');ports.renderCities();clearCities();if(back)scroll('citiesGrid',reduce()?'auto':'smooth');return true;},
    removeCustom(id){if(!live()||typeof id!=='string')return;cancel('custom');customMarkers[id]?.remove();delete customMarkers[id];},
    openCustom(id){if(live()&&typeof id==='string'&&ports.getCustomView()?.active()&&snapshot()?.customPlaces.some(place=>place.id===id))customMarkers[id]?.openPopup();},
    openCity(id){if(live()&&typeof id==='string'&&snapshot()?.cities.some(city=>city.id===id))cityMarkers[id]?.openPopup();},
    cancelCustomFocus(){cancel('custom');},cancelRouteFocus(){cancel('route');},
    focusCustom(id){if(!live()||!map||typeof id!=='string'||!snapshot()?.customPlaces.some(place=>place.id===id))return false;cancel('custom');cancel('city');scrollMap();
      schedule('custom',500,()=>{const state=snapshot(),place=state?.customPlaces.find(place=>place.id===id);if(!place||state!.mode==='routes'||!ports.getCustomView()?.active())return;map.invalidateSize();map.setView([place.lat,place.lng],14);customMarkers[id]?.openPopup();});return true;},
    focusPlace(id,index){cancel('custom');if(!live()||!map||typeof id!=='string'||typeof index!=='number'||!Number.isInteger(index)||index<0)return false;const state=snapshot(),point=state?.places[id]?.[index];if(!point||state!.selectedCityId!==id)return false;
      scrollMap();showPlaces(id);schedule('city',500,()=>{const state=snapshot(),point=state?.places[id]?.[index];if(!point||state!.selectedCityId!==id||state!.mode!=='build'||!ports.getCityView()?.active())return;map.invalidateSize();map.setView([point.lat,point.lng],15);placeMarkers.get(index)?.openPopup();});return true;},
    activateRoute(id){if(!live()||typeof id!=='string'||!snapshot()?.routeIds.includes(id))return false;cancel('route');ports.activateMode('routes',{scroll:false});if(!live())return false;ports.setActiveRoute(id);ports.selectBudgetRoute(id);ports.getExplorer()?.renderRoute(true);ports.renderRoutes();scrollMap();
      if(map)schedule('route',400,()=>{const state=snapshot();if(state?.activeRouteId!==id||state.mode!=='routes')return;map.invalidateSize();ports.getExplorer()?.renderRoute(true);});return true;}
  };
  controllers.set(element,controller);return controller;
}
