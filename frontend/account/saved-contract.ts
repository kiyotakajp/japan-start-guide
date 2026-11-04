import type {ReactNode} from 'react';
import type {Language} from '../lib/preferences';
import type {RouteSavedItem} from './route-contract';
import type {accountCityPhoto} from './visuals-model';
export interface SavedRecord extends Omit<RouteSavedItem,'itemKey'> {itemKey?:string;personalNote?:string;progressStatus?:string;noteVersion?:number}
export interface SavedState {user:{id:string}|null;savedItems:SavedRecord[];savedCursor:string|null;savedLoading:boolean;checklistItems:{category?:string;itemKey?:string;[key:string]:unknown}[]}
export type NoteStatus='saved'|'exploring'|'contacted'|'replied'|'chosen';
export interface NoteSnapshot {note:string;status:NoteStatus;version:number}
export interface NoteDraft {base:NoteSnapshot;note:string;status:NoteStatus;open:boolean;busy:boolean;done:boolean;error:'failed'|'missing'|null;conflict:SavedRecord|null}
export interface SavedDestination {href:string;key:string;external?:boolean}
export interface SavedCard {item:SavedRecord;title:string;city:string;meta:string;stamp:string;destination:SavedDestination;photo:ReturnType<typeof accountCityPhoto>;draft:NoteDraft}
export interface SavedPorts {
 state:()=>SavedState;language:()=>Language;view:()=>unknown;ready:()=>boolean;
 t:(key:string,replacements?:Record<string,unknown>)=>string;notice:(message:string,error?:boolean)=>void;error:(error:unknown)=>string;
 api:(path:string,options?:{method?:string;body?:unknown})=>Promise<unknown>;
 filter:(items:SavedRecord[],filter:string,search:string)=>SavedRecord[];safeLink:(value:unknown)=>string|null;
 displayTitle:(item:SavedRecord,language:Language)=>string;cityLabel:(value:unknown,language:Language)=>string;
 workCity:(value:unknown,answers:Record<string,unknown>)=>unknown;tripCity:(value:unknown,answers:Record<string,unknown>)=>unknown;
 photo:typeof accountCityPhoto;text:(value:string,language:Language)=>ReactNode;
 price:(text:string)=>{label:string;amount:number;low:number;range:boolean}|null;convert:(source:HTMLButtonElement,text:string)=>void;
 taskImport:(items:import('./dashboard-contract').TaskImport[])=>Promise<boolean>;
 metrics:()=>void;checklist:()=>void;route:()=>void;guide:()=>void;
}
export interface SavedActions {
 filter:(source:HTMLSelectElement)=>void;search:(source:HTMLInputElement)=>void;display:(value:'list'|'cards',source:HTMLButtonElement)=>void;
 more:(source:HTMLButtonElement)=>void;task:(item:SavedRecord,source:HTMLButtonElement)=>void;remove:(item:SavedRecord,source:HTMLButtonElement)=>void;
 edit:(item:SavedRecord,source:HTMLTextAreaElement|HTMLSelectElement)=>void;toggle:(item:SavedRecord,source:HTMLDetailsElement)=>void;
 cancel:(item:SavedRecord,source:HTMLButtonElement)=>void;submit:(item:SavedRecord,source:HTMLFormElement)=>void;resolve:(item:SavedRecord,mine:boolean,source:HTMLButtonElement)=>void;
 convert:(source:HTMLButtonElement,text:string)=>void;
}
export interface SavedView {language:Language;ports:SavedPorts;items:SavedCard[];recent:SavedCard[];total:number;cursor:boolean;loading:boolean;filter:string;search:string;display:'list'|'cards';pending:ReadonlySet<string>;actions:SavedActions}
export interface AccountSaved {prepare:()=>void;render:()=>void;recent:()=>void;reset:()=>void;retire:()=>void;active:()=>boolean;hasUnsaved:()=>boolean;confirmLeave:()=>boolean;destination:(item:SavedRecord)=>SavedDestination;sync:(owner:string|null,items?:SavedRecord[])=>void}
