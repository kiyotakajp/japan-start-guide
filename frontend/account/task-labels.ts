import type {Language} from '../lib/preferences';
import type {AccountTask,StarterType} from './dashboard-contract';
import type {PlanLabels} from './plan-labels';
import {dashboardCopy,documentCopy,starterSteps} from './dashboard-copy';

type Task = Pick<AccountTask,'title'|'itemKey'|'category'>;
type Goal = keyof typeof documentCopy.ru.types;
type School = {id:string};
export interface TaskSources {
 JSGAccountHousing?: {taskTitle?:(key:string,title:string,lang:Language)=>string};
 JSGArrival?: {arrivalTaskTitle:typeof import('./arrival-model').arrivalTaskTitle};
 JSGGuideCatalog?: {schoolCities:(school:School)=>string[];campusName:(school:School,city:string)=>string};
 JSGStudyPlan?: {schools:(catalogue:unknown)=>School[]};
 JSGStudyCareer?: {copy:Record<Language,{tasks:readonly string[]}>};
 JSGTripPlan?: {tasks:(language:Language)=>Task[]};
 JSGWorkPlan?: {tasks:(answers:{workTarget:string;workSector:string},language:Language)=>Task[]};
}
const languages=['ru','en','jp'] as const;
const commonDocuments=['Passport','Finance','Form','Photo'] as const;

/** A checklist row is editable. Only project known defaults, never use the key
 * alone to replace a saved title. Old schools can outlive the current route. */
export function createTaskTitle(labels:PlanLabels|undefined,sources:TaskSources) {
 let schools:Map<string,School>|undefined;
 return function taskTitle({title,itemKey:key,category}:Task,lang:Language):string {
  if(!key)return title;
  function translated(word:(l:Language)=>string|undefined) {
   return languages.some(l=>word(l)===title)?word(lang)??title:title;
  }
  if(category==='starter'){
   const match=/^(study|travel|move)-v1-(\d+)$/.exec(key);
   return match?translated(l=>starterSteps[l][match[1] as StarterType][Number(match[2])]):title;
  }
  if(category==='documents'){
   const general=commonDocuments.find(name=>key==='preparation-v1-'+name.toLowerCase());
   if(general)return translated(l=>dashboardCopy[l][`dashboardTask${general}`]);
   const match=/^personal:(?:study|work|move|travel):documents-v1:(study|work|move|travel)(?:-[\w-]+)?:([a-z]+)$/.exec(key);
   if(!match)return title;
   const type=match[1] as Goal;
   return translated(l=>{
    const c=documentCopy[l],step=c[type].find(([id])=>id===match[2]);
    return step&&`${c.types[type]}: ${step[2]}`;
   });
  }
  if(category==='guide-tools'&&labels&&Object.hasOwn(labels.ru.guide,key))
   return translated(l=>labels[l].guide[key]);
  if(category==='housing')return sources.JSGAccountHousing?.taskTitle?.(key,title,lang)??title;
  if(category==='arrival'){
   const match=/^arrival-v1:[^:]+:([a-z-]+)$/.exec(key);
   return match?sources.JSGArrival?.arrivalTaskTitle?.(match[1]!,title,lang)??title:title;
  }
  if(category!=='personal-route')return title;
  const stage=/^personal-route:(study|work|move):((?:language|university|college)-\d+|career):stage:([1-6])$/.exec(key);
  if(stage){
   const index=Number(stage[3])-1;
   if(stage[2]==='career')return stage[1]==='study'?translated(l=>sources.JSGStudyCareer?.copy[l].tasks[index]):title;
   const catalog=sources.JSGGuideCatalog;
   if(!labels||!catalog||!sources.JSGStudyPlan)return title;
   schools??=new Map(sources.JSGStudyPlan.schools(catalog).map(s=>[s.id,s]));
   const school=schools.get(stage[2]!);
   if(!school)return title;
   for(const city of catalog.schoolCities(school)){
    const campus=catalog.campusName(school,city);
    const shown=translated(l=>`${labels[l].stages[index]} — ${campus}`.slice(0,200));
    if(shown!==title)return shown;
   }
   return title;
  }
  if(key.startsWith('personal-route:travel:trip:v1:'))
   return translated(l=>sources.JSGTripPlan?.tasks(l).find(row=>row.itemKey===key)?.title);
  const work=/^personal-route:work:([a-z-]+)(?::([\w-]+))?:plan:v1:\d+$/.exec(key);
  if(work)return translated(l=>sources.JSGWorkPlan?.tasks({workTarget:work[1]!,workSector:work[2]??''},l).find(row=>row.itemKey===key)?.title);
  const plan=/^personal-route:(study|work|move|travel):([a-zA-Z]+):([1-3])$/.exec(key);
  if(plan&&labels&&plan[2]!.startsWith(plan[1]!)&&Object.hasOwn(labels.ru.actions,plan[2]!))
   return translated(l=>labels[l].actions[plan[2]!]?.[Number(plan[3])-1]);
  return title;
 };
}
