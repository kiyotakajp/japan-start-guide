import type {DashboardState,AccountPlan} from './dashboard-contract';
import type {Language} from '../lib/preferences';
import type {plannerModel} from './planner-model';
import type {ReactNode} from 'react';
export type PlanType='move'|'study'|'travel'|'custom';
export type EntryType='expense'|'income'|'saving';
export interface LedgerPlan extends AccountPlan {planType:PlanType;incomeTotal?:number;expenseTotal?:number;startDate?:string|null}
export interface LedgerEntry {id:string;entryType:EntryType;category:string;amount:number;occurredOn:string;note?:string;planId?:string}
export interface LedgerState extends Omit<DashboardState,'plans'> {plans:LedgerPlan[];entries:LedgerEntry[];planFormMode:'new'|'edit'}
export interface PlanDraft {name:string;planType:string;currency:string;targetAmount:string;startDate:string;targetDate:string}
export interface EntryDraft {entryType:string;amount:string;category:string;occurredOn:string;note:string}
export interface LedgerRead {owner:string|null;epoch:number;read:number;revision:number}
export interface LedgerPorts {
 state:()=>LedgerState;language:()=>Language;ready:()=>boolean;t:(key:string,values?:Record<string,unknown>)=>string;
 money:(value:number,currency?:string)=>string;date:(value:string)=>string;today:()=>string;model:Pick<typeof plannerModel,'goal'|'entries'|'day'|'csv'>;
 api:(path:string,options?:{method?:string;body?:unknown})=>Promise<unknown>;refresh:()=>Promise<void>;renderAccount:()=>void;
 notice:(value:string,error?:boolean)=>void;error:(value:unknown)=>string;remember:()=>string|null;rememberPlan:(id:string)=>void;setView:(view:string,focus?:boolean)=>void;
 text:(value:string,language:Language)=>ReactNode;plainText:(value:string,language:Language)=>string;price:(value:string)=>{label:string;amount:number;low:number;range:boolean}|null;convert:(source:HTMLButtonElement,text:string)=>void;
}
export interface LedgerUi {plan:PlanDraft;entry:EntryDraft;editorId:string|null;editorVersion:number;planBusy:boolean;entryBusy:boolean;switching:boolean;pendingPlan:string;filter:string;search:string;milestone:number|null;milestonePlan:string|null;deleting:Set<string>}
export interface LedgerActions {open:(isNew:boolean,node:HTMLButtonElement)=>void;close:(node:HTMLButtonElement)=>void;field:(kind:'plan'|'entry',key:string,node:HTMLInputElement|HTMLSelectElement)=>void;savePlan:(node:HTMLFormElement)=>void;saveEntry:(node:HTMLFormElement)=>void;removePlan:(node:HTMLButtonElement)=>void;removeEntry:(entry:LedgerEntry,node:HTMLButtonElement)=>void;select:(node:HTMLSelectElement)=>void;filter:(node:HTMLSelectElement)=>void;search:(node:HTMLInputElement)=>void;milestone:(value:number,node:HTMLButtonElement)=>void;quick:(node:HTMLButtonElement)=>void;export:(node:HTMLButtonElement)=>void;convert:(source:HTMLButtonElement,text:string)=>void}
export interface LedgerPresentation {ports:LedgerPorts;ui:LedgerUi;state:LedgerState;plan:LedgerPlan|null;goal:ReturnType<typeof plannerModel.goal>;milestone:{percent:number;hint:string;reached:(value:number)=>boolean};entries:LedgerEntry[];spending:{total:number;rows:{category:string;amount:number;percent:number;tone:string}[]};actions:LedgerActions}
export interface AccountLedger {prepare:()=>void;render:()=>void;reset:()=>void;retire:()=>void;active:()=>boolean;open:(isNew?:boolean)=>void;close:()=>void;fillPlanForm:()=>void;prefill:(value:Partial<PlanDraft>)=>void;selectPlan:(id:string)=>Promise<boolean>;loadEntries:()=>Promise<void>;beginRead:()=>LedgerRead;readActive:(token:LedgerRead)=>boolean;acceptPlans:(value:unknown,token:LedgerRead)=>boolean;filtered:()=>LedgerEntry[];export:()=>void;savePlan:(form:HTMLFormElement)=>void;saveEntry:(form:HTMLFormElement)=>void;deletePlan:()=>void;deleteEntry:(id:string)=>void}
