import type {LegacyI18n} from '../preferences/legacy';
import type {TravelPageController} from './page-contract';
import type {LandingBinding} from './landing-binding';
import type {TravelCurrencyApi} from './currency-controller';
import type {TripAccountPorts} from './trip-account-binding';
import type {Language} from '../lib/preferences';

export type TravelFinalizeWindow=Window & typeof globalThis & {
  appI18n?:Pick<LegacyI18n,'getLanguage'|'changeLanguage'>;
  JSGVisitorTools?:TravelCurrencyApi;
  JapanStartAccount?:TripAccountPorts['account'];JSGTripBudget?:TripAccountPorts['models'];
  JSGTripPlan?:{tasks:TripAccountPorts['tasks']};
  JSGTravelCalculator?:TravelPageController['calculator'];
};
export interface TravelFinalizeFactories {
  landing:(root:HTMLElement)=>Pick<LandingBinding,'completeBootstrap'>|null;
  currency:(root:HTMLElement,api:TravelCurrencyApi,language:()=>unknown)=>void;
  account:(root:HTMLElement,ports:TripAccountPorts)=>void;
}
export interface TravelFinalization {active:()=>boolean;retire:()=>void}
const documents=new WeakMap<Document,TravelFinalization>();
const validLanguage=(value:unknown):value is Language=>value==='ru'||value==='en'||value==='jp';

/** Ordered final effects, not another page/model owner. Classic compatibility
 * scripts remain for source fixtures; the production module calls these typed
 * factories directly after the visitor API is installed. No feature is copied. */
export function finalizeTravelPage(doc:Document,win:TravelFinalizeWindow,page:Pick<TravelPageController,'active'>|null,factories:TravelFinalizeFactories):TravelFinalization|null {
  if(win.document!==doc)return null;
  const previous=documents.get(doc);if(previous)return previous.active()?previous:null;
  if(!doc.body||!page?.active()||!factories||[factories.landing,factories.currency,factories.account].some(fn=>typeof fn!=='function'))return null;
  let retired=false;
  const active=()=>!retired&&win.document===doc&&page.active();
  const ready=()=>{
    if(!active())return;
    const raw=doc.documentElement.lang;
    const language=win.appI18n?.getLanguage()||(raw==='ja'?'jp':raw);
    win.dispatchEvent(new win.CustomEvent('jsg:language-ready',{detail:{language}}));
  };
  const restore=(event:PageTransitionEvent)=>{
    if(!event.persisted||!active())return;
    let language:unknown;
    try{language=win.localStorage.getItem('siteLanguage');}catch{/* Retain the live preference when storage is denied. */}
    if(validLanguage(language)&&win.appI18n?.getLanguage()!==language)win.appI18n?.changeLanguage(language);
    ready();
  };
  const retire=()=>{if(retired)return;retired=true;win.removeEventListener('pageshow',restore);win.removeEventListener('pagehide',hide);};
  const hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};
  const binding=Object.freeze({active,retire});documents.set(doc,binding);
  try{
    const main=doc.querySelector<HTMLElement>('.travel-page .tl-landing');
    if(main)factories.landing(main)?.completeBootstrap();
    const root=doc.getElementById('tripBudgetCalculator'),visitor=win.JSGVisitorTools;
    if(root&&visitor&&active())factories.currency(root,visitor,()=>win.appI18n?.getLanguage()||'ru');
    const account=win.JapanStartAccount,models=win.JSGTripBudget,plan=win.JSGTripPlan,calculator=win.JSGTravelCalculator;
    if(root&&account&&models&&plan&&calculator&&active())factories.account(root,{
      account,models,snapshot:()=>calculator.snapshot(),tasks:language=>plan.tasks(language),language:()=>win.appI18n?.getLanguage()||'ru'
    });
    if(!active()){retire();return null;}
    win.addEventListener('pageshow',restore);win.addEventListener('pagehide',hide);ready();return binding;
  }catch(error){retire();throw error;}
}
