import type { Language } from '../lib/i18n';

type Localized<T> = Record<Language, T>;
export interface CataloguePlace {
  name: string; lat: number; lng: number; rating: number;
  tags: Localized<string[]>; description: Localized<string>;
}
export interface CatalogueCity extends CataloguePlace {
  id: string; seasons: ('spring'|'summer'|'autumn'|'winter')[];
  image: string; crowd: 'high'|'medium'|'low';
}
interface RouteVisualCopy { budget: string; budgetHint: string; flipOpen: string; tips: string; flipBack: string }
export interface TravelCatalogue {
  cities: CatalogueCity[];
  routePlaceGuides: Record<string, Localized<string[]>>;
  cityPlaces: Record<string, CataloguePlace[]>;
  routeCovers: Record<string, string>;
  routeVisualCopy: Localized<RouteVisualCopy>;
  routeCityNames: Record<string, [string, string, string]>;
}

export const catalogueElementId = 'travelCatalogueData';
export const catalogueMaxCharacters = 120_000;
const languages = ['ru','en','jp'] as const;
const visualKeys = ['budget','budgetHint','flipOpen','tips','flipBack'];
const placeKeys = ['name','lat','lng','rating','tags','description'];
const cityKeys = [...placeKeys,'id','seasons','image','crowd'];
const rootKeys = ['cities','routePlaceGuides','cityPlaces','routeCovers','routeVisualCopy','routeCityNames'];
const forbidden = new Set(['__proto__','constructor','prototype']);
const record = (v:unknown):v is Record<string,unknown> => typeof v==='object' && v!==null && !Array.isArray(v);
const text = (v:unknown,max=2048):v is string => typeof v==='string' && v.trim().length>0 && v.length<=max;
const list = (v:unknown,check:(v:unknown)=>boolean,max=100):v is unknown[] => Array.isArray(v) && v.length>0 && v.length<=max && v.every(check);
const exact = (v:Record<string,unknown>,keys:readonly string[]) => Object.keys(v).length===keys.length && keys.every(key=>Object.hasOwn(v,key));
const localized = (v:unknown,check:(v:unknown)=>boolean) => record(v) && exact(v,languages) && languages.every(lang=>check(v[lang]));
const strings = (v:unknown) => list(v,item=>text(item),16);
const id = (v:unknown):v is string => typeof v==='string' && /^[a-z][a-z0-9-]{0,63}$/.test(v) && !forbidden.has(v);
const coordinate = (v:unknown,max:number) => typeof v==='number' && Number.isFinite(v) && Math.abs(v)<=max;
const point = (v:Record<string,unknown>) => text(v.name,160) && coordinate(v.lat,90) && coordinate(v.lng,180) &&
  typeof v.rating==='number' && Number.isInteger(v.rating) && v.rating>=0 && v.rating<=5 && localized(v.tags,strings) && localized(v.description,text);
const place = (v:unknown) => record(v) && exact(v,placeKeys) && point(v);
const city = (v:unknown):v is CatalogueCity => record(v) && exact(v,cityKeys) && point(v) && id(v.id) &&
  list(v.seasons,s=>typeof s==='string' && ['spring','summer','autumn','winter'].includes(s),4) && new Set(v.seasons).size===v.seasons.length &&
  typeof v.image==='string' && /^assets\/images\/travel\/[a-z0-9-]+-card\.webp$/.test(v.image) && typeof v.crowd==='string' && ['high','medium','low'].includes(v.crowd);
function dictionary(v:unknown,keys:readonly string[],check:(value:unknown,key:string)=>boolean):boolean {
  return record(v) && exact(v,keys) && keys.every(key=>id(key) && check(v[key],key));
}
function catalogue(v:unknown,routeIds:readonly string[]):v is TravelCatalogue {
  if(!record(v) || !exact(v,rootKeys) || !list(v.cities,city,50) || !routeIds.length || routeIds.length>50 ||
    !routeIds.every(id) || new Set(routeIds).size!==routeIds.length) return false;
  // A second typed check narrows the full array; validation never clones a catalogue.
  if(!v.cities.every(city)) return false;
  const cityIds=v.cities.map(item=>item.id);
  return new Set(cityIds).size===cityIds.length && dictionary(v.cityPlaces,cityIds,value=>list(value,place)) &&
    dictionary(v.routePlaceGuides,routeIds,value=>localized(value,strings)) &&
    dictionary(v.routeCovers,routeIds,(value,key)=>value===`ready-routes/portrait-v2/${key}.webp`) &&
    localized(v.routeVisualCopy,value=>record(value) && exact(value,visualKeys) && visualKeys.every(key=>text(value[key],160))) &&
    dictionary(v.routeCityNames,cityIds,value=>Array.isArray(value) && value.length===3 && value.every(item=>text(item,160)));
}

/** Shared build/client decoder. No network, DOM writes, preferences or saved records. */
export function decodeTravelCatalogue(source:string,routeIds:readonly string[]):TravelCatalogue {
  if(!source.length || source.length>catalogueMaxCharacters)throw Error('Invalid travel catalogue size');
  let value:unknown;
  try{value=JSON.parse(source);}catch{throw Error('Invalid travel catalogue JSON');}
  if(!catalogue(value,routeIds))throw Error('Invalid travel catalogue data');
  return value;
}
const documents=new WeakMap<Document,{catalogue:TravelCatalogue;routeIds:string[]}>();
/** One canonical, validated catalogue per document, including bfcache restores. */
export function readTravelCatalogue(doc:Document,routeIds:readonly string[]):TravelCatalogue {
  const previous=documents.get(doc);
  if(previous){
    if(routeIds.length!==previous.routeIds.length || routeIds.some((id,index)=>id!==previous.routeIds[index]))throw Error('Conflicting travel catalogue routes');
    return previous.catalogue;
  }
  const nodes=doc.querySelectorAll(`[id="${catalogueElementId}"]`),node=nodes[0];
  if(nodes.length!==1 || node?.tagName!=='SCRIPT' || node.getAttribute('type')!=='application/json' || node.hasAttribute('src'))throw Error('Missing or ambiguous travel catalogue');
  const value=decodeTravelCatalogue(node.textContent ?? '',routeIds);
  documents.set(doc,{catalogue:value,routeIds:[...routeIds]});
  return value;
}
