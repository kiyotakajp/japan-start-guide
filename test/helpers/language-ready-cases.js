import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {JSDOM,VirtualConsole} from 'jsdom';
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
export async function languageReadyCases({native=false}={}){
 const script=new Script(await read(native?'test/helpers/language-ready-native-source.txt':'dist/client/assets/language-ready-compat.js')),frames=[];
 for(const htmlLanguage of ['ru','en','ja'])for(const stored of [null,'ru','en','jp','constructor'])for(const api of [false,true])for(const denied of [false,true]){
  const errors=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(String(error)));
  const dom=new JSDOM('<!doctype html><html lang="'+htmlLanguage+'"><body><main>Source</main></body></html>',{url:'https://guide.example/move.html',runScripts:'outside-only',virtualConsole:console}),w=dom.window,d=w.document,storage=w.localStorage,signals=[],changes=[];
  if(stored!==null)storage.setItem('siteLanguage',stored);storage.setItem('unrelated-draft','keep');
  if(denied)Object.defineProperty(w,'localStorage',{get(){throw new w.DOMException('Unavailable','SecurityError');}});
  let language=htmlLanguage==='ja'?'jp':htmlLanguage;
  if(api)w.appI18n={getLanguage:()=>language,changeLanguage(value){changes.push(value);language=value;d.documentElement.lang=value==='jp'?'ja':value;d.querySelector('main').textContent=value;}};
  w.addEventListener('jsg:language-ready',event=>signals.push({detail:event.detail,htmlLanguage:d.documentElement.lang,main:d.querySelector('main').textContent}));
  const save=step=>frames.push({htmlLanguage,stored,api,denied,step,language,actual:d.documentElement.lang,main:d.querySelector('main').textContent,signals:structuredClone(signals),changes:[...changes],url:w.location.href,storage:Object.fromEntries(Object.keys(storage).sort().map(key=>[key,storage.getItem(key)]))});
  try{
   script.runInContext(dom.getInternalVMContext());save('installed');w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:false}));save('ordinary-show-ignored');
   w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));save('cached-show');storage.setItem('siteLanguage',stored==='jp'?'en':'jp');w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));save('other-page-preference');
   if(errors.length)throw Error(errors.join('\n'));
  }finally{w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));w.close();}
 }
 return frames;
}
