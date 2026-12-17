import {routeCopy} from './route-copy';
import type {Language} from '../lib/preferences';
import type {AccountRouteState,PersonalRoute,RouteSavedItem,RouteTask,RouteModels,RouteBudgetContext} from './route-contract';

export const routeLanguage=(value:unknown):Language=>value==='en'||value==='jp'?value:'ru';
export const personalRoutes=(state:AccountRouteState):PersonalRoute[]=>state.savedItems.filter((item):item is PersonalRoute=>item.itemType==='route'&&typeof item.metadata?.goal==='string'&&Object.hasOwn(routeCopy.ru.types,item.metadata.goal)&&item.itemKey===`personal:${item.metadata.goal}`);

/** Pure read-only projections borrow the existing live calculation authorities.
 * A serialized total is never used, normalized back or written to a record. */
export function createAccountRouteModel(models:()=>RouteModels,language:()=>unknown){
  function routeTasks(route:PersonalRoute,tasks:readonly RouteTask[]){
    const m=route.metadata,providers=models(),lang=routeLanguage(language());
    let keys:string[];
    if(m.goal==='work'&&m.answers?.workPlan&&m.answers.languagePath!=='school'&&providers.workPlan)keys=providers.workPlan.tasks(m.answers,lang).map(task=>task.itemKey);
    else if(m.goal==='travel'&&m.answers?.tripPlan&&providers.tripPlan)keys=providers.tripPlan.tasks(lang).map(task=>task.itemKey);
    else{
      const school=m.answers?.studyPlan?.school,preparation=m.goal==='study'||['work','move'].includes(m.goal)&&m.answers?.languagePath==='school';
      const prefix=preparation&&school?`personal-route:${m.goal}:${school}:stage:`:`personal-route:${m.goal}:${m.planKey}:`;
      keys=Array.from({length:preparation&&school?6:3},(_,index)=>`${prefix}${index+1}`);
      if(m.goal==='study'&&school&&m.answers?.careerPlan?.enabled===true&&providers.career)keys.push(...providers.career.tasks({...m.answers,goal:m.goal},lang).map(task=>task.itemKey));
    }
    return{expected:keys.length,keys,items:keys.map(key=>tasks.find(task=>task.category==='personal-route'&&task.itemKey===key)).filter((task):task is RouteTask=>Boolean(task))};
  }
  function budgetContext(route:PersonalRoute|undefined):RouteBudgetContext|null{
    if(!route)return null;
    const p=models(),m=route.metadata,a=m.answers??{},state=a.studyPlan;
    const trip=m.goal==='travel'&&a.tripPlan&&p.tripBudget?p.tripBudget.calculate(a.tripPlan,a):null;
    const study=(m.goal==='study'||['work','move'].includes(m.goal)&&a.languagePath==='school')&&state;
    const work=m.goal==='work'&&!study&&a.workPlan&&p.workBudget?p.workBudget.calculate(a.workPlan,a):null;
    const journey=study?p.journey?.calculate({...a,goal:m.goal}):null;
    const firstBudget=journey?.budget??(study?state.budgetOptions&&p.routeBudget?p.routeBudget.calculate(state,p.study.schools(p.catalogue).find(school=>school.id===state.school)):p.study.calculate(state):null);
    const path=study&&p.continuation?p.continuation.calculate(journey?.first??state):null;
    const budget=work||trip||(journey&&firstBudget?{...firstBudget,total:journey.total,totalLow:journey.totalLow,complete:journey.complete,gap:journey.fundingGap}:path&&firstBudget?{...firstBudget,total:path.total,totalLow:path.totalLow??path.total,complete:path.complete,gap:path.gap??null}:firstBudget);
    return{route,m,a,state:journey?.first??state,trip,study,work,path,budget};
  }
  function displayTitle(route:RouteSavedItem,lang:Language){
    const p=models(),answers=route.metadata?.answers;
    const study=answers?.studyPlan;
    if(route.itemType==='route'&&route.itemKey===`personal:${route.metadata?.goal}`&&
      (route.metadata?.goal==='study'||answers?.languagePath==='school')&&study?.school&&Number.isInteger(study.months)){
      const school=p.study.schools(p.catalogue).find(s=>s.id===study.school);
      if(school){
        const prefix=`${p.catalogue.campusName(school,study.city)} · ${study.months}`;
        if(Object.values(routeCopy).some(c=>route.title===prefix+' '+c.month))
          return prefix+(lang==='jp'?'':' ')+routeCopy[lang].month;
      }
    }
    if(route.itemType!=='route'||route.itemKey!=='personal:work'||route.metadata?.goal!=='work'||!answers?.workPlan||answers.languagePath==='school'||!p.workExplorer||!p.workBudget||!p.workGuide)return route.title;
    const{workTarget}=p.workGuide.normalize(answers),city=p.workBudget.normalize(answers.workPlan,answers).city;
    return`${p.workExplorer.pathLabel(workTarget,lang)} · ${p.catalogue.cityLabel(city,lang)||routeCopy[lang].unknown}`;
  }
  return Object.freeze({routeTasks,budgetContext,displayTitle});
}
