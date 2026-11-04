import type {ReactNode} from 'react';
import type {Language} from '../lib/preferences';
import type {HousingDataApi,HousingField,HousingType,HousingReference,HousingExample} from './model';
export interface HousingApplication {housing:HousingType;rent:number;reference:Pick<HousingReference,'id'|'rent'>|null}
export interface HousingContext {language?:Language;city?:unknown;months?:unknown;housing?:unknown;rent?:unknown;school?:{name?:string;url?:unknown}|null;travel?:boolean;routeUrl?:string;onApply?:(value:HousingApplication)=>unknown}
export interface HousingPorts {
 window:Window & typeof globalThis;data:HousingDataApi;now:()=>number;
 cityLabel:(city:string,language:Language)=>string;text:(value:string,language:Language)=>ReactNode;
 price:(text:string)=>{label:string;amount:number;low:number;range:boolean}|null;
 convert:(source:HTMLButtonElement,text:string)=>void;
}
export interface HousingGuideProps {context:HousingContext;ports:HousingPorts;host:()=>HTMLElement|null;active:()=>boolean}
export interface HousingInputValue {value:string;invalid:boolean;badInput:boolean}
export type HousingFields=Record<HousingField,HousingInputValue>;
export interface HousingConfirmation {rent:number;oldRent:number|null;reference:HousingApplication['reference'];version:number}
export interface HousingUi {selected:HousingType;city:string;fields:HousingFields;estimated:boolean;applied:boolean;filled:boolean;confirmation:HousingConfirmation|null;confirmOpen:boolean}
export interface HousingGuideActions {
 register:(field:HousingField,node:HTMLInputElement|null)=>void;
 input:(field:HousingField,source:HTMLInputElement)=>void;city:(source:HTMLSelectElement)=>void;
 type:(value:HousingType,source:HTMLButtonElement)=>void;fill:(source:HTMLButtonElement)=>void;
 request:(source:HTMLButtonElement)=>void;confirm:(yes:boolean,source:HTMLButtonElement)=>void;
 convert:(source:HTMLButtonElement,text:string)=>void;
}
export interface HousingGuideBinding {update:(context:Partial<HousingContext>)=>void;retire:()=>void;active:()=>boolean}
export interface HousingGuideApi {mount:(host:HTMLElement,initial:HousingContext)=>HousingGuideBinding|null;View:(props:HousingGuideProps)=>ReactNode}
export type HousingDisplayRange=Pick<HousingExample,'low'|'high'>;
