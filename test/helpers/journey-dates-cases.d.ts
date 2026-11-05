import type {JSDOM} from 'jsdom';
import type {Language} from '../../frontend/route/languages';
export interface DatesFixture {dom:JSDOM;w:Window & typeof globalThis & {JSGRouteFlow:{goPage:(page:string)=>void};JSGRouteLanguages:typeof import('../../frontend/route/language-entry');JSGStudyPlan:{schools:(catalogue:unknown)=>{id:string;name:string}[]};JSGGuideCatalog:unknown;appI18n:{changeLanguage:(language:Language)=>void};JSGJourneyDates:{update:(result:HTMLElement,controller:{state:()=>{city:string;school:string}},language:unknown)=>void}};d:Document;saved:unknown[];errors:unknown[];answers:()=>unknown}
export function datesFixture(kind:string,language:Language):Promise<DatesFixture>;
export function datesSnapshot(ctx:DatesFixture):{cardHash:string;cardExists:boolean;cardVisible:boolean;page:string|null;fields:Record<string,string|null>;hint:string};
export function datesSemantic(node:Node|null):unknown;
export function closeDatesFixtures():void;
export function datesTick():Promise<void>;
export function setDatesField(ctx:DatesFixture,selector:string,value:string):void;
