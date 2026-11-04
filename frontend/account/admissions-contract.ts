import type {ReactNode} from 'react';
import type {AdmissionCard,AdmissionDetails,AdmissionChoice,AdmissionSource,InstitutionType,AdmissionsModel,AdmissionStage} from './admissions-model';
import type {AdmissionsCopy} from './admissions-copy';
import type {NeighborhoodCatalogue,NeighborhoodSchool} from './neighborhood-model';
import type {Language} from '../lib/preferences';

export type AdmissionField=keyof AdmissionDetails;
export interface AdmissionCatalogue extends NeighborhoodCatalogue {cityLabel:(city:string,language:Language)=>string}
export interface AdmissionEditor {
  id:string;version:number|null;value:AdmissionDetails;dirty:boolean;conflict:boolean;
  picker:{type:InstitutionType|'';city:string;query:string};schoolChanged:boolean;schoolRevision:number;serial:number;
}
export interface AdmissionsPorts {
  state:()=>{user:{id:string}|null;savedItems:readonly AdmissionSource[]};view:()=>unknown;language:()=>unknown;model:AdmissionsModel;
  catalogue:()=>AdmissionCatalogue|null;schools:(catalogue:AdmissionCatalogue|null)=>readonly NeighborhoodSchool[];
  api:(path:string,options?:{method:string;body:unknown})=>Promise<unknown>;
  uuid:()=>string;now:()=>Date;readText:(value:string,language:Language)=>ReactNode;plainText:(value:string,language:Language)=>string;
}
export type AdmissionMessage=''|'saved'|'deleted'|'error'|'conflict'|'limit';
export interface AdmissionsActions {
  add:(source:HTMLButtonElement)=>void;refresh:(source:HTMLButtonElement)=>void;retry:(source:HTMLButtonElement)=>void;reload:(source:HTMLButtonElement)=>void;
  cancel:(source:HTMLButtonElement)=>void;edit:(source:HTMLButtonElement,id:string)=>void;remove:(source:HTMLButtonElement,id:string)=>void;
  source:(source:HTMLSelectElement)=>void;field:(name:AdmissionField,source:HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement)=>void;
  picker:(name:'type'|'city'|'query'|'school',source:HTMLInputElement|HTMLSelectElement)=>void;
  search:(source:HTMLInputElement)=>void;filter:(source:HTMLSelectElement)=>void;submit:(source:HTMLFormElement,submitter?:HTMLElement|null)=>void;
}
export interface AdmissionsPresentation {
  copy:AdmissionsCopy;language:Language;loaded:boolean;loading:boolean;loadError:boolean;busy:boolean;message:AdmissionMessage;
  editor:AdmissionEditor|null;items:readonly AdmissionCard[];shown:readonly AdmissionCard[];suggestions:readonly AdmissionDetails[];
  choices:readonly AdmissionChoice[];catalogue:AdmissionCatalogue|null;filter:string;search:string;today:string;
  stages:readonly AdmissionStage[];safeUrl:(value:string)=>string;
  dateText:(value:string)=>string;text:(value:string)=>ReactNode;plainText:(value:string)=>string;actions:AdmissionsActions;
}
export interface AccountAdmissions {render:()=>void;reset:()=>void;confirmLeave:()=>boolean;retire:()=>void;active:()=>boolean}
