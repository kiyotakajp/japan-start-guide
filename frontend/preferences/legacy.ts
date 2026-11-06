import {sitePreferences} from '../lib/preferences';
import type {Language,PreferenceWindow,SitePreferences} from '../lib/preferences';
import {legacyMessages} from './legacy-copy';

export type LegacyDictionary=Record<Language,Record<string,string>>;
export interface LegacyI18n {
  t:(key:string)=>string;getLanguage:()=>Language;changeLanguage:(language:unknown)=>void;
  translatePage:()=>void;toggleTheme:()=>void;
}
export type LegacyPreferenceWindow=PreferenceWindow & {appI18n?:LegacyI18n};
export interface LegacyPreferencesBinding {readonly preferences:SitePreferences;readonly dictionary:LegacyDictionary;readonly api:LegacyI18n;active:()=>boolean;retire:()=>void}
const documents=new WeakMap<Document,LegacyPreferencesBinding>();
const titleKeys:Readonly<Record<string,string>>={'':'pageTitleHome','index.html':'pageTitleHome','move.html':'pageTitleMove','travel.html':'pageTitleTravel','services.html':'pageTitleServices'};
const ownedSelector='#react-root,[data-travel-react-root],[data-travel-chrome-owned],[data-trip-plan-owned],[data-move-page-owned],[data-move-dialog-owned],.account-sync-notice,'+[
  '[data-account-auth-owned]','[data-account-navigation-owned]','[data-account-status-owned]','[data-account-dashboard-owned]','[data-account-ledger-owned]','[data-account-saved-owned]','[data-account-housing-owned]','[data-account-route-owned]','[data-account-guide-tools-owned]','[data-account-admissions-owned]','[data-account-neighborhood-owned]','[data-account-arrival-owned]'
].join(',');
/** A temporary adapter for still-native pages and their unowned startup HTML.
 * React roots are excluded; this module never edits a React-owned UI subtree. */
export function bindLegacyPreferences(doc:Document,win:LegacyPreferenceWindow):LegacyPreferencesBinding|null {
  const previous=documents.get(doc);if(previous)return previous.active()?previous:null;
  if(win.document!==doc||!doc.documentElement||win.appI18n)return null;
  const names=['translations','currentLanguage','currentTheme','t','translatePage','changeLanguage','applyTheme','toggleTheme','appI18n'] as const;
  for(const name of names){const descriptor=Object.getOwnPropertyDescriptor(win,name);if(descriptor&&!descriptor.configurable)return null;}
  const preferences=sitePreferences(win);
  if(!preferences.active())return null;
  const dictionary:LegacyDictionary={ru:{...legacyMessages.ru},en:{...legacyMessages.en},jp:{...legacyMessages.jp}};
  let disposed=false;
  const active=()=>!disposed&&preferences.active()&&win.document===doc;
  const unowned=(node:Element)=>node.ownerDocument===doc&&!node.closest(ownedSelector);
  const word=(language:Language,key:string)=>Object.hasOwn(dictionary[language],key)&&typeof dictionary[language][key]==='string'?dictionary[language][key]:undefined;
  const t=(key:string)=>typeof key==='string'?(word(preferences.snapshot().language,key)||word('ru',key)||key):'';
  function draw(){
    if(!active())return;
    const {language,theme}=preferences.snapshot();
    for(const [attribute,target]of [['data-i18n','textContent'],['data-i18n-placeholder','placeholder'],['data-i18n-title','title'],['data-i18n-alt','alt'],['data-i18n-aria-label','aria-label'],['data-i18n-content','content']] as const){
      for(const element of doc.querySelectorAll<HTMLElement>(`[${attribute}]`)){
        if(!unowned(element))continue;const key=element.getAttribute(attribute),value=key===null?undefined:word(language,key);if(!value)continue;
        if(target==='textContent')element.textContent=value;else element.setAttribute(target,value);
      }
    }
    for(const button of doc.querySelectorAll<HTMLElement>('.lang-btn')){
      if(!unowned(button))continue;
      button.classList.toggle('active',button.getAttribute('data-lang')===language);
    }
    for(const button of doc.querySelectorAll<HTMLElement>('.theme-toggle')){
      if(!unowned(button))continue;
      button.dataset.theme=theme;button.setAttribute('aria-label',t('themeToggleLabel'));button.title=t('themeToggleLabel');
    }
    const path=(win.location.pathname.split('/').pop()||'index.html').toLowerCase(),key=Object.hasOwn(titleKeys,path)?titleKeys[path]:undefined;
    if(key)doc.title=t(key);
  }
  const api:LegacyI18n=Object.freeze({t,getLanguage:()=>preferences.snapshot().language,
    changeLanguage(language:unknown){if(active())preferences.setLanguage(language);},translatePage:draw,
    toggleTheme(){if(active())preferences.toggleTheme();}});
  const descriptors:PropertyDescriptorMap={
    translations:{get:()=>dictionary},currentLanguage:{get:api.getLanguage,set:api.changeLanguage},
    currentTheme:{get:()=>preferences.snapshot().theme,set:(theme:unknown)=>{if(active())preferences.setTheme(theme);}},
    t:{value:t},translatePage:{value:draw},changeLanguage:{value:api.changeLanguage},
    applyTheme:{value:(theme:unknown)=>{if(active())preferences.setTheme(theme);}},toggleTheme:{value:api.toggleTheme},appI18n:{value:api}
  };
  for(const descriptor of Object.values(descriptors)){descriptor.configurable=true;descriptor.enumerable=true;if('value'in descriptor)descriptor.writable=true;}
  Object.defineProperties(win,descriptors);
  const listeners:[EventTarget,string,EventListener][]=[];
  const listen=(target:EventTarget,name:string,callback:EventListener)=>{target.addEventListener(name,callback);listeners.push([target,name,callback]);};
  const enabled=(node:HTMLElement)=>active()&&node.isConnected&&unowned(node)&&!node.matches(':disabled')&&!node.closest('[inert],[hidden],fieldset[disabled]');
  for(const button of doc.querySelectorAll<HTMLElement>('.lang-btn'))if(unowned(button))listen(button,'click',()=>{if(enabled(button))api.changeLanguage(button.getAttribute('data-lang'));});
  for(const button of doc.querySelectorAll<HTMLElement>('.theme-toggle'))if(unowned(button))listen(button,'click',()=>{if(enabled(button))api.toggleTheme();});
  listen(doc,'click',event=>{
    if(!active()||!(event instanceof win.MouseEvent)||!(event.target instanceof win.Element)||event.button!==0)return;
    const link=event.target.closest<HTMLAnchorElement>('a[href]');if(!link||link.target==='_blank'||link.hasAttribute('download')||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const href=link.getAttribute('href');if(!href||href.startsWith('#'))return;
    let target:URL;try{target=new win.URL(href,win.location.href);}catch{return;}
    if(target.origin!==win.location.origin)return;
    const current=new win.URL(win.location.href),normalize=(path:string)=>path.replace(/\/index\.html$/,'/');
    if(normalize(target.pathname)===normalize(current.pathname)&&target.search===current.search&&target.hash===current.hash)event.preventDefault();
  });
  const card=doc.getElementById('projectFlipCard');
  if(card&&unowned(card)){
    const toggle=()=>{if(enabled(card)){const flipped=card.classList.toggle('is-flipped');card.setAttribute('aria-pressed',String(flipped));}};
    listen(card,'click',event=>{if(event.target instanceof win.Element&&!event.target.closest('a,button,input,textarea,select'))toggle();});
    listen(card,'keydown',event=>{if(event instanceof win.KeyboardEvent&&(event.key==='Enter'||event.key===' ')){event.preventDefault();toggle();}});
  }
  const unsubscribe=preferences.subscribe(draw);
  function retire(){if(disposed)return;disposed=true;unsubscribe();for(const[target,name,callback]of listeners)target.removeEventListener(name,callback);listeners.length=0;}
  listen(win,'pagehide',event=>{if(event instanceof win.PageTransitionEvent&&!event.persisted)retire();});
  const binding:LegacyPreferencesBinding=Object.freeze({preferences,dictionary,api,active,retire});documents.set(doc,binding);
  try{
    preferences.restore();draw();
    // Preserve classic-page startup defaults and its post-dictionary notification.
    preferences.setTheme(preferences.snapshot().theme);api.changeLanguage(preferences.snapshot().language);
    return binding;
  }catch(error){retire();throw error;}
}
