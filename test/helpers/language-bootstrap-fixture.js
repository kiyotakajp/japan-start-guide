import {readFile} from 'node:fs/promises';
import {runInContext} from 'node:vm';
import {JSDOM,VirtualConsole} from 'jsdom';
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
export async function languageBootstrapFixture({language='jp',denied=false}={}){
 const [markup,css,head,ready]=await Promise.all(['dist/data/language-startup.html','assets/css/language-init.css','assets/js/theme-init.js','assets/js/language-ready.js'].map(read));
 const errors=[],console=new VirtualConsole();for(const kind of ['jsdomError','warn','error'])console.on(kind,value=>errors.push(String(value)));
 const dom=new JSDOM('<!doctype html><html lang="ru"><head><style>'+css+'</style></head><body>'+markup+'<main id="sourceMain">Untranslated source</main></body></html>',{url:'https://guide.example/move.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console});
 const w=dom.window,d=w.document,storage=w.localStorage;storage.setItem('siteLanguage',language);storage.setItem('siteTheme','dark');storage.setItem('unrelated-draft','keep');
 if(denied)Object.defineProperty(w,'localStorage',{get(){throw new w.DOMException('Unavailable','SecurityError');}});
 let next=0;const timers=new Map();w.setTimeout=callback=>{const id=++next;timers.set(id,callback);return id;};w.clearTimeout=id=>timers.delete(id);
 const run=code=>runInContext(code,dom.getInternalVMContext()),statuses=()=>[...d.querySelectorAll('.language-startup')].filter(node=>w.getComputedStyle(node).display!=='none');
 run(head);
 return{w,d,storage,timers,errors,run,head,ready,statuses,expire(){for(const[id,callback]of [...timers]){timers.delete(id);callback();}},signal(language){w.dispatchEvent(new w.CustomEvent('jsg:language-ready',{detail:{language}}));},close(){w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));w.close();if(errors.length)throw Error(errors.join('\n'));}};
}
