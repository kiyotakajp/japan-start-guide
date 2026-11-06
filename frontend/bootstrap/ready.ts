import {isLanguage} from '../lib/preferences';
import type {Language} from '../lib/preferences';

interface LanguageReady {readonly version:1;readonly document:Document;active:()=>boolean;retire:()=>void}
export type LanguageReadyWindow=Window & typeof globalThis & {
 JSGLanguageReady?:LanguageReady;
 appI18n?:{getLanguage?:()=>unknown;changeLanguage?:(language:Language)=>void};
};
/** Ordered final readiness/lifecycle adapter. It never renders, changes answers
 * or owns language preferences; the existing preference API does that work. */
export function mountLanguageReady(doc:Document,win:LanguageReadyWindow):LanguageReady|null {
 if(win.document!==doc)return null;
 const previous=win.JSGLanguageReady;if(previous)return previous.version===1&&previous.document===doc&&[previous.active,previous.retire].every(value=>typeof value==='function')?previous:null;
 let retired=false;const active=()=>!retired&&win.document===doc;
 function ready(){if(!active())return;const language=win.appI18n?.getLanguage?.()||(doc.documentElement.lang==='ja'?'jp':doc.documentElement.lang);win.dispatchEvent(new win.CustomEvent('jsg:language-ready',{detail:{language}}));}
 function restore(event:PageTransitionEvent){
  if(!active()||!event.persisted)return;let language:unknown;
  try{language=win.localStorage.getItem('siteLanguage');}catch{/* Retain the live in-memory language. */}
  if(isLanguage(language)&&win.appI18n?.getLanguage?.()!==language)win.appI18n?.changeLanguage?.(language);ready();
 }
 function hide(event:PageTransitionEvent){if(!event.persisted)retire();}
 function retire(){if(retired)return;retired=true;win.removeEventListener('pageshow',restore);win.removeEventListener('pagehide',hide);}
 const api:LanguageReady=Object.freeze({version:1,document:doc,active,retire});Object.defineProperty(win,'JSGLanguageReady',{value:api,configurable:true});
 win.addEventListener('pageshow',restore);win.addEventListener('pagehide',hide);ready();return api;
}
