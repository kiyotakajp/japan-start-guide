import type {Language} from './languages';
import type {WorkPreferences} from '../work/regions';
import type {StudyFieldSchool} from './study-fields-data';
import type {HousingDataApi} from '../housing/model';
import {careerCopy} from './study-career-copy';
export const careerTargets=['undecided','company','ssw','transfer','hsp'] as const;
export type CareerTarget=typeof careerTargets[number];
export interface CareerState {version:1;enabled:boolean;workTarget:CareerTarget;workSector:string;city:string;regions:WorkPreferences}
export interface CareerFirst {[key:string]:unknown;confirmed?:unknown;school?:unknown;city?:string;continuation?:{[key:string]:unknown;enabled?:unknown}|null}
export interface CareerAnswers {[key:string]:unknown;goal?:string;careerPlan?:unknown;studyPlan?:CareerFirst;education?:string;japanese?:string;companions?:string}
export interface StudyCareerModels {
 JSGHousingData:HousingDataApi;
 JSGWorkGuide:{normalize:(value:{workTarget:CareerTarget;workSector:unknown})=>{workTarget:CareerTarget;workSector:string};options:(language:Language)=>{workSector:readonly (readonly [string,string])[]}};
 JSGRouteLanguages?:Pick<typeof import('./language-entry'),'normalizeWorkRegions'|'workLabel'>;
 JSGStudyPlan:{schools:(catalogue:unknown)=>readonly StudyFieldSchool[];calculate:(first:CareerFirst)=>{end:string|null}|null};
 JSGGuideCatalog:{cityLabel:(city:string|undefined,language:Language)=>string};
 JSGStudyContinuation:{eligible:(first:CareerFirst|undefined)=>boolean;calculate:(first:CareerFirst)=>{status:string;end?:string;schoolId?:string}|null};
 JSGJourneyPlan?:{copy:Record<Language,{budgetNote:string}>};
 JSGWorkExplorer:{pathLabel:(target:string,language:Language)=>string};
}
const record=(value:unknown):Record<string,unknown>=>typeof value==='object'&&value!==null?value as Record<string,unknown>:{};
const month=(value:unknown):value is string=>typeof value==='string'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(value);
/** Exact canonical career projection. Planned study is never a qualification
 * already earned; no answers, budget values or persistence are written here. */
export function createStudyCareerModel(root:StudyCareerModels) {
 const cityMap:Record<string,string>=Object.fromEntries(root.JSGHousingData.cities.map(city=>[city.toLowerCase(),city]));
 function normalize(value:unknown):CareerState {
  const input=record(value),workTarget=careerTargets.includes(input.workTarget as CareerTarget)?input.workTarget as CareerTarget:'undecided';
  return {version:1,enabled:input.enabled===true,...root.JSGWorkGuide.normalize({workTarget,workSector:input.workSector}),city:typeof input.city==='string'&&Object.hasOwn(cityMap,input.city)?input.city:'any',regions:root.JSGRouteLanguages?.normalizeWorkRegions(input.regions)??{field:'undecided',specialty:'any'}};
 }
 function summary(first:CareerFirst|undefined,answers:CareerAnswers|undefined,language:Language) {
  const career=normalize(answers?.careerPlan);if(answers?.goal!=='study'||!career.enabled)return null;
  const c=careerCopy[language],school=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===first?.school);
  let end=first?.confirmed?root.JSGStudyPlan.calculate(first)?.end:null,finalSchool=school;
  if(root.JSGStudyContinuation.eligible(first)&&first?.continuation?.enabled){
   const path=root.JSGStudyContinuation.calculate(first);end=path?.status==='ready'?path.end:null;
   finalSchool=path?.status==='ready'?root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===path.schoolId):undefined;
  }
  return {career,end:month(end)?end:null,title:c.summary,path:root.JSGWorkExplorer.pathLabel(career.workTarget,language),sector:career.workTarget==='ssw'?root.JSGWorkGuide.options(language).workSector.find(([id])=>id===career.workSector)?.[1]:null,city:career.city==='any'?c.any:root.JSGGuideCatalog.cityLabel(cityMap[career.city],language),languageOnly:finalSchool?.type==='language',note:root.JSGJourneyPlan?root.JSGJourneyPlan.copy[language].budgetNote:c.budget};
 }
 function accountNote(answers:CareerAnswers,language:Language) {
  const value=summary(answers.studyPlan,answers,language);if(!value)return '';
  const profession=root.JSGRouteLanguages?.workLabel(value.career.regions,language);
  return `${value.title}: ${value.path}${value.sector?` · ${value.sector}`:''}${profession?` · ${profession}`:''} · ${value.city}. ${value.note}`;
 }
 function tasks(answers:CareerAnswers|undefined,language:Language) {
  const career=normalize(answers?.careerPlan);if(answers?.goal!=='study'||!career.enabled)return [];
  return careerCopy[language].tasks.map((title,index)=>({category:'personal-route',itemKey:`personal-route:study:career:stage:${index+1}`,title,completed:false,dueDate:null}));
 }
 return {normalize,summary,accountNote,tasks,cityMap};
}
export type StudyCareerModel=ReturnType<typeof createStudyCareerModel>;
