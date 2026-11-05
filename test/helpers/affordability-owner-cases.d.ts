import type {JSDOM} from 'jsdom';
import type {AffordabilityState} from '../../frontend/route/affordability-model';
export function affordabilityServices():unknown;
export function affordabilityModelResults(inputs:{index:number;input:unknown}[]):Record<string,unknown>[];
export function affordabilityFixture(language:'ru'|'en'|'jp'):Promise<{w:JSDOM['window'];d:Document;errors:unknown[];mounted:{section:HTMLElement;update:()=>void};base:AffordabilityState;snapshot:(step:string)=>Record<string,unknown>;state:()=>AffordabilityState;setState:(value:AffordabilityState)=>void;setBusy:(value:boolean)=>void;writes:()=>number}>;
export function closeAffordabilityFixtures():void;
