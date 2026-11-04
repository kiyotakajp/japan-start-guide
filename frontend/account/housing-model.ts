import {accountHousingCopy} from './housing-copy';
import type {Language} from '../lib/preferences';
import type {PersonalRoute} from './route-contract';
import type {AccountTask} from './dashboard-contract';
import type {AccountHousingState,AccountHousingModel,AccountHousingStep,AccountHousingPorts} from './housing-contract';
export function accountHousingRoutes(state:AccountHousingState):PersonalRoute[]{
 return state.savedItems.filter((row):row is PersonalRoute=>row.itemType==='route'&&typeof row.metadata?.goal==='string'&&['study','work','move','travel'].includes(row.metadata.goal)&&row.itemKey===`personal:${row.metadata.goal}`);
}
/** Exact route/general keys; reading this model never creates account tasks. */
export function accountHousingModel(route:PersonalRoute|null|undefined,language:Language,tasks:AccountTask[],work:AccountHousingPorts['work']):AccountHousingModel{
 const c=accountHousingCopy[language],a=route?.metadata.answers??{},study=route?.metadata.goal==='study'||['work','move'].includes(route?.metadata.goal??'')&&a.languagePath==='school';
 const state=study?a.studyPlan:null,scope=route?route.itemKey:'general',employment=route?.metadata.goal==='work'&&!study&&a.workPlan?work(a.workPlan,a):null;
 const steps=c.steps.map((row,index):AccountHousingStep=>{const key=`${scope}:housing-v1:${index+1}`;return{title:row[0],body:row[1],key,task:tasks.find(task=>task.category==='housing'&&task.itemKey===key)};});
 if(route?.metadata.goal==='travel'){steps[0]!.title=c.travelFirst[0];steps[0]!.body=c.travelFirst[1];steps[5]!.title=c.travelLast[0];steps[5]!.body=c.travelLast[1];}
 return{steps,state,work:employment,city:employment?employment.city:state?.city||a.city,start:employment?employment.start:state?.start||a.targetDate,done:steps.filter(step=>step.task?.completed).length};
}
