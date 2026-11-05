import {tripPlanCopy} from './trip-plan-copy';
import {tripPlanTasks} from './trip-plan-model';
import type {TripPlanAnswers,TripPlanState,TripSummaryBudget} from './trip-plan-model';
import type {TripPlanConfig,TripPlanBinding,TripPlanModels} from './trip-plan-owner';
import type {Language} from '../route/languages';
const root=globalThis as unknown as TripPlanModels&{JSGTripPlan?:unknown;JSGRouteLanguages?:{mountTripPlan:(host:HTMLElement,config:TripPlanConfig)=>TripPlanBinding;mountTripPlanSummary:(host:HTMLElement,data:TripSummaryBudget,language:Language,copy:typeof tripPlanCopy[Language])=>unknown}};
function summary(host:HTMLElement,data:TripSummaryBudget,language:Language){if(!root.JSGRouteLanguages?.mountTripPlanSummary)throw Error('React trip summary is not ready');root.JSGRouteLanguages.mountTripPlanSummary(host,data,language,tripPlanCopy[language]);}
function mount(result:HTMLElement,answers:TripPlanAnswers,language:Language,onChange:(state:TripPlanState,saved:string,storage:string)=>void,busy:()=>boolean,priorStep?:number){
 if(answers.goal!=='travel')return null;if(!root.JSGRouteLanguages?.mountTripPlan)throw Error('React trip plan is not ready');
 return root.JSGRouteLanguages.mountTripPlan(result,{answers,language,onChange,busy,priorStep,copy:tripPlanCopy[language],models:root,tasks:()=>tripPlanTasks(language)});
}
root.JSGTripPlan=Object.freeze({copy:tripPlanCopy,summary,mount,tasks:tripPlanTasks});
