import type { Map,LayerGroup,LatLngTuple } from 'leaflet';
import type { EngineState } from './map-engine-model';
import { engineCityName } from './map-engine-model';
import type { MapPanelsBinding } from './map-panels';

export type RouteMapLeaflet=Pick<typeof import('leaflet'),'divIcon'|'marker'|'polyline'|'latLngBounds'>;
/** A dedicated route layer is an effect port, never a second route/places store. */
export function renderRouteMap(L:RouteMapLeaflet,map:Map,layer:LayerGroup,state:EngineState,panels:MapPanelsBinding,fit:boolean):boolean {
  if(!panels.active())return false;
  const route=state.routes.find(route=>route.id===state.activeRouteId);
  if(!route){layer.clearLayers();return true;}
  const stops=route.cityIds.map(id=>state.cities.find(city=>city.id===id)!);
  // Obtain all React boundary hosts before altering the last good geometry.
  const hosts=stops.map(city=>({badge:panels.badge(city.id),label:panels.tooltip(city.id),popup:panels.popup('route',city.id)}));
  if(hosts.some(host=>!host.badge||!host.label||!host.popup)||!panels.active())return false;
  const coordinates:LatLngTuple[]=stops.map(city=>[city.lat,city.lng]);
  layer.clearLayers();
  if(coordinates.length>1)L.polyline(coordinates,{color:'#8076e8',weight:4,opacity:0.88,dashArray:'10 8',lineCap:'round',lineJoin:'round'}).addTo(layer);
  stops.forEach((city,index)=>{
    const host=hosts[index]!,label=engineCityName(city,state.language),caption=`${index+1}. ${label}`;
    const icon=L.divIcon({className:'route-map-number-marker',html:host.badge!,iconSize:[34,34],iconAnchor:[17,17]});
    L.marker([city.lat,city.lng],{icon,title:caption,alt:caption,zIndexOffset:900})
      .bindTooltip(host.label!,{permanent:map.getZoom()>=6,direction:city.id==='osaka'?'left':city.id==='nara'?'bottom':'top',offset:[0,-8],className:'tm-city-label'})
      .bindPopup(host.popup!).addTo(layer);
  });
  if(fit&&coordinates.length>1)map.fitBounds(L.latLngBounds(coordinates),{padding:[36,36],maxZoom:7});
  else if(fit&&coordinates[0])map.setView(coordinates[0],10);
  return true;
}
