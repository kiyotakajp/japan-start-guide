import {documentCopy,sharedDocumentCopy,nextCopy} from './dashboard-copy';
import type {Language} from '../lib/preferences';
import type {PersonalRoute,RouteBudgetContext} from './route-contract';
import type {AccountTask,DashboardState,DashboardPorts,DocumentModel,TaskScope,DocumentView} from './dashboard-contract';
const groups=[{name:'Preparation',categories:['personal-route','starter']},{name:'Documents',categories:['documents']},{name:'Arrival',categories:['housing','arrival']},{name:'Personal',categories:[]}] as const;
const sharedDocuments=['Passport','Finance','Form','Photo'];
export const documentWords=(lang:Language)=>({...documentCopy[lang],general:sharedDocumentCopy[lang][0],legacy:sharedDocumentCopy[lang][1]});
export const nextWord=(lang:Language,key:keyof typeof nextCopy.ru,values:Record<string,unknown>={})=>Object.entries(values).reduce((result,[name,value])=>result.replaceAll(`{${name}}`,String(value)),String(nextCopy[lang][key]));
export const documentRoutes=(state:DashboardState):PersonalRoute[]=>state.savedItems.filter((row):row is PersonalRoute=>row.itemType==='route'&&typeof row.metadata?.goal==='string'&&Object.hasOwn(documentCopy.ru.types,row.metadata.goal)&&row.itemKey===`personal:${row.metadata.goal}`);
export const isRouteDocument=(task:AccountTask)=>/^personal:(study|work|move|travel):documents-v1:/.test(task.itemKey??'');
export const isDocumentTask=(task:AccountTask)=>task.category==='documents'||task.category==='guide-tools'&&/^documents-(admission|student-coe|student-visa|renewal|work-coe|family-coe):[a-z0-9-]{1,40}$/.test(task.itemKey??'');
export function createDocumentModel(route:PersonalRoute|null|undefined,state:DashboardState,lang:Language,t:DashboardPorts['t']):DocumentModel{
 const c=documentWords(lang),goal=route?.metadata.goal,a=route?.metadata.answers??{},type=goal==='study'||(['work','move'].includes(goal??'')&&a.languagePath==='school')?'study':goal;
 const token=(value:unknown)=>typeof value==='string'&&/^[a-z0-9_-]{1,40}$/i.test(value)?value.toLowerCase():'unspecified';
 const profile=type==='study'?`study-${token(a.studyPlan?.school)}-${token(a.studyPlan?.city)}`:type==='work'?`work-${token(a.workTarget)}-${token(a.workSector)}`:type;
 const steps=route&&type?c[type].map(([id,label,title])=>({key:`${route.itemKey}:documents-v1:${profile}:${id}`,label,title:`${c.types[type]}: ${title}`})):sharedDocuments.map(name=>({key:`preparation-v1-${name.toLowerCase()}`,label:t(`dashboardDoc${name}`),title:t(`dashboardTask${name}`)}));
 const all=state.checklistItems.filter(isDocumentTask),tasks=route?steps.map(step=>all.find(task=>task.itemKey===step.key)).filter((task):task is AccountTask=>Boolean(task)):all.filter(task=>!isRouteDocument(task));
 const missing=!route&&tasks.some(task=>task.category==='guide-tools')?[]:steps.filter(step=>!tasks.some(task=>task.itemKey===step.key));
 return{route:route??null,type,steps,tasks,missing,guide:type?{study:'coe',work:'visa-work',travel:'visa-study-travel',move:'visa-basics'}[type]:'coe'};
}
export function createTaskContext(state:DashboardState,context:RouteBudgetContext|null,scope:TaskScope,ports:DashboardPorts){
 const scoped=scope==='route'&&Boolean(context);
 if(!scoped||!context)return{context,scoped:false,tasks:state.checklistItems,missing:0,missingDocuments:0,total:state.checklistItems.length};
 const prep=ports.routeTasks(context.route,state.checklistItems),housing=ports.housingTasks(context.route,state.checklistItems,ports.language()),docs=createDocumentModel(context.route,state,ports.language(),ports.t);
 const tasks=[...prep.items,...housing,...docs.tasks],missing=Math.max(0,prep.expected-prep.items.length),missingDocuments=docs.tasks.length?docs.missing.length:0;
 return{context,scoped,tasks,missing,missingDocuments,total:tasks.length+missing+missingDocuments};
}
export function stageProgress(tasks:AccountTask[],missing:number,missingDocuments:number){
 const known=new Set<string>(groups.flatMap(group=>group.categories));return groups.map(group=>{
  const categories:readonly string[]=group.categories,items=tasks.filter(task=>group.name==='Documents'?isDocumentTask(task):categories.length?categories.includes(task.category??''):!known.has(task.category??'')&&!isDocumentTask(task));
  const done=items.filter(task=>task.completed).length,total=items.length+(group.name==='Preparation'?missing:group.name==='Documents'?missingDocuments:0);
  return{name:group.name,done,total,percent:total?Math.floor(done/total*100):0};
 });
}
export function nextRecommendation(scope:ReturnType<typeof createTaskContext>,ports:DashboardPorts,lang:Language){
 const{tasks,total,context,scoped,missing,missingDocuments}=scope,next=ports.tasks(tasks,'open',ports.today()).slice(0,3),task=next[0],due=task?.dueDate&&ports.day(task.dueDate),urgent=due&&due<=ports.today();
 const routeLink=context?`personal-route.html?saved=${context.m.goal}${context.study?'&edit=study':''}#result`:'personal-route.html',word=(key:keyof typeof nextCopy.ru,values?:Record<string,unknown>)=>nextWord(lang,key,values);
 let kind:string,title:string,why:string,label:string|undefined,href:string|undefined;
 if(scoped&&!urgent&&context?.budget?.complete!==true){const absent=context?.path?[]:context?.budget?.missing??[],field=absent.includes('rent')?'rent':absent.includes('tuition')?'tuition':'budget';kind='budget';title=word(field);why=word(`${field}Why`);label=word('edit');href=routeLink;}
 else if(scoped&&!urgent&&missing){kind='missing';title=word('restore');why=word('restoreWhy');label=word('openRoute');href=routeLink;}
 else if(scoped&&!urgent&&missingDocuments){kind='documents';title=documentWords(lang).restore;why=documentWords(lang).missing;label=documentWords(lang).open;}
 else if(task){kind='task';title=task.title;why=due?word(due<ports.today()?'overdue':'due',{date:ports.date(task.dueDate!).replace(/\.$/,'')}):word(scoped?'ordered':'personal');label=word('openTask');}
 else if(!context&&!total){kind='start';title=word('start');why=word('startWhy');label=word('startAction');href='personal-route.html';}
 else{kind=total?'done':'empty';title=word(total?'done':'empty');why=word(total?'doneWhy':'emptyWhy');if(scoped){label=word('openRoute');href=routeLink;}}
 return{kind,title,why,label,href,next,taskId:task?.id,routeLink,quick:!scoped&&!next.length};
}
export function documentsProjection(state:DashboardState,context:RouteBudgetContext|null,view:DocumentView,ports:DashboardPorts,lang:Language){
 const route=context?.route??null,c=documentWords(lang),overview=createDocumentModel(route,state,lang,ports.t),model=createDocumentModel(view==='route'?route:null,state,lang,ports.t),tasks=view==='all'?state.checklistItems.filter(isDocumentTask):model.tasks;
 const done=tasks.filter(task=>task.completed).length,total=model.route&&view!=='all'?model.steps.length:tasks.length,overviewDone=overview.tasks.filter(task=>task.completed).length;
 const progress=(route?`${ports.title(route,lang)} · `:'')+(overview.tasks.length?ports.t('checklistProgress',{done:overviewDone,total:route?overview.steps.length:overview.tasks.length}):ports.t('dashboardDocsEmpty'));
 return{c,route,overview,model,tasks,done,total,progress,choices:[...documentRoutes(state).map(item=>({value:item.itemKey,label:ports.title(item,lang)})),{value:'general',label:c.general},{value:'all',label:c.all}],selected:view==='route'?route?.itemKey??'general':view,
  hint:model.route&&view!=='all'?`${c.types[model.type!]} · ${c.scope} ${c.legacy}`:`${route?'':`${c.noRoute} `}${c.legacy}`,addLabel:model.route?model.tasks.length?c.restore:c.create:ports.t('dashboardAddDocuments'),addHidden:view==='all'||!model.missing.length,
  rail:!route&&overview.tasks.length?overview.tasks.slice(0,4).map(task=>({key:task.itemKey,label:task.title})):overview.steps};
}
export function budgetProjection(state:DashboardState,context:RouteBudgetContext|null,choice:string,ports:DashboardPorts){
 const selected=state.plans.find(plan=>plan.id===state.selectedPlanId),plan=context?state.plans.find(plan=>plan.routeKey===context.route.itemKey&&plan.currency==='JPY'):selected,budget=context?.budget;
 const total=context?budget?.total:plan?.targetAmount,known=typeof total==='number'&&Number.isFinite(total)&&total>0,complete=known&&(!context||budget?.complete===true),range=Boolean(context&&typeof budget?.totalLow==='number'&&Number.isFinite(budget.totalLow)&&budget.totalLow<total!);
 const currency=context?'JPY':plan?.currency,goal=ports.goal({targetAmount:complete?total:0,savedTotal:plan?.savedTotal},ports.today()),choices=state.plans.filter(row=>row.currency==='JPY'&&!row.routeKey);
 return{context,plan,total,known,complete,range,currency,goal,choices,choice:choices.some(row=>row.id===choice)?choice:choices.find(row=>row.id===state.selectedPlanId)?.id??choices[0]?.id??'',caption:context?ports.title(context.route,ports.language()):plan?.name||ports.t('dashboardBuildBudget'),amount:known?ports.money(total!,currency):'—',status:context?complete?ports.t(range?'dashboardUpperEstimate':'dashboardEstimate'):ports.t(known?'dashboardPartial':'dashboardNoEstimate'):known?ports.t('dashboardManualGoal'):'',routeHref:context?`personal-route.html?saved=${context.m.goal}${context.study?'&edit=study':''}#result`:'personal-route.html'};
}
