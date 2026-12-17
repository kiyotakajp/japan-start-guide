import type {ReactNode} from 'react';
import type {Language} from '../lib/preferences';
import type {DashboardState,AccountTask,TaskImport,TaskChanges} from './dashboard-contract';
import type {PersonalRoute,RouteStudyState,RouteAnswers} from './route-contract';
import type {WorkBudgetState} from '../route/work-budget-model';
import type {HousingGuideApi,HousingPorts,HousingContext} from '../housing/contract';
import type {accountCityPhoto,accountStepStates} from './visuals-model';
export type AccountHousingState=Pick<DashboardState,'user'|'savedItems'|'checklistItems'>;
export interface AccountHousingStep {key:string;title:string;body:string;task:AccountTask|undefined}
export interface AccountHousingModel {steps:AccountHousingStep[];state:RouteStudyState|null|undefined;work:WorkBudgetState|null;city:unknown;start:unknown;done:number}
export interface AccountHousingPorts {
 title?:(route:PersonalRoute,lang:Language)=>string;
 state:()=>AccountHousingState;language:()=>Language;ready:()=>boolean;
 work:(value:unknown,answers:RouteAnswers)=>WorkBudgetState|null;
 money:(value:number,currency:'JPY')=>string;month:(value:unknown)=>string|null;
 cityLabel:(city:unknown,language:Language)=>string;schools:()=>readonly {id:string;name:string;url?:unknown}[];
 photo:typeof accountCityPhoto;steps:(completed:readonly (boolean|undefined)[])=>ReturnType<typeof accountStepStates>|null;
 text:(value:string,language:Language)=>ReactNode;guide:()=>HousingGuideApi|undefined;guidePorts:HousingPorts;
 importTasks:(items:TaskImport[])=>Promise<boolean>;updateTask:(id:string,changes:TaskChanges)=>Promise<boolean>;
 notice:(message:string,error?:boolean)=>void;
}
export interface AccountHousingUi {selected:string;busy:boolean;expanded:boolean}
export interface AccountHousingPresentation {language:Language;ports:AccountHousingPorts;ui:AccountHousingUi;routes:PersonalRoute[];route:PersonalRoute|undefined;model:AccountHousingModel;guideContext:HousingContext;guideActive:()=>boolean;actions:{select:(source:HTMLSelectElement)=>void;add:(source:HTMLButtonElement)=>void;toggle:(step:AccountHousingStep,main:boolean,source:HTMLInputElement)=>void;expanded:(source:HTMLDetailsElement)=>void}}
export interface AccountHousing {taskTitle?:(key:string,title:string,lang:Language)=>string;render:()=>void;reset:()=>void;retire:()=>void;active:()=>boolean;model:(route:PersonalRoute|null|undefined,language:Language,tasks:AccountTask[])=>AccountHousingModel}
