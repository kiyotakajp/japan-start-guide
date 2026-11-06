import {readFile} from 'node:fs/promises';
import {runInContext} from 'node:vm';
import {JSDOM,VirtualConsole} from 'jsdom';
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
export async function documentChromeFixture({page='move',language='ru',denied=false,setup}={}){
 const errors=[],console=new VirtualConsole();for(const kind of ['jsdomError','error','warn'])console.on(kind,value=>errors.push(String(value)));
 const dom=new JSDOM(await read(page+'.html'),{url:'https://guide.example/'+page+'.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document,context=dom.getInternalVMContext();
 const media=new w.EventTarget();w.matchMedia=()=>Object.assign(media,{matches:false,media:'(max-width: 1240px)',onchange:null,addListener(){},removeListener(){}});
 w.localStorage.setItem('siteLanguage',language);w.localStorage.setItem('unrelated-draft','keep');
 if(denied)Object.defineProperty(w,'localStorage',{get(){throw new w.DOMException('Unavailable','SecurityError');}});
 const run=code=>runInContext(code,context),source=await read('assets/js/site-ui.js');
 const flush=async()=>{await Promise.resolve();await new Promise(resolve=>w.setTimeout(resolve,0));await Promise.resolve();};
 run(await read('assets/js/script.js'));setup?.(w,d);run(await read('dist/test/document-chrome-runtime.js'));run(source);await flush();
 let closed=false;
 return {w,d,errors,media,run,flush,source,replay(){run(source);},async close(){if(closed)return;closed=true;w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));await flush();w.close();if(errors.length)throw Error(errors.join('\n'));}};
}
