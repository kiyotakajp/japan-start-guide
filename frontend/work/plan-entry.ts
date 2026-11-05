import {workPlanCopy} from './plan-copy';
import {createWorkPlanModel} from './plan-model';
import type {WorkPlanModels,WorkPlanAnswers,WorkPlanTask} from './plan-model';
import type {WorkPlanConfig,WorkPlanBinding,WorkPlanRuntimeModels,PlanBudget} from './plan-owner';
import type {WorkBudgetState} from '../route/work-budget-model';
import type {readinessCopy} from './readiness-copy';
import type {Language} from '../route/languages';

const root=globalThis as unknown as WorkPlanModels&WorkPlanRuntimeModels&{
  JSGWorkPlan?:unknown;JSGWorkReadiness:WorkPlanRuntimeModels['JSGWorkReadiness']&{copy:typeof readinessCopy};
  JSGRouteLanguages?:{
    mountWorkPlan:(result:HTMLElement,config:WorkPlanConfig)=>WorkPlanBinding;
    mountWorkPlanSummary:(host:HTMLElement,data:PlanBudget,language:Language,copy:typeof workPlanCopy[Language])=>unknown;
  };
};
const {tasks}=createWorkPlanModel(root);
function summary(host:HTMLElement,data:PlanBudget,language:Language){
  if(!root.JSGRouteLanguages?.mountWorkPlanSummary)throw Error('React work summary is not ready');
  root.JSGRouteLanguages.mountWorkPlanSummary(host,data,language,workPlanCopy[language]);
}
function mount(result:HTMLElement,answers:WorkPlanAnswers,language:Language,onChange:(state:WorkBudgetState,saved:string,storage:string)=>void,busy=()=>false,priorStep=0){
  if(answers.goal!=='work'||answers.languagePath==='school')return null;
  if(!root.JSGRouteLanguages?.mountWorkPlan)throw Error('React work plan is not ready');
  return root.JSGRouteLanguages.mountWorkPlan(result,{answers,language,onChange,busy,priorStep,copy:workPlanCopy[language],help:root.JSGWorkReadiness.copy[language],models:root,tasks:():WorkPlanTask[]=>tasks(answers,language)});
}
root.JSGWorkPlan=Object.freeze({copy:workPlanCopy,tasks,summary,mount});
