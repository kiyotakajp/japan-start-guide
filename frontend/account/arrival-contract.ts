import type {arrivalModel,ArrivalState,ArrivalRoute,ArrivalTask,ArrivalModel,ArrivalCopy} from './arrival-model';
import type {Language} from '../lib/preferences';

export type ArrivalField='arrivalDate'|'accommodationAddress'|'schoolAddress'|'contactNote';
export interface ArrivalAccountState {user:{id:string}|null;savedItems:ArrivalRoute[];checklistItems:ArrivalTask[]}
export interface ArrivalBudgetContext {route:ArrivalRoute;study?:unknown;state?:{city?:unknown;school?:unknown};work?:{state:{city?:unknown}}|null;trip?:{state:{city?:unknown}}|null;a:{city?:unknown}}
export interface ArrivalSchool {id:string;name?:string;url?:string;[key:string]:unknown}
export interface ArrivalPorts {
  routeTitle?:(route:ArrivalRoute,lang:Language)=>string;
  state:()=>ArrivalAccountState;language:()=>unknown;view:()=>unknown;
  context:()=>ArrivalBudgetContext|null|undefined;schools:()=>readonly ArrivalSchool[];
  cityLabel:(city:unknown,language:unknown)=>unknown;campusName:(school:ArrivalSchool,city:unknown)=>unknown;campusUrl:(school:ArrivalSchool,city:unknown)=>unknown;
  model:typeof arrivalModel;now:()=>Date;
  api:(path:string,options?:{method:string;body:unknown})=>Promise<unknown>;
  updateTask:(id:string,changes:{completed:boolean})=>Promise<unknown>;
  renderChecklist:()=>void;selectRoute:(key:string)=>void;setView:(name:'tasks')=>void;
  neighborhood:()=>{label:string;open:()=>void}|null;
  formatDate:(date:string)=>string;
  heading:(arrived:boolean,copy:ArrivalCopy)=>void;arrived:(value:boolean|null)=>void;
}
export type ArrivalNoticeKey='saved'|'error'|'conflict'|'dateError'|'tasksAdded'|'tasksError'|'taskLimit'|'offlineSaved'|'offlineError';
export interface ArrivalNotice {key:ArrivalNoticeKey;error?:boolean}
export interface ArrivalActions {
  mode:(source:HTMLButtonElement)=>void;reload:(source:HTMLButtonElement)=>void;
  edit:(field:ArrivalField,source:HTMLInputElement|HTMLTextAreaElement)=>void;
  submit:(source:HTMLFormElement)=>void;complete:(key:string,source:HTMLInputElement)=>void;
  add:(source:HTMLButtonElement)=>void;tasks:(source:HTMLButtonElement)=>void;
  select:(source:HTMLSelectElement)=>void;neighborhood:(source:HTMLButtonElement)=>void;
  download:(source:HTMLButtonElement,includePrivate:boolean)=>void;
}
export interface ArrivalPresentation {
  copy:ArrivalCopy;language:Language;model:ArrivalModel|null;state:ArrivalState;values:ArrivalState;
  routes:readonly ArrivalRoute[];notice:ArrivalNotice|undefined;pending:boolean;formKey:string;offlineKey:number;today:string;
  contacts:readonly {title:string;number:string}[];guides:readonly {title:string;href:string}[];
  sources:typeof arrivalModel.sources;neighborhood:string|null;formatDate:(date:string)=>string;
  actions:ArrivalActions;
}
export interface AccountArrival {render:()=>void;heading:()=>void;reset:()=>void;currentModel:()=>ArrivalModel|null;active:()=>boolean;retire:()=>void}
