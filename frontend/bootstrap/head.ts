import {isLanguage} from '../lib/preferences';
import type {Language} from '../lib/preferences';

export interface LanguageHead {readonly version:1;readonly document:Document;active:()=>boolean;reveal:()=>void;retire:()=>void}
export type LanguageHeadWindow=Window & typeof globalThis & {JSGLanguageHead?:LanguageHead};

/** Synchronous platform boundary only: no body nodes, translated copy, HTML
 * builders, preference writes or network. The React-SSR status already exists
 * in the served document; CSS can reveal it before any client renderer starts. */
export function mountLanguageHead(doc:Document,win:LanguageHeadWindow):LanguageHead|null {
 if(win.document!==doc||!doc.documentElement)return null;
 const previous=win.JSGLanguageHead;
 if(previous)return previous.version===1&&previous.document===doc&&[previous.active,previous.reveal,previous.retire].every(value=>typeof value==='function')?previous:null;
 const html=doc.documentElement;
 try{html.dataset.theme=win.localStorage.getItem('siteTheme')==='dark'?'dark':'light';}catch{html.dataset.theme='light';}
 const preferred=(fallback:Language):Language=>{try{const value=win.localStorage.getItem('siteLanguage');return isLanguage(value)?value:'ru';}catch{return fallback;}};
 const actual=()=>html.lang==='ja'?'jp':html.lang;
 let desired=preferred('ru'),timer:number|undefined,retired=false;
 const active=()=>!retired&&win.document===doc&&html.isConnected;
 const clear=()=>{if(timer!==undefined){win.clearTimeout(timer);timer=undefined;}};
 function reveal(){if(!active())return;clear();delete html.dataset.languagePending;delete html.dataset.languageFailed;}
 function begin(language:Language){
  if(!active())return;reveal();desired=language;html.dataset.languagePending=language;
  timer=(win as Window).setTimeout(()=>{timer=undefined;if(active())html.dataset.languageFailed='true';},8000);
 }
 function ready(event:Event){
  if(!active()||!html.hasAttribute('data-language-pending'))return;
  const language=(event as CustomEvent<{language?:unknown}>).detail?.language;
  if(isLanguage(language)&&language===preferred(desired)&&actual()===language)reveal();
 }
 function show(event:PageTransitionEvent){if(!active()||!event.persisted)return;const language=preferred(desired);if(actual()!==language)begin(language);else reveal();}
 function hide(event:PageTransitionEvent){clear();if(!event.persisted)retire();}
 function dismiss(event:MouseEvent){
  if(!active()||!html.hasAttribute('data-language-failed')||!(event.target instanceof win.Element))return;
  const button=event.target.closest<HTMLButtonElement>('button[data-language-startup-dismiss]');
  if(button?.isConnected&&!button.disabled&&!button.closest('[inert]')&&button.closest('[data-language-startup]')?.getAttribute('data-language-startup')===desired)reveal();
 }
 function retire(){if(retired)return;retired=true;clear();win.removeEventListener('jsg:language-ready',ready);win.removeEventListener('pageshow',show);win.removeEventListener('pagehide',hide);doc.removeEventListener('click',dismiss);}
 const api:LanguageHead=Object.freeze({version:1,document:doc,active,reveal,retire});
 Object.defineProperty(win,'JSGLanguageHead',{value:api,configurable:true});
 win.addEventListener('jsg:language-ready',ready);win.addEventListener('pageshow',show);win.addEventListener('pagehide',hide);doc.addEventListener('click',dismiss);
 if(desired!=='ru')begin(desired);return api;
}
