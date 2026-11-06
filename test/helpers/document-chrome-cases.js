import {readFile} from 'node:fs/promises';
import {runInContext} from 'node:vm';
import {JSDOM,VirtualConsole} from 'jsdom';
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const technical=new Set(['data-travel-chrome-owned']);
function fingerprint(node){
 if(node.nodeType===3){const text=node.textContent.replace(/\s+/g,' ').trim();return text||null;}
 if(node.nodeType!==1)return null;
 return {tag:node.tagName,attributes:[...node.attributes].filter(attr=>!technical.has(attr.name)).map(attr=>[attr.name,attr.value]).sort(([a],[b])=>a.localeCompare(b)),children:[...node.childNodes].map(fingerprint).filter(value=>value!==null)};
}
/** The independent native capture and the actual compiled replacement use the
 * same real retained documents and unchanged preference API. No HTML renderer
 * is reproduced in the fixture. Formatting whitespace is the only text fold. */
export async function documentChromeCases({native=false,root='',script}={}){
 const source=path=>root?readFile(new URL(path,'file:///'+root.replaceAll('\\','/')+'/'),'utf8'):read(path);
 const frames=[];
 for(const page of ['move','personal-route','account']){
  const errors=[],virtualConsole=new VirtualConsole();virtualConsole.on('jsdomError',error=>errors.push(error.message));
  const dom=new JSDOM(await source(page+'.html'),{url:'https://guide.example/'+page+'.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole});
  const w=dom.window,d=w.document,context=dom.getInternalVMContext(),media=new w.EventTarget();
  w.matchMedia=()=>Object.assign(media,{matches:false,media:'(max-width: 1240px)',onchange:null,addListener(){},removeListener(){}});
  const flush=async()=>{await Promise.resolve();await new Promise(resolve=>w.setTimeout(resolve,0));await Promise.resolve();};
  const header=()=>d.querySelector('.site-refresh .header'),menu=()=>header().querySelector('.site-menu-toggle');
  const save=step=>{
   const focused=d.activeElement;
   frames.push({page,step,header:fingerprint(header()),skip:fingerprint(d.querySelector('.site-skip-link')),footer:fingerprint(d.querySelector('.footer')),
    language:d.documentElement.lang,theme:d.documentElement.dataset.theme,focus:focused?.closest('.header,.footer')?{tag:focused.tagName,href:focused.getAttribute('href'),language:focused.getAttribute('data-lang'),className:focused.className}:null,
    anchors:[...d.querySelectorAll('[data-chrome-test-details]')].map(node=>[node.id,node.open]),url:w.location.href,storage:Object.fromEntries(Object.keys(w.localStorage).sort().map(key=>[key,w.localStorage.getItem(key)]))});
  };
  try{
   d.body.insertAdjacentHTML('beforeend','<main id="chromeOutside" tabindex="-1"></main><details id="chromeAncestor" data-chrome-test-details><summary>Outer</summary><section id="chromeAnchor"><details id="chromeChild" data-reveal-anchor data-chrome-test-details><summary>Inner</summary></details></section></details><details id="tripBudgetDetails" data-chrome-test-details><summary>Budget</summary></details><a id="chromeBudgetLink" href="#tripBudgetCalculator">Budget</a>');
   d.addEventListener('click',event=>{if(event.target.closest?.('a[href]'))event.preventDefault();},true);
   runInContext(await source('assets/js/script.js'),context);
   if(native)runInContext(root?await source('assets/js/site-ui.js'):await read('test/helpers/document-chrome-native-source.txt'),context);
   else{runInContext(await read('dist/test/document-chrome-runtime.js'),context);runInContext(script??await read('dist/client/assets/site-ui-compat.js'),context);}
   await flush();save('installed');
   for(const y of [16,17,0]){Object.defineProperty(w,'scrollY',{configurable:true,value:y});w.dispatchEvent(new w.Event('scroll'));await flush();save('scroll-'+y);}
   menu().click();await flush();save('menu-open');
   const ordinary=new w.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true});menu().dispatchEvent(ordinary);await flush();save('ordinary-key');
   const escape=new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true});menu().dispatchEvent(escape);await flush();save('escape-'+escape.defaultPrevented);
   menu().click();d.getElementById('chromeOutside').click();await flush();save('outside-click');
   menu().click();menu().dispatchEvent(new w.FocusEvent('focusout',{bubbles:true,relatedTarget:d.getElementById('chromeOutside')}));await flush();save('keyboard-focus-out');
   menu().click();d.dispatchEvent(new w.Event('pointerdown',{bubbles:true}));menu().dispatchEvent(new w.FocusEvent('focusout',{bubbles:true,relatedTarget:d.getElementById('chromeOutside')}));await flush();save('pointer-focus-out');
   d.dispatchEvent(new w.Event('pointerup',{bubbles:true}));menu().dispatchEvent(new w.FocusEvent('focusout',{bubbles:true,relatedTarget:d.getElementById('chromeOutside')}));await flush();save('pointer-release');
   menu().click();d.dispatchEvent(new w.Event('pointerdown',{bubbles:true}));d.dispatchEvent(new w.Event('pointercancel',{bubbles:true}));menu().dispatchEvent(new w.FocusEvent('focusout',{bubbles:true,relatedTarget:d.getElementById('chromeOutside')}));await flush();save('pointer-cancel');
   menu().click();media.dispatchEvent(new w.Event('change'));await flush();save('breakpoint');
   menu().click();header().querySelector('.nav a[href="guide.html"]').click();await flush();save('navigation');
   for(const language of ['en','jp','ru']){
    menu().click();header().querySelector('[data-lang="'+language+'"]').click();await flush();save('locale-open-'+language);
    menu().click();header().querySelector('.theme-toggle').click();await flush();save('theme-'+language);
   }
   w.history.replaceState({},'','#chromeAnchor');w.dispatchEvent(new w.HashChangeEvent('hashchange'));await flush();save('nested-anchor');
   d.getElementById('chromeBudgetLink').click();await flush();save('budget-anchor');
   w.history.replaceState({},'','#%E0%A4%A');w.dispatchEvent(new w.HashChangeEvent('hashchange'));await flush();save('invalid-anchor');
   w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));menu().click();await flush();save('bfcache-menu-live');
   if(errors.length)throw Error(errors.join('\n'));
  }finally{w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));await flush();w.close();}
 }
 return frames;
}
