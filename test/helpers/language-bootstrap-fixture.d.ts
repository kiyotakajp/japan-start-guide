import type {DOMWindow} from 'jsdom';
export function languageBootstrapFixture(options?:{language?:string;denied?:boolean}):Promise<{w:DOMWindow;d:Document;storage:Storage;timers:Map<number,()=>void>;errors:string[];run:(source:string)=>unknown;head:string;ready:string;statuses:()=>HTMLElement[];expire:()=>void;signal:(language:unknown)=>void;close:()=>void}>;
