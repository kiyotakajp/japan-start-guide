import type {JourneyAnswers,JourneyModels,JourneyStudy,JourneyRules,JourneyResult} from './journey-plan-model';
import type {StudyFieldSchool} from './study-fields-data';

export const journeyHomeTypes=['dorm','share','apartment','other'] as const;
export interface JourneyContinuation extends Record<string,unknown>{type:string;school:string;city:string;start:string;months:number}
export interface JourneyIntegrationStudy extends JourneyStudy {months:number|null;continuation?:Partial<JourneyContinuation>|null}
export interface JourneyIntegrationModels extends Omit<JourneyModels,'JSGGuideCatalog'|'JSGStudyPlan'|'JSGStudyContinuation'> {
 JSGJourneyPlanModel:typeof import('./journey-model-entry');
 JSGHousingData:{cities:readonly string[]};
 JSGGuideCatalog:{campusName:(school:StudyFieldSchool,city:string)=>string;cityLabel:(city:string|undefined,language:'ru'|'en'|'jp')=>string};
 JSGStudyPlan:{schools:(catalogue:unknown)=>StudyFieldSchool[];cities:(school:StudyFieldSchool)=>string[]};
 JSGStudyContinuation:{calculate:JourneyModels['JSGStudyContinuation']['calculate'];normalize:(value:unknown,first:JourneyStudy)=>JourneyContinuation};
}
export interface JourneyItineraryItem {key:'first'|'second'|'work';type:string|undefined;title?:string;city:string;start:string|null|undefined;end:string|null;bufferEnd?:string|null;months:number|null}

/** Retain the public facade's rule callbacks and live model ports. Planned stages
 * are a projection of existing answers, never another budget or date authority. */
export function createJourneyIntegrationModel(root:JourneyIntegrationModels){
 const number=(value:unknown)=>['number','string'].includes(typeof value)&&String(value).trim()!==''&&Number.isSafeInteger(Number(value))&&Number(value)>=0&&Number(value)<=100000000?Number(value):null;
 const month=(value:unknown):value is string=>typeof value==='string'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(value);
 const index=(value:string)=>Number(value.slice(0,4))*12+Number(value.slice(5))-1;
 const addMonths=(value:unknown,n:number)=>{if(!month(value))return null;const i=index(value)+n,result=`${Math.floor(i/12)}-${String(i%12+1).padStart(2,'0')}`;return month(result)?result:null;};
 const cities=()=>[...new Set([...root.JSGHousingData.cities,...root.JSGStudyPlan.schools(root.JSGGuideCatalog).flatMap(root.JSGStudyPlan.cities)])].sort();
 const city=(value:unknown)=>cities().find(item=>item.toLowerCase()===String(value||'').toLowerCase())||'';
 const rules:JourneyRules={number,month,index,addMonths,city,types:journeyHomeTypes};
 const normalize=(value:unknown)=>root.JSGJourneyPlanModel.normalizeJourneyPlan(value,rules);
 const calculate=(answers:JourneyAnswers|null|undefined)=>root.JSGJourneyPlanModel.calculateJourneyPlan(answers,root,rules);
 function itinerary(answers:JourneyAnswers|null|undefined):JourneyItineraryItem[]{
  const value=calculate(answers);if(!value)return[];
  const first=answers!.studyPlan as JourneyIntegrationStudy,schools=root.JSGStudyPlan.schools(root.JSGGuideCatalog),items:JourneyItineraryItem[]=[];
  const school=schools.find(item=>item.id===first.school),budget=value.budget as JourneyResult['budget']&{months?:number};
  if(school)items.push({key:'first',type:school.type,title:root.JSGGuideCatalog.campusName(school,first.city),city:first.city,start:first.start,end:budget.end,months:budget.months||first.months});
  if(value.path){const next=root.JSGStudyContinuation.normalize(first.continuation,first),institution=schools.find(item=>item.id===next.school);if(institution)items.push({key:'second',type:next.type,title:root.JSGGuideCatalog.campusName(institution,next.city),city:next.city,start:next.start,end:addMonths(next.start,next.months),months:next.months});}
  if(value.work)items.push({key:'work',type:'work',city:value.work.city,start:value.work.start,end:null,bufferEnd:value.work.end,months:value.work.months});
  return items;
 }
 return{normalize,calculate,addMonths,itinerary,cities,city,number,month,types:journeyHomeTypes};
}
export type JourneyIntegrationModel=ReturnType<typeof createJourneyIntegrationModel>;
