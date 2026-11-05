import {workPlanCopy} from './plan-copy';
import type {ReadinessAnswers} from './readiness-model';
import type {Language} from '../route/languages';

export interface WorkPlanAnswers extends ReadinessAnswers {goal?:string;languagePath?:string;workPlan?:unknown;city?:string;targetDate?:string;budget?:number|null}
export interface WorkPlanTask {category:'personal-route';itemKey:string;title:string;completed:false;dueDate:null}
export interface WorkPlanSummaryCopy {total:string;partial:string;unknown:string;monthUnit:string;note:string;labels:Record<string,string>;remaining:string;funds:string;gap:string;noExample:string;sources:string;assumptions:string;missingNote:string}
export interface WorkPlanModels {
  JSGWorkGuide:{normalize:(answers:WorkPlanAnswers)=>{workTarget:string;workSector:string};copy:Record<Language,{paths:Readonly<Record<string,readonly [string,string,readonly string[],readonly string[]]>>}>};
}
const locales={ru:'ru-RU',en:'en-US',jp:'ja-JP'} as const;
export const workPlanMoney=(value:number|null,language:Language,unknown:string)=>value===null?unknown:new Intl.NumberFormat(locales[language],{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value);
export const workPlanRange=(low:number|null,high:number|null,language:Language,unknown:string)=>low===high?workPlanMoney(high,language,unknown):`${workPlanMoney(low,language,unknown)} – ${workPlanMoney(high,language,unknown)}`;

/** Task keys and wording are canonical account-save data. Borrow the live work
 * normalizer/copy rather than deriving another eligibility rule or task store. */
export function createWorkPlanModel(models:WorkPlanModels){
  function tasks(answers:WorkPlanAnswers,language:Language):WorkPlanTask[]{
    const {workTarget:target,workSector}=models.JSGWorkGuide.normalize(answers);
    const initial=models.JSGWorkGuide.copy[language].paths[target]?.[3]||workPlanCopy[language].undecided;
    return [...initial,...workPlanCopy[language].tasks].map((title,index)=>({category:'personal-route',itemKey:`personal-route:work:${target}${target==='ssw'?`:${workSector}`:''}:plan:v1:${index+1}`,title,completed:false,dueDate:null}));
  }
  return {tasks};
}
