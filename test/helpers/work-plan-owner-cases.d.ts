import type {Language} from '../../frontend/route/languages';
export interface WorkPlanOriginalFrame {language:Language;id:string;step:string;[key:string]:unknown}
export function workPlanSemantic(node:Node):unknown;
export function workPlanFrames(language:Language,profiles:readonly {id:string;[key:string]:unknown}[],verify:(frame:WorkPlanOriginalFrame)=>void):Promise<WorkPlanOriginalFrame[]>;
