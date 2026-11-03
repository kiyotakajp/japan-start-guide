/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as React from 'react';
import type { createElement } from 'react';
import type { createPortal } from 'react-dom';
import type { MapPanelsPresentation } from './map-panels';
import { placeStatuses } from './custom-places';
import { cityStars } from './cities';

export function renderMapPopups(React:{createElement:typeof createElement},portal:typeof createPortal,state:MapPanelsPresentation):React.ReactPortal[] {
  const {view:v,popups,popupAction:act}=state,c=v.copy,route=v.routes.find(route=>route.id===v.activeRouteId);
  const labels={visited:c.popupVisited,want:c.popupWant,favorite:c.popupFavorite,none:c.popupNone};
  const buttons={visited:c.popupButtonVisited,want:c.popupButtonWant,favorite:c.popupButtonFavorite};
  return [...popups].flatMap(([key,popup])=>{
    const city=v.cities.find(city=>city.id===popup.cityId);if(!city)return [];
    if(popup.kind==='place'){
      const place=city.places[popup.index];return place?[portal(<div className="map-popup"><h3>{place.name}</h3><p>{place.description}</p>
        <div className="rating">{cityStars(place.rating)}</div><div className="place-tags">{place.tags.map((tag,index)=><span key={index}>{tag}</span>)}</div></div>,popup.target,key)]:[];
    }
    if(popup.kind==='route'){
      const index=route?.cityIds.indexOf(city.id)??-1;if(index<0)return [];
      return [portal(<div className="map-popup route-map-popup"><span className="map-status">{c.popupActive}</span><h3>{index+1}. {city.popupName}</h3><p>{city.description}</p>
        <button type="button" data-travel-action="select-city" data-city-id={city.id} onClick={e=>act('select',popup,e.currentTarget)}>{c.popupSelect}</button></div>,popup.target,key)];
    }
    return [portal(<div className="map-popup"><h3>{city.popupName}</h3><p>{city.description}</p><span className="map-status">{labels[city.status]}</span><div className="map-popup-buttons">
      <button type="button" data-travel-action="select-city" data-city-id={city.id} onClick={e=>act('select',popup,e.currentTarget)}>{c.popupSelect}</button>
      {placeStatuses.map(status=><button key={status} type="button" data-travel-action="set-city-status" data-city-id={city.id} data-status={status}
        onClick={e=>act(status,popup,e.currentTarget)}>{buttons[status]}</button>)}</div></div>,popup.target,key)];
  });
}
