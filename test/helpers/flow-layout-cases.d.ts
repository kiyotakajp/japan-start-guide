import type {JSDOM} from 'jsdom';
export interface FlowFixture {w:JSDOM['window']&{JSGRouteFlow:{goPage:(name:string)=>void;go:(value:unknown)=>void;reset:()=>void}};d:Document;errors:unknown[];saves:unknown[];snapshot:(page:string)=>Record<string,unknown>;semantic:()=>unknown;answers:()=>string|null}
export function flowFixture(kind:string,language:'ru'|'en'|'jp'):Promise<FlowFixture>;
export function flowTick():Promise<void>;
export function closeFlowFixtures():void;
