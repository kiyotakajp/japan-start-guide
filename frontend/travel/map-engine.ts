import type { Map as LeafletMap,Marker,GeoJSON,PathOptions,LayerGroup } from 'leaflet';
import type { FeatureCollection,Feature } from 'geojson';
import type { mountMapFeedback } from './custom-places-binding';
import type { mountMapPanels } from './map-panels-entry';
import type { MapPanelsBinding,MapPanelsView,MapPopupKind } from './map-panels';
import { readEngineState,projectMapEngine } from './map-engine-model';
import type { EngineState } from './map-engine-model';
import { mapEngineCopy,mapSourceLabels } from './map-engine-copy';
import { renderRouteMap } from './route-map';
import type { RouteMapLeaflet } from './route-map';

export interface MapEngineApi {
  getState:()=>unknown;getPopupCopy:()=>unknown;markers:Record<string,Marker>;routeLayer?:LayerGroup|null;
  chooseRoute:(id:string)=>void;clearRoute:()=>void;chooseFilter:(id:string)=>void;showCity:(id:string)=>void;
  setStatus:(id:string,status:'visited'|'want'|'favorite')=>void;addMarker:()=>void;cancelMarker:()=>void;
  getPlaces?:(id:string)=>unknown;showBudget?:(id:string)=>void;showRouteDetails?:(id:string)=>void;
}
export interface MapEngineBinding {active:()=>boolean;render:()=>void;renderRoute:(fit:boolean)=>void;destroy:()=>void;popup:(kind:MapPopupKind,cityId:string,index?:number)=>HTMLElement|null}
export type MapEngineWindow=Window & typeof globalThis & {L?:Pick<typeof import('leaflet'),'geoJSON'> & RouteMapLeaflet;JSGTravelView:{mountMapFeedback:typeof mountMapFeedback};JSGTravelPanels:{mountMapPanels:typeof mountMapPanels}};
const engines=new WeakMap<HTMLElement,{map:LeafletMap|null;binding:MapEngineBinding}>();
const inert:MapEngineBinding=Object.freeze({active:()=>false,render(){},renderRoute(){},destroy(){},popup:()=>null});
/** Leaflet owns geometry and positioning; all visible labels/panels/status are React. */
export function attachTravelMap(map:LeafletMap|null,api:MapEngineApi,win:MapEngineWindow=window as MapEngineWindow):MapEngineBinding {
  const doc=win.document,root=doc.getElementById('customPlacesList'),choices=doc.getElementById('travelMapChoices'),itinerary=doc.getElementById('travelMapItinerary'),status=doc.getElementById('travelMapStatus'),fit=doc.getElementById('travelMapFit');
  const workspace=choices?.closest<HTMLElement>('.travel-map-workspace'),section=workspace?.closest<HTMLElement>('.map-section');
  const toolbar=section?.querySelector<HTMLElement>('.map-toolbar'),banner=doc.getElementById('activeRouteMapPanel'),note=doc.getElementById('travelMapNote'),sources=doc.getElementById('travelMapSourcesTitle'),licence=doc.getElementById('travelMapLicence');
  const targets=[choices,itinerary,status,fit,toolbar,banner,note,sources,licence];
  if(!root || !workspace || !section || !section.contains(root) || targets.some(node=>!node?.isConnected || !section.contains(node)) || !api || !api.markers
    || ['getState','getPopupCopy','chooseRoute','clearRoute','chooseFilter','showCity','setStatus','addMarker','cancelMarker'].some(key=>typeof api[key as keyof MapEngineApi]!=='function') || !win.JSGTravelPanels || !win.JSGTravelView)return inert;
  if(map && (!workspace.contains(map.getContainer()) || map.getContainer().ownerDocument!==doc))return inert;
  if(api.routeLayer && (!map || !map.hasLayer(api.routeLayer)))return inert;
  const previous=engines.get(root);if(previous){if(previous.map===map && previous.binding.active())previous.binding.render();return previous.map===map?previous.binding:inert;}
  const snapshot=()=>{try{return readEngineState(api.getState());}catch{return null;}};
  const initial=snapshot();let initialView:MapPanelsView|null=null;
  try{if(initial)initialView=projectMapEngine(initial,api.getPopupCopy(),id=>api.getPlaces?.(id)||[]);}catch{return inert;}
  if(!initial || !initialView)return inert;
  let seed:{state:EngineState;view:MapPanelsView}|null={state:initial,view:initialView};
  let acceptedState:EngineState|null=null;
  let disposed=false,lastKey='',firstVisible=true,geography:GeoJSON|null=null,panels:MapPanelsBinding|null=null,feedback:ReturnType<typeof mountMapFeedback>=null;
  let request:{controller:AbortController;timeout:number}|null=null,loading=false,failed=false;
  const connected=()=>root.isConnected && root.closest('.map-section')===section && workspace.closest('.map-section')===section && targets.every(node=>node?.isConnected && section.contains(node));
  const live=()=>!disposed && connected() && (panels?.active()??true) && (feedback?.active()??true);
  const motion=()=>!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const fitJapan=()=>{if(!live()||!map)return;map.invalidateSize();map.fitBounds([[25.8,127],[45.5,146]],{padding:[24,34],animate:motion()});};
  const landStyle=(feature?:Feature):PathOptions=>{const dark=doc.documentElement.dataset.theme==='dark',japan=feature?.properties?.name==='Japan';return{fillColor:dark?'#384761':'#fdfdff',color:dark?'#6a7c9f':'#aabbd5',weight:japan?1.1:.55,opacity:japan?0.9:0.5,fillOpacity:japan?1:.6,interactive:false};};
  function renderStatus(state:EngineState|null=snapshot()){
    if(!live()||!state)return;
    const c=mapEngineCopy[state.language],labels=mapSourceLabels[state.language],view={language:state.language,loading,failed,copy:{loading:c.loading,error:c.error,retry:c.retry,fit:c.fit,note:c.note,sources:labels[0],licence:labels[1]}};
    if(feedback)feedback.refresh(view);else feedback=win.JSGTravelView.mountMapFeedback(root!,{status:status!,fit:fit!,note:note!,sources:sources!,licence:licence!},view,{retry:()=>{void loadGeography();},fit:fitJapan});
  }
  async function loadGeography(){
    if(loading||!live()||!map||!win.L)return;
    loading=true;failed=false;renderStatus();
    const controller=new win.AbortController(),current={controller,timeout:win.setTimeout(()=>controller.abort(),15000)};request=current;
    try{
      const response=await win.fetch('/map-assets/geography.json',{credentials:'same-origin',signal:controller.signal});if(!response.ok)throw Error('Geography unavailable');
      const data:unknown=await response.json();
      if(!data||typeof data!=='object'||(data as FeatureCollection).type!=='FeatureCollection'||!Array.isArray((data as FeatureCollection).features)||!(data as FeatureCollection).features.some(feature=>feature?.properties?.name==='Japan'))throw Error('Invalid geography');
      if(!live()||request!==current)return;
      geography=win.L.geoJSON(data as FeatureCollection,{style:landStyle,interactive:false}).addTo(map);geography.bringToBack();
    }catch{if(live()&&request===current)failed=true;}
    finally{win.clearTimeout(current.timeout);if(request===current){request=null;loading=false;if(live())renderStatus();}}
  }
  function updateLabels(){
    if(!live()||!map)return;const state=snapshot();if(!state)return;
    const route=state.routes.find(item=>item.id===state.activeRouteId),active=new Set(route?.cityIds||[]),boxes:{x:number;y:number}[]=[];
    for(const city of state.cities){const marker=api.markers[city.id];if(!marker)continue;
      if(active.has(city.id)){if(map.hasLayer(marker))map.removeLayer(marker);continue;}
      if(!map.hasLayer(marker))marker.addTo(map);marker.setOpacity(route?0.35:1);
      const point=map.latLngToContainerPoint([city.lat,city.lng]),overlap=boxes.some(box=>Math.abs(box.x-point.x)<90&&Math.abs(box.y-point.y)<36);
      marker.closeTooltip();if(!route&&!overlap){marker.openTooltip();boxes.push(point);}
    }
  }
  function focusCity(id:string){
    if(!live()||!map)return;const city=snapshot()?.cities.find(city=>city.id===id);if(!city)return;
    map.setView([city.lat,city.lng],8,{animate:motion()});const marker=api.markers[city.id];if(marker&&map.hasLayer(marker))marker.openPopup();
    if(win.matchMedia?.('(max-width: 760px)').matches)map.getContainer().scrollIntoView({behavior:motion()?'smooth':'auto',block:'center'});
  }
  function render(){
    if(!live())return false;
    const captured=seed;seed=null;const state=captured?.state||snapshot();if(!state)return false;let view;
    try{view=captured?.view||projectMapEngine(state,api.getPopupCopy(),id=>api.getPlaces?.(id)||[]);}catch{return false;}
    if(!view)return false;const key=JSON.stringify(view);if(key===lastKey){acceptedState=state;return true;}
    const accepted=panels?panels.refresh(view):Boolean(panels=win.JSGTravelPanels.mountMapPanels(root!,{choices:choices!,itinerary:itinerary!,toolbar:toolbar!,banner:banner!},view,{
      route:api.chooseRoute,filter:api.chooseFilter,city:focusCity,all:()=>{api.clearRoute();api.chooseFilter('all');fitJapan();},budget:id=>api.showBudget?.(id),details:id=>api.showRouteDetails?.(id),selectCity:api.showCity,setStatus:api.setStatus,add:api.addMarker,cancel:api.cancelMarker,clear:api.clearRoute}));
    if(!accepted || !live())return false;lastKey=key;acceptedState=state;
    for(const city of state.cities){const marker=api.markers[city.id];if(!marker)continue;const label=panels!.tooltip(city.id);if(!label)continue;
      if(marker.getTooltip())marker.setTooltipContent(label);else marker.bindTooltip(label,{permanent:true,direction:'top',offset:[0,-8],className:'tm-city-label'});
    }
    updateLabels();renderStatus(state);return true;
  }
  function resize(){if(!live()||!map||!workspace!.getBoundingClientRect().width)return;map.invalidateSize();if(firstVisible){firstVisible=false;if(!snapshot()?.activeRouteId)fitJapan();}}
  const observer=new win.MutationObserver(()=>{if(live())geography?.setStyle(landStyle);else destroy();});observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const lifetime=new win.MutationObserver(()=>{if(!live())destroy();});lifetime.observe(doc.body,{childList:true,subtree:true});
  const resizeObserver=map&&win.ResizeObserver?new win.ResizeObserver(resize):null;if(map)resizeObserver?.observe(map.getContainer());
  const hide=(event:PageTransitionEvent)=>{if(!event.persisted)destroy();};
  function destroy(){if(disposed)return;disposed=true;request?.controller.abort();if(request)win.clearTimeout(request.timeout);request=null;loading=false;observer.disconnect();lifetime.disconnect();resizeObserver?.disconnect();
    win.removeEventListener('resize',resize);win.removeEventListener('pagehide',hide);map?.off('zoomend moveend',updateLabels);map?.off('unload',destroy);api.routeLayer?.clearLayers();geography?.remove();geography=null;panels?.retire();feedback?.retire();acceptedState=null;}
  const binding:MapEngineBinding={active:live,render,renderRoute(fit){if(render() && acceptedState && map && win.L && api.routeLayer && panels)renderRouteMap(win.L,map,api.routeLayer,acceptedState,panels,fit===true);},destroy,popup:(kind,cityId,index)=>live()?panels?.popup(kind,cityId,index)||null:null};engines.set(root,{map,binding});
  section.classList.add('has-travel-explorer');win.addEventListener('resize',resize);win.addEventListener('pagehide',hide);map?.on('zoomend moveend',updateLabels);map?.on('unload',destroy);
  render();resize();void loadGeography();return binding;
}
