import type { Language } from '../lib/i18n';
import type { MapPanelsView } from './map-panels';
import { readMapPanels } from './map-panels';
import { mapEngineCopy,mapCityNames } from './map-engine-copy';
import { record,list,text } from './projection';
import { isRouteFilter } from './ready-routes';

type Localized=string|Partial<Record<Language,string>>;
export interface EngineCity {id:string;name:string;lat:number;lng:number;image:string;description:Localized;tags:Partial<Record<Language,string[]>>}
export interface EngineRoute {id:string;category:string;icon:string;title:Localized;summary:Localized;days:number;cityIds:string[]}
export interface EngineState {language:Language;cities:EngineCity[];routes:EngineRoute[];activeRouteId:string;filter:MapPanelsView['filter'];mode:MapPanelsView['mode'];adding:boolean;statuses:Record<string,unknown>}
const id=(value:unknown)=>{const result=text(value,80);if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result))throw Error('Invalid map identity');return result;};
function localized(value:unknown):Localized {
  if(typeof value==='string')return text(value);
  const source=record(value),result:Partial<Record<Language,string>>={};
  for(const language of ['ru','en','jp'] as const)if(source[language]!==undefined)result[language]=text(source[language]);return result;
}
function tags(value:unknown):EngineCity['tags'] {const source=record(value),result:EngineCity['tags']={};for(const language of ['ru','en','jp'] as const)if(source[language]!==undefined)result[language]=list(source[language],value=>text(value,500),30);return result;}
export function readEngineState(value:unknown):EngineState|null {
  try{
    const s=record(value);if(!isRouteFilter(s.filter) || (s.mode!=='' && s.mode!=='build' && s.mode!=='routes') || typeof s.adding!=='boolean')return null;
    const cities=list(s.cities,value=>{const c=record(value);if(typeof c.lat!=='number'||!Number.isFinite(c.lat)||Math.abs(c.lat)>90||typeof c.lng!=='number'||!Number.isFinite(c.lng)||Math.abs(c.lng)>180)throw Error('Invalid map coordinate');
      return{id:id(c.id),name:text(c.name,500),lat:c.lat,lng:c.lng,image:text(c.image,250),description:localized(c.description),tags:tags(c.tags)};},30);
    const routes=list(s.routes,value=>{const r=record(value);if(typeof r.days!=='number'||!Number.isInteger(r.days)||r.days<1||r.days>60)throw Error('Invalid map route duration');
      return{id:id(r.id),category:text(r.category,80),icon:r.icon?text(r.icon,32):'',title:localized(r.title),summary:localized(r.summary),days:r.days,cityIds:list(r.cityIds,id,30).filter(value=>cities.some(city=>city.id===value))};},50);
    if(new Set(cities.map(city=>city.id)).size!==cities.length || new Set(routes.map(route=>route.id)).size!==routes.length)return null;
    const activeRouteId=text(s.activeRouteId,80);if(activeRouteId && !routes.some(route=>route.id===activeRouteId))return null;
    return{cities,routes,activeRouteId,language:s.language==='en'||s.language==='jp'?s.language:'ru',filter:s.filter,mode:s.mode as EngineState['mode'],adding:s.adding,statuses:s.statuses?{...record(s.statuses)}:{}};
  }catch{return null;}
}
export const engineText=(value:Localized,language:Language)=>typeof value==='string'?value:value[language]||value.ru||'';
export function engineCityName(city:EngineCity,language:Language):string {const name=mapCityNames[city.id as keyof typeof mapCityNames];return language==='en'?city.name:name?.[language==='jp'?1:0]||city.name;}
export function projectMapEngine(state:EngineState,popup:unknown,getPlaces:(id:string)=>unknown):MapPanelsView|null {
  try{
    const c=mapEngineCopy[state.language],plural:Record<string,string>={one:'остановка',few:'остановки',many:'остановок',other:'остановки'};
    const count=(n:number)=>state.language==='ru'?`${n} ${plural[new Intl.PluralRules('ru').select(n)]}`:`${n} ${c.stops}`;
    return readMapPanels({...state,copy:{...c,...record(popup)},filters:Object.entries(c.categories).map(([id,label])=>({id,label})),
      routes: state.routes.map(route=>({...route,title:engineText(route.title,state.language),summary:engineText(route.summary,state.language),meta:`${route.days} ${c.days} · ${count(route.cityIds.length)}`})),
      cities: state.cities.map(city=>({...city,name:engineCityName(city,state.language),popupName:city.name,status:['visited','want','favorite'].some(value=>value===state.statuses[city.id])?state.statuses[city.id]:'none',description:engineText(city.description,state.language),tags:city.tags[state.language]||city.tags.ru||[],
        places:list(getPlaces(city.id),value=>{const p=record(value);return{name:text(p.name,500),description:engineText(localized(p.description),state.language),rating:p.rating,tags:tags(p.tags)[state.language]||tags(p.tags).ru||[]};},80) }))});
  }catch{return null;}
}
