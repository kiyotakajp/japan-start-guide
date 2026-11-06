import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {JSDOM,VirtualConsole} from 'jsdom';
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
/** Independent original trace versus the actual compiled typed head and actual
 * React-SSR output. The new DOM keeps inactive SSR sections; compare only the
 * effective visible status, preserving every old message/control and state. */
export async function languageHeadCases({native=false}={}){
 const script=new Script(await read(native?'test/helpers/language-head-native-source.txt':'dist/client/assets/language-head-compat.js'));
 const markup=native?'':await read('dist/data/language-startup.html'),css=native?'':await read('assets/css/language-init.css'),frames=[];
 for(const language of [null,'ru','en','jp','invalid'])for(const theme of ['light','dark','invalid'])for(const lateBody of [false,true])for(const denied of [false,true]){
  const errors=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(String(error)));
  const dom=new JSDOM('<!doctype html><html lang="ru"><head></head><body>'+markup+'<main>Untranslated source</main></body></html>',{url:'https://guide.example/move.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document;
  if(css){const style=d.createElement('style');style.textContent=css;d.head.append(style);}
  const storage=w.localStorage;if(language!==null)storage.setItem('siteLanguage',language);storage.setItem('siteTheme',theme);storage.setItem('unrelated-draft','keep');
  if(denied)Object.defineProperty(w,'localStorage',{get(){throw new w.DOMException('Unavailable','SecurityError');}});
  let nextTimer=0;const timers=new Map();w.setTimeout=fn=>{const id=++nextTimer;timers.set(id,fn);return id;};w.clearTimeout=id=>timers.delete(id);
  const body=d.body;if(lateBody)body.remove();
  const visibleStatus=()=>native?d.querySelector('.language-startup'):[...d.querySelectorAll('.language-startup')].find(node=>w.getComputedStyle(node).display!=='none');
  const visibleText=node=>{if(node.nodeType===3)return node.textContent;if(node.nodeType!==1||w.getComputedStyle(node).display==='none')return '';return [...node.childNodes].map(visibleText).join('');};
  const save=step=>{const status=visibleStatus(),button=status?.lastElementChild;frames.push({language,theme,lateBody,denied,step,actual:d.documentElement.lang,renderedTheme:d.documentElement.dataset.theme,pending:d.documentElement.dataset.languagePending??null,status:status?{tag:status.tagName,lang:status.lang,className:status.className,text:native?status.firstElementChild.textContent:visibleText(status.firstElementChild),role:status.firstElementChild.getAttribute('role'),button:{text:button.textContent,hidden:native?button.hidden:w.getComputedStyle(button).display==='none',type:button.type}}:null,timers:timers.size,url:w.location.href,storage:Object.fromEntries(Object.keys(storage).sort().map(key=>[key,storage.getItem(key)]))});};
  try{
   script.runInContext(dom.getInternalVMContext());save('head-boot');
   if(lateBody){d.documentElement.append(body);await Promise.resolve();}save('body-available');
   w.dispatchEvent(new w.CustomEvent('jsg:language-ready',{detail:{language:'constructor'}}));save('invalid-ready-ignored');
   for(const[id,fn]of [...timers]){timers.delete(id);fn();}save('timeout');
   visibleStatus()?.querySelector('button')?.click();save('explicit-source-fallback');
   const next=language==='jp'?'en':'jp';storage.setItem('siteLanguage',next);w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));await Promise.resolve();save('bfcache-other-preference');
   d.documentElement.lang=next==='jp'?'ja':next;w.dispatchEvent(new w.CustomEvent('jsg:language-ready',{detail:{language:next}}));save('matching-ready');
   w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));save('pagehide-clears-timeout');
   if(errors.length)throw Error(errors.join('\n'));
  }finally{w.close();}
 }
 return frames;
}
