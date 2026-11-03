import { record,list,text } from './projection';
import { isPlaceCoordinates } from './custom-places';
import type { PlaceCoordinates } from './custom-places';

export interface ControllerCity extends PlaceCoordinates {id:string;name:string}
export interface ControllerPlace extends PlaceCoordinates {id:string}
export interface MapControllerState {
  cities:ControllerCity[];customPlaces:ControllerPlace[];places:Record<string,(PlaceCoordinates|null)[]>;
  routeIds:string[];selectedCityId:string;activeRouteId:string;mode:''|'build'|'routes';adding:boolean;
}
const identity=(value:unknown)=>{const id=text(value,80);if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))throw Error('Invalid map identity');return id;};
function coordinates(value:unknown):PlaceCoordinates {
  const item=record(value);if(typeof item.lat!=='number'||typeof item.lng!=='number'||!isPlaceCoordinates({lat:item.lat,lng:item.lng}))throw Error('Invalid map point');return{lat:item.lat,lng:item.lng};
}
/** Detached geometry/selection projection; canonical records and persistence stay in the host. */
export function readMapControllerState(value:unknown):MapControllerState|null {
  try {
    const s=record(value);if(typeof s.adding!=='boolean'||(s.mode!==''&&s.mode!=='build'&&s.mode!=='routes'))return null;
    const cities=list(s.cities,value=>{const city=record(value);return{id:identity(city.id),name:text(city.name,500),...coordinates(city)};},30);
    const customPlaces=list(s.customPlaces,value=>{const place=record(value),id=text(place.id,1000);if(!id)throw Error('Missing place identity');return{id,...coordinates(place)};},2000);
    const routeIds=list(s.routeIds,identity,50),selectedCityId=text(s.selectedCityId,80),activeRouteId=text(s.activeRouteId,80);
    if([cities.map(city=>city.id),customPlaces.map(place=>place.id),routeIds].some(ids=>new Set(ids).size!==ids.length)
      ||(selectedCityId&&!cities.some(city=>city.id===selectedCityId))||(activeRouteId&&!routeIds.includes(activeRouteId)))return null;
    const rawPlaces=record(s.places),places:MapControllerState['places']=Object.create(null);
    for(const city of cities)places[city.id]=list(rawPlaces[city.id]??[],value=>{try{const point=coordinates(value);return point.lat&&point.lng?point:null;}catch{return null;}},80);
    return{cities,customPlaces,routeIds,places,selectedCityId,activeRouteId,mode:s.mode,adding:s.adding};
  }catch{return null;}
}
