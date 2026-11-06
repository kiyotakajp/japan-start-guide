import type {DOMWindow} from 'jsdom';
export function documentChromeFixture(options?:{page?:string;language?:string;denied?:boolean;setup?:(window:DOMWindow,document:Document)=>void}):Promise<{w:DOMWindow;d:Document;errors:string[];media:EventTarget;source:string;run:(code:string)=>unknown;flush:()=>Promise<void>;replay:()=>void;close:()=>Promise<void>}>;
