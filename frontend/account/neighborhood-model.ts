import {neighborhoodCopy,neighborhoodWords} from './neighborhood-copy';

export interface NeighborhoodStation {name:string;query:string;minutes:number;source:string}
export interface NeighborhoodCampus {id:string;city:string;name:string;address:string;source:string;checked:string;stations:readonly NeighborhoodStation[]}
export interface CampusDirectoryEntry {schoolId:string;schoolName:string;campuses:readonly NeighborhoodCampus[]}
export interface NeighborhoodSchool {id:string;name:string;type?:string;[key:string]:unknown}
export interface NeighborhoodCatalogue {
  schoolCities:(school:NeighborhoodSchool)=>readonly string[];
  campusName:(school:NeighborhoodSchool,city:string)=>string;
  campusUrl:(school:NeighborhoodSchool,city:string)=>unknown;
}
export interface NeighborhoodStage {key:'first'|'next';identity:string;schoolId:string;city:string;name:string;official:string|null;campuses:readonly NeighborhoodCampus[]}
export const neighborhoodCategories=Object.freeze({stations:'train stations',supermarket:'supermarkets',pharmacy:'drugstores pharmacies',convenience:'convenience stores',atm:'ATMs',post:'post offices'});
export type NeighborhoodCategory=keyof typeof neighborhoodCategories;
export type CommuteMode='transit'|'walking'|'bicycling';
const record=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};

export function neighborhoodAddress(value:unknown):string {
  if(typeof value!=='string'||value.length>400||/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]|[a-z][a-z\d+.-]*:\/\/|(?:https?:|javascript:|data:|file:|mailto:|www\.)/i.test(value))return '';
  const clean=value.trim().replace(/\s+/g,' ');return clean.length>=6?clean:'';
}
export function neighborhoodHttps(value:unknown):string|null {
  try{if(typeof value!=='string')return null;const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
/** Catalogue identifiers, city and original school name must all agree before
 * a public campus is used. Never infer a location from a city's centre. */
export function createNeighborhoodModel(directory:()=>readonly CampusDirectoryEntry[]){
  function stages(route:unknown,catalog:NeighborhoodCatalogue|null|undefined,schools:readonly NeighborhoodSchool[]):NeighborhoodStage[]{
    const saved=record(route),metadata=record(saved.metadata),goal=metadata.goal;
    if(saved.itemType!=='route'||typeof goal!=='string'||!['study','work','move'].includes(goal)||saved.itemKey!==`personal:${goal}`)return [];
    const answers=record(metadata.answers);if(goal!=='study'&&answers.languagePath!=='school')return [];
    if(!answers.studyPlan||!catalog||!Array.isArray(schools))return [];
    const state=record(answers.studyPlan);
    function make(key:'first'|'next',raw:unknown):NeighborhoodStage|null {
      const value=record(raw),school=schools.find(item=>item.id===value.school);
      if(!school||typeof value.city!=='string'||!catalog!.schoolCities(school).includes(value.city))return null;
      if(key==='next'&&(!['college','university'].includes(school.type??'')||value.type!==school.type))return null;
      const campuses=directory().find(item=>item.schoolId===school.id&&item.schoolName===school.name)?.campuses.filter(item=>item.city===value.city)??[];
      return{key,identity:`${key}:${school.id}:${value.city}`,schoolId:school.id,city:value.city,name:catalog!.campusName(school,value.city),official:neighborhoodHttps(catalog!.campusUrl(school,value.city)),campuses};
    }
    const first=make('first',state);if(!first)return [];
    const continuation=record(state.continuation),next=continuation.enabled===true?make('next',continuation):null;
    return next?[first,next]:[first];
  }
  const maps=(path:string,params:Record<string,string>)=>{const url=new URL(`https://www.google.com/maps/${path}/`);url.search=new URLSearchParams({api:'1',...params}).toString();return url.href.length<=2048?url.href:null;};
  function search(destination:unknown,category:unknown=''){
    const value=neighborhoodAddress(destination);if(!value||typeof category!=='string'||category&&!Object.hasOwn(neighborhoodCategories,category))return null;
    return maps('search',{query:category?`${neighborhoodCategories[category as NeighborhoodCategory]} near ${value}`:value});
  }
  function directions(origin:unknown,destination:unknown,mode:unknown='transit'){
    const start=neighborhoodAddress(origin),end=neighborhoodAddress(destination);if(!start||!end||typeof mode!=='string'||!['transit','walking','bicycling'].includes(mode))return null;
    return maps('dir',{origin:start,destination:end,travelmode:mode});
  }
  return Object.freeze({address:neighborhoodAddress,https:neighborhoodHttps,stages,search,directions,categories:neighborhoodCategories,copy:neighborhoodCopy,words:neighborhoodWords});
}
export type NeighborhoodModel=ReturnType<typeof createNeighborhoodModel>;
