import type {DOMWindow} from 'jsdom';
export const moveProductionScripts:readonly string[];
export const settleMove:()=>Promise<void>;
export function productionMoveFixture(options?:{language?:'ru'|'en'|'jp';suffix?:string;accountLimit?:boolean;setup?:(window:DOMWindow)=>void;fetch?:(path:string,options:RequestInit)=>Promise<{ok:boolean;status:number;json:()=>Promise<unknown>}>}):Promise<{
 window:DOMWindow;document:Document;requests:{path:string;options:RequestInit}[];scrolls:unknown[];errors:string[];click:(selector:string)=>HTMLElement;reevaluate:()=>void;close:()=>Promise<void>;
}>;
