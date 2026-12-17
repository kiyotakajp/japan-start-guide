import type {ReactNode} from 'react';
import type {Language} from '../lib/preferences';
import type {RouteBudgetContext,PersonalRoute} from './route-contract';
import type {SavedState} from './saved-contract';
export interface AccountTask extends Record<string,unknown> {id:string;title:string;completed?:boolean;category?:string;itemKey?:string;dueDate?:string|null;createdAt?:string}
export interface AccountPlan {id:string;name:string;currency:string;routeKey?:string|null;targetAmount:number;savedTotal?:number;targetDate?:string|null}
export interface DashboardState extends Omit<SavedState,'user'|'checklistItems'> {user:{id:string;displayName?:string}|null;checklistItems:AccountTask[];plans:AccountPlan[];selectedPlanId:string|null}
export type TaskChanges={completed?:boolean;title?:string;dueDate?:string|null};
export type DocumentView='route'|'general'|'all';
export type TaskScope='route'|'all';
export type StarterType='study'|'move'|'travel';
export interface DocumentStep {key:string;label:string;title:string}
export interface DocumentModel {route:PersonalRoute|null;type:'study'|'work'|'move'|'travel'|undefined;steps:DocumentStep[];tasks:AccountTask[];missing:DocumentStep[];guide:string}
export interface TaskContext {context:RouteBudgetContext|null;scoped:boolean;tasks:AccountTask[];missing:number;missingDocuments:number;total:number}
export interface TaskDraft {title:string;dueDate:string}
export interface TaskEditor extends TaskDraft {id:string;open:boolean}
export interface PlannerGoal {target:number;saved:number;remaining:number;progress:number;monthly:number|null;days:number|null;months:number|null}
export interface DashboardPorts {
 state:()=>DashboardState;language:()=>Language;view:()=>unknown;ready:()=>boolean;
 t:(key:string,values?:Record<string,unknown>)=>string;today:()=>string;date:(value:string)=>string;money:(amount:number,currency:string|undefined)=>string;
 context:()=>RouteBudgetContext|null;routeTasks:(route:PersonalRoute,tasks:AccountTask[])=>{expected:number;items:AccountTask[]};housingTasks:(route:PersonalRoute,tasks:AccountTask[],language:Language)=>AccountTask[];
 title:(route:PersonalRoute,language:Language)=>string;selectRoute:(key:string)=>void;
 tasks:(items:AccountTask[],filter:string,today:string)=>AccountTask[];day:(value:unknown)=>string;goal:(plan:unknown,today:string)=>PlannerGoal;
 api:(path:string,options?:{method?:string;body?:unknown})=>Promise<unknown>;notice:(message:string,error?:boolean)=>void;error:(error:unknown)=>string;
 refresh:()=>void;setView:(view:string,focus?:boolean)=>void;savedView:(filter:string)=>void;openBudget:(id:string|null)=>void;newBudget:(value:{name:string;total:number|null}|null)=>void;
 text:(value:string,language:Language)=>ReactNode;price:(value:string)=>{label:string;amount:number;low:number;range:boolean}|null;convert:(source:HTMLButtonElement,text:string)=>void;
}
export interface DashboardUi {ringPercent:number;ringTotal:number;taskScope:TaskScope;documentView:DocumentView;filter:string;starter:StarterType;budgetChoice:string;composer:TaskDraft;editor:TaskEditor;importing:boolean;linking:boolean;creating:boolean;editing:boolean;starterBusy:boolean;pending:ReadonlyMap<string,boolean>;deleting:ReadonlySet<string>}
export interface MutableDashboardUi extends Omit<DashboardUi,'pending'|'deleting'> {pending:Map<string,boolean>;deleting:Set<string>}
export interface TaskImport {category:string;itemKey:string;title:string;completed:boolean;dueDate?:string|null}
export interface DashboardActions {
 scope:(value:TaskScope,source:HTMLButtonElement)=>void;nav:(view:string,source:HTMLButtonElement,options?:{filter?:string;taskFilter?:string;focus?:string})=>void;
 documentSelect:(source:HTMLSelectElement)=>void;documents:(view:DocumentView,source:HTMLButtonElement)=>void;addDocuments:(source:HTMLButtonElement)=>void;
 budgetSelect:(source:HTMLSelectElement)=>void;linkBudget:(unlink:boolean,source:HTMLButtonElement)=>void;openBudget:(source:HTMLButtonElement)=>void;newBudget:(source:HTMLButtonElement)=>void;
 filter:(source:HTMLSelectElement)=>void;starter:(source:HTMLSelectElement)=>void;addStarter:(source:HTMLButtonElement)=>void;
 editField:(kind:'composer'|'editor',key:keyof TaskDraft,source:HTMLInputElement)=>void;addTask:(source:HTMLFormElement)=>void;editTask:(task:AccountTask,source:HTMLButtonElement)=>void;saveTask:(source:HTMLFormElement)=>void;closeEditor:(source:HTMLButtonElement)=>void;
 toggle:(task:AccountTask,source:HTMLInputElement)=>void;remove:(task:AccountTask,source:HTMLButtonElement)=>void;openTask:(id:string,source:HTMLButtonElement)=>void;
 convert:(source:HTMLButtonElement,text:string)=>void;
}
export interface DashboardPresentation {state:DashboardState;language:Language;ports:DashboardPorts;ui:DashboardUi;scope:TaskContext;actions:DashboardActions}
export interface AccountDashboard {taskTitle?:(task:Pick<AccountTask,'title'|'itemKey'|'category'>,lang:Language)=>string;prepare:()=>void;initialize:()=>void;render:()=>void;renderMetrics:()=>void;renderBudget:()=>void;renderTasks:()=>void;reset:()=>void;retire:()=>void;active:()=>boolean;taskContext:()=>TaskContext;documentModel:(route:PersonalRoute|null|undefined)=>DocumentModel;updateTask:(id:string,changes:TaskChanges)=>Promise<boolean>;importTasks:(items:TaskImport[])=>Promise<boolean>}
