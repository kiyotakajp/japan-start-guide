import {admissionsCopy} from './admissions-copy';
import {validDate} from '../lib/iso-date';
import type {NeighborhoodCatalogue,NeighborhoodSchool} from './neighborhood-model';

export const admissionStages=Object.freeze(['choosing','contacted','conditions','submitted','response'] as const);
export type AdmissionStage=typeof admissionStages[number];
export type InstitutionType='language'|'college'|'university';
export interface AdmissionDetails {
  schoolName:string;city:string;program:string;schoolUrl:string;stage:AdmissionStage;
  deadlineDate:string|null;deadlineSource:string;nextAction:string;nextActionDate:string|null;notes:string;
}
export interface AdmissionCard {id:string;details:AdmissionDetails;version:number;createdAt?:unknown;updatedAt?:unknown}
export interface AdmissionChoice {key:string;type:InstitutionType;schoolName:string;city:string;schoolUrl:string}
export interface AdmissionSource {id?:unknown;itemType?:unknown;itemKey?:unknown;title?:unknown;metadata?:unknown;personalNote?:unknown;progressStatus?:unknown}
export type SuggestedStages=(item:AdmissionSource,catalogue:NeighborhoodCatalogue|null|undefined,schools:readonly NeighborhoodSchool[])=>readonly {name:string;city:string;official:unknown}[];
const record=(value:unknown):Record<string,unknown>=>{if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid application response');return value as Record<string,unknown>;};
export function admissionHttps(value:unknown):string {
  try{if(typeof value!=='string')return '';const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&url.href.length<=2048?url.href:'';}catch{return '';}
}
export const blankAdmission=():AdmissionDetails=>({schoolName:'',city:'',program:'',schoolUrl:'',stage:'choosing',deadlineDate:null,deadlineSource:'',nextAction:'',nextActionDate:null,notes:''});
const textLimits={schoolName:180,city:120,program:180,schoolUrl:2048,deadlineSource:300,nextAction:240,notes:2000} as const;
const isStage=(value:unknown):value is AdmissionStage=>typeof value==='string'&&admissionStages.some(stage=>stage===value);
export function readAdmissionDetails(value:unknown):AdmissionDetails {
  const raw=record(value);
  for(const[key,max]of Object.entries(textLimits))if(typeof raw[key]!=='string'||raw[key].length>max)throw Error('Invalid application text');
  if(!String(raw.schoolName).trim()||!isStage(raw.stage)||raw.schoolUrl!==''&&!admissionHttps(raw.schoolUrl))throw Error('Invalid application fields');
  for(const key of ['deadlineDate','nextActionDate'])if(raw[key]!==null&&!validDate(raw[key]))throw Error('Invalid application date');
  if(raw.deadlineDate&&!String(raw.deadlineSource).trim()||raw.nextActionDate&&!String(raw.nextAction).trim())throw Error('Unconfirmed application date');
  return{schoolName:raw.schoolName as string,city:raw.city as string,program:raw.program as string,schoolUrl:raw.schoolUrl as string,stage:raw.stage,
    deadlineDate:raw.deadlineDate as string|null,deadlineSource:raw.deadlineSource as string,nextAction:raw.nextAction as string,nextActionDate:raw.nextActionDate as string|null,notes:raw.notes as string};
}
export function readAdmissionCard(value:unknown):AdmissionCard {
  const raw=record(value);if(typeof raw.id!=='string'||!raw.id||raw.id.length>128||typeof raw.version!=='number'||!Number.isSafeInteger(raw.version)||raw.version<0||raw.version>2147483647)throw Error('Invalid application identity');
  return{id:raw.id,version:raw.version,details:readAdmissionDetails(raw.details),...(Object.hasOwn(raw,'createdAt')?{createdAt:raw.createdAt}:{}),...(Object.hasOwn(raw,'updatedAt')?{updatedAt:raw.updatedAt}:{})};
}
export function readAdmissionList(value:unknown):AdmissionCard[]{
  const rows=record(value).admissions;if(!Array.isArray(rows)||rows.length>100)throw Error('Invalid applications list');
  const ids=new Set<string>();return rows.map(value=>{const card=readAdmissionCard(value);if(ids.has(card.id))throw Error('Duplicate application identity');ids.add(card.id);return card;});
}
/** Verify acknowledgements against the existing server's text-normalization
 * contract. Never normalize the live draft or write values on its behalf. */
export function confirmedAdmission(details:AdmissionDetails,reply:AdmissionDetails):boolean {
  const clean=(value:string)=>value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim();
  const normalized={...details};for(const key of ['schoolName','city','program','deadlineSource','nextAction','notes'] as const)normalized[key]=clean(details[key]);
  return(Object.keys(blankAdmission()) as (keyof AdmissionDetails)[]).every(key=>normalized[key]===reply[key]);
}
/** Read-only projections of the retained catalogue and saved school choices. */
export function createAdmissionsModel(routeStages:SuggestedStages){
  function catalogue(catalog:NeighborhoodCatalogue|null|undefined,schools:readonly NeighborhoodSchool[]):AdmissionChoice[]{
    if(!catalog?.schoolCities||!catalog.campusName||!catalog.campusUrl||!Array.isArray(schools))return [];
    const found:AdmissionChoice[]=[],seen=new Set<string>();
    for(const school of schools){if(!['language','college','university'].includes(school.type??''))continue;
      for(const city of catalog.schoolCities(school)){const key=JSON.stringify([school.id,city]);if(seen.has(key))continue;seen.add(key);found.push({key,type:school.type as InstitutionType,schoolName:catalog.campusName(school,city),city,schoolUrl:admissionHttps(catalog.campusUrl(school,city))});}
    }
    return found.sort((a,b)=>a.schoolName.localeCompare(b.schoolName,'en')||a.city.localeCompare(b.city,'en'));
  }
  function suggestions(saved:readonly AdmissionSource[],catalog:NeighborhoodCatalogue|null|undefined,schools:readonly NeighborhoodSchool[]):AdmissionDetails[]{
    const found:AdmissionDetails[]=[],seen=new Set<string>();
    const add=(value:{schoolName:string;city:string;schoolUrl:unknown})=>{const key=`${value.schoolName}\n${value.city}`;if(!value.schoolName||seen.has(key))return;seen.add(key);found.push({...blankAdmission(),...value,schoolUrl:admissionHttps(value.schoolUrl)});};
    for(const item of saved){for(const stage of routeStages(item,catalog,schools))add({schoolName:stage.name,city:stage.city,schoolUrl:stage.official});
      if(item.itemType==='school'){const metadata=item.metadata&&typeof item.metadata==='object'?item.metadata as Record<string,unknown>:{};add({schoolName:String(item.title||'').slice(0,180),city:String(metadata.city||'').slice(0,120),schoolUrl:metadata.url});}
    }
    return found;
  }
  const match=(card:AdmissionCard,query:string,stage:string)=>(!stage||card.details.stage===stage)&&[card.details.schoolName,card.details.city,card.details.program,card.details.notes,card.details.nextAction].join(' ').toLocaleLowerCase().replace(/ё/g,'е').includes(query.trim().toLocaleLowerCase().replace(/ё/g,'е'));
  return Object.freeze({stages:admissionStages,copy:admissionsCopy,https:admissionHttps,blank:blankAdmission,catalogue,suggestions,match,readCard:readAdmissionCard,readList:readAdmissionList,confirmed:confirmedAdmission});
}
export type AdmissionsModel=ReturnType<typeof createAdmissionsModel>;
