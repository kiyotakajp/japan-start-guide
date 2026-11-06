import {readFile} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';
import {runBrowserScript} from './browser-fixtures.js';
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const html=await read('dist/pages/move.html'),document=new JSDOM(html).window.document;
const paths=[...document.querySelectorAll('script[src]')].map(script=>script.getAttribute('src').split('?')[0]);
const sources=await Promise.all(paths.map(path=>read(path==='assets/js/move.js'?'dist/client/assets/move-page-react.js':path.startsWith('/react-assets/')?path.replace('/react-assets/','dist/client/'):path.replace(/^\//,''))));
document.defaultView.close();
export const moveProductionScripts=Object.freeze(paths);
export const settleMove=async()=>{for(let turn=0;turn<2;turn++){await new Promise(resolve=>setTimeout(resolve,0));for(let tick=0;tick<3;tick++)await new Promise(setImmediate);}};

/** Real composed boot order and services. Only layout, storage setup and HTTP
 * responses are synthetic. No request leaves this isolated VM fixture. */
export async function productionMoveFixture({language='ru',suffix='',accountLimit=false,setup,fetch:respond}={}){
 const errors=[],requests=[],scrolls=[],console=new VirtualConsole();
 console.on('jsdomError',error=>errors.push(String(error)));console.on('error',error=>errors.push(String(error)));console.on('warn',error=>errors.push(String(error)));
 const dom=new JSDOM(html,{url:'https://guide.example/move.html'+suffix,runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document;
 w.localStorage.setItem('siteLanguage',language);
 w.HTMLElement.prototype.scrollIntoView=function(options){scrolls.push({id:this.id,options});};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close=function(){if(this.open){this.open=false;this.dispatchEvent(new w.Event('close'));}};
 w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
 w.addEventListener('error',event=>errors.push(String(event.error)));
 w.fetch=async(path,options={})=>{
  requests.push({path,options});if(respond)return respond(path,options);
  if(path==='/api/auth/me')return{ok:accountLimit,status:accountLimit?200:401,json:async()=>accountLimit?{csrfToken:'synthetic-only'}:{}};
  if(path==='/api/exchange-rates')return{ok:true,status:200,json:async()=>({base:'JPY',rates:{USD:{rate:0.006,date:'2026-11-06'},RUB:{rate:0.5,date:'2026-11-06'}}})};
  if(accountLimit&&path==='/api/saved-items')return{ok:false,status:409,json:async()=>({error:{code:'SAVED_LIMIT_REACHED'}})};
  throw Error('Unexpected synthetic move request: '+String(path));
 };
 setup?.(w);
 try{for(const source of sources)runBrowserScript(source,dom.getInternalVMContext());await settleMove();}
 catch(error){w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));w.close();throw error;}
 const click=selector=>{const target=d.querySelector(selector);if(!target)throw Error('Missing production move control '+selector);target.click();return target;};
 let closed=false;
 return{window:w,document:d,requests,scrolls,errors,click,reevaluate(){runBrowserScript(sources[paths.indexOf('assets/js/move.js')],dom.getInternalVMContext());},async close(){if(closed)return;closed=true;w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));w.close();await settleMove();if(errors.length)throw Error(errors.join('\n'));}};
}
