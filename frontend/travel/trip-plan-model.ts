import {tripPlanCopy} from './trip-plan-copy';
import type {Language} from '../route/languages';
import type {calculateTripBudget,TripBudgetState} from '../route/trip-budget-model';
import type {TravelPageRoute} from './page-contract';
export interface TripPlanAnswers extends Record<string,unknown>{goal?:string;tripPlan?:unknown}
export interface TripPlanTask{category:'personal-route';itemKey:string;title:string;completed:false;dueDate:null}
export interface TripSummaryCopy{total:string;partial:string;unknown:string;duration:string;nights:string;group:string;person:string;breakdown:string;labels:Record<string,string>;available:string;shortfall:string;enough:string;invalid:string;pending:string;missing:Record<string,string>;warnings:Record<string,string>;estimate:string;assumptions:string;itinerary:string}
export type TripPlanRoute=Pick<TravelPageRoute,'id'|'cityIds'|'days'|'title'|'plan'>&{preferredMonths?:number[]};
export type TripPlanState=TripBudgetState;
export type TripSummaryBudget=ReturnType<typeof calculateTripBudget>;
export type TripPlanBudget=Omit<TripSummaryBudget,'route'>&{route:TripPlanRoute|null};
const locales={ru:'ru-RU',en:'en-US',jp:'ja-JP'} as const;
export const tripPlanMoney=(value:number|null,language:Language,unknown:string)=>Number.isFinite(value)?new Intl.NumberFormat(locales[language],{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value!):unknown;
export const tripPlanRange=(low:number|null,high:number|null,language:Language,unknown:string)=>high===null?unknown:low===high?tripPlanMoney(high,language,unknown):`${tripPlanMoney(low,language,unknown)} – ${tripPlanMoney(high,language,unknown)}`;
/** Stable saved-checklist payloads, not another planner/persistence owner. */
export function tripPlanTasks(language:Language):TripPlanTask[]{return tripPlanCopy[language].taskList.map((title,index)=>({category:'personal-route',itemKey:`personal-route:travel:trip:v1:${index+1}`,title,completed:false,dueDate:null}));}
