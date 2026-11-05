import type {Language} from '../../frontend/route/languages';
export interface TripPlanOriginalFrame{language:Language;id:string;step:string;[key:string]:unknown}
export interface TripPlanSummaryFrame{language:Language;variant:string;input:Record<string,unknown>;answers:Record<string,unknown>;model:string;html:string}
export function tripPlanSemantic(node:Node,standalone?:boolean):unknown;
export function tripPlanFrames(language:Language,profiles:readonly{id:string;[key:string]:unknown}[],verify:(frame:TripPlanOriginalFrame)=>void):Promise<TripPlanOriginalFrame[]>;
export function tripPlanSummaryFrames(language:Language,cases:readonly TripPlanSummaryFrame[],verify:(frame:TripPlanSummaryFrame)=>void):Promise<TripPlanSummaryFrame[]>;
