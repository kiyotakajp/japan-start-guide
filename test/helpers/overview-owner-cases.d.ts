import type {JSDOM} from 'jsdom';
export interface OverviewFixture {w:JSDOM['window'];d:Document;answers:()=>string|null;errors:unknown[];saves:unknown[]}
export function overviewFixture(kind:string,language:'ru'|'en'|'jp'):Promise<OverviewFixture>;
export function overviewTick():Promise<void>;
export function closeOverviewFixtures():void;
export function overviewHash(value:unknown):string;
export function overviewModels(f:OverviewFixture,kind:string,language:string):Record<string,unknown>;
export function overviewSnapshot(f:OverviewFixture,kind:string,language:string,step:string,prints:number):Record<string,unknown>;
