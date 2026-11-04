import type {ReactNode} from 'react';
import type {Language} from '../lib/preferences';
import type {NeighborhoodSchool} from './neighborhood-model';
import type {calculateWorkBudget,WorkBudgetState} from '../route/work-budget-model';
import type {calculateTripBudget} from '../route/trip-budget-model';
import type {ContinuationInput,ContinuationState} from '../route/continuation-model';
import type {AccountRouteCopy} from './route-copy';
import type {accountCityPhoto,accountStepStates} from './visuals-model';

export type RouteGoal='study'|'work'|'move'|'travel';
export interface RouteStudyState extends Record<string,unknown>{school?:unknown;city?:unknown;start?:unknown;months?:unknown;rent?:unknown;living?:unknown;funds?:unknown;continuation?:ContinuationInput|null}
export interface RouteAnswers extends Record<string,unknown>{studyPlan?:RouteStudyState;careerPlan?:{enabled?:unknown;city?:unknown}}
export interface RouteSavedItem {id:string;itemType:string;itemKey:string;title:string;metadata?:{goal?:unknown;planKey?:unknown;answers?:RouteAnswers;[key:string]:unknown}}
export interface PersonalRoute extends RouteSavedItem {metadata:{goal:RouteGoal;planKey?:unknown;answers?:RouteAnswers;[key:string]:unknown}}
export interface RouteTask {id:string;category?:string;itemKey:string;title:string;completed?:boolean;dueDate?:string|null}
export interface AccountRouteState {user:{id:string}|null;savedItems:RouteSavedItem[];checklistItems:RouteTask[]}
export interface RouteBudget {total:number|null;complete:boolean;totalLow?:number|null;gap?:number|null;version?:number;monthly?:number|null;startupLow?:number;startup?:number;missing?:readonly string[]}
export interface RoutePath {status:string;complete:boolean;total:number|null;totalLow?:number|null;gap?:number|null;name?:string;end?:string}
export type RouteWorkBudget=ReturnType<typeof calculateWorkBudget>;
export type RouteTripBudget=ReturnType<typeof calculateTripBudget>;
export interface RouteCatalogue {cityLabel:(city:unknown,lang:Language)=>string;campusName:(school:NeighborhoodSchool,city:unknown)=>string}
export interface RouteModels {
  catalogue:RouteCatalogue;
  study:{schools:(catalogue:RouteCatalogue)=>readonly NeighborhoodSchool[];calculate:(state:RouteStudyState)=>RouteBudget|null};
  routeBudget?:{calculate:(state:RouteStudyState,school:NeighborhoodSchool|undefined)=>RouteBudget|null};
  continuation?:{calculate:(state:RouteStudyState)=>RoutePath|null;normalize:(value:ContinuationInput|null|undefined,state:RouteStudyState)=>ContinuationState;copy:Record<Language,Record<string,string>>};
  career?:{tasks:(answers:RouteAnswers,lang:Language)=>readonly {itemKey:string}[];summary:(state:RouteStudyState,answers:RouteAnswers,lang:Language)=>{path:string;sector:string|null}|null};
  workBudget?:{calculate:(value:unknown,answers?:RouteAnswers)=>RouteWorkBudget;normalize:(value:unknown,answers?:RouteAnswers)=>WorkBudgetState};
  tripBudget?:{calculate:(value:unknown,answers?:RouteAnswers)=>RouteTripBudget;day:(value:unknown)=>number|null};
  workPlan?:{tasks:(answers:RouteAnswers,lang:Language)=>readonly {itemKey:string}[];copy:Record<Language,WorkSummaryCopy>};
  tripPlan?:{tasks:(lang:Language)=>readonly {itemKey:string}[];copy:Record<Language,TripSummaryCopy>};
  workExplorer?:{pathLabel:(target:unknown,lang:Language)=>string};
  workGuide?:{normalize:(answers:RouteAnswers)=>{workTarget:string};languageAdvice:(answers:RouteAnswers,lang:Language)=>string;copy:Record<Language,{requirements:string;source:string}>;sources:{ssw:readonly [string,string];statuses:readonly [string,string]}};
}
export interface RouteBudgetContext {route:PersonalRoute;m:PersonalRoute['metadata'];a:RouteAnswers;state:RouteStudyState|undefined;trip:RouteTripBudget|null;study:RouteStudyState|false|undefined;work:RouteWorkBudget|null;path:RoutePath|null;budget:RouteBudget|null}
export interface WorkSummaryCopy {total:string;partial:string;unknown:string;monthUnit:string;note:string;labels:Record<string,string>;remaining:string;funds:string;gap:string;noExample:string;sources:string;assumptions:string;missingNote:string}
export interface TripSummaryCopy {total:string;partial:string;unknown:string;duration:string;nights:string;group:string;person:string;breakdown:string;labels:Record<string,string>;available:string;shortfall:string;enough:string;invalid:string;pending:string;missing:Record<string,string>;warnings:Record<string,string>;estimate:string;assumptions:string;itinerary:string}
export interface AccountRoutePorts {
  state:()=>AccountRouteState;language:()=>unknown;view:()=>unknown;models:()=>RouteModels;
  ready:()=>boolean;overview:()=>void;neighborhood:()=>string|null;
  money:(value:number,currency:'JPY')=>string;date:(value:string)=>string;today:()=>string;
  taskWord:(key:'overdue'|'duePrefix')=>string;updateTask:(id:string,changes:{completed:boolean})=>Promise<unknown>;
  goal:(value:{owner:string;name:string;planType:'move'|'travel'|'study';total:number;date:string})=>void;
  text:(value:string,lang:Language)=>ReactNode;plainText:(value:string,lang:Language)=>string;
  photo:typeof accountCityPhoto;stepStates:typeof accountStepStates;
  price:(text:string)=>{label:string;amount:number;low:number;range:boolean}|null;
  convert:(source:HTMLButtonElement,text:string)=>void;
}
export interface RouteStage {type:string;typeLabel:string;name:string;note:string;city:unknown;start:unknown}
export interface RouteFact {name:string;value:string;kind?:string}
export interface RoutePresentation {
  copy:AccountRouteCopy;language:Language;routes:readonly PersonalRoute[];context:RouteBudgetContext|null;
  title:string;destination:unknown;stages:readonly RouteStage[];selectedStage:number;announcement:string;
  details:ReadonlyMap<string,boolean>;pending:ReadonlyMap<string,boolean>;tasks:{expected:number;keys:readonly string[];items:readonly RouteTask[]};
  models:RouteModels;ports:AccountRoutePorts;
  actions:{select:(source:HTMLSelectElement)=>void;stage:(index:number,source:HTMLButtonElement)=>void;task:(task:RouteTask,source:HTMLInputElement)=>void;goal:(source:HTMLButtonElement)=>void;convert:(source:HTMLButtonElement,text:string)=>void;disclosure:(key:string,source:HTMLDetailsElement)=>void};
}
export interface AccountRoute {render:()=>void;routeTasks:(route:PersonalRoute,tasks:readonly RouteTask[])=>RoutePresentation['tasks'];displayTitle:(route:RouteSavedItem,lang:Language)=>string;currentBudget:()=>RouteBudgetContext|null;selectRoute:(key:string)=>void;reset:()=>void;retire:()=>void;active:()=>boolean}
