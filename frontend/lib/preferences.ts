export type Language='ru'|'en'|'jp';
export type Theme='light'|'dark';
export interface PreferenceSnapshot {readonly language:Language;readonly theme:Theme}
export interface SitePreferences {
  readonly version:1;readonly document:Document;
  snapshot:()=>PreferenceSnapshot;subscribe:(listener:()=>void)=>()=>void;restore:()=>boolean;
  setLanguage:(language:unknown)=>boolean;setTheme:(theme:unknown)=>boolean;toggleTheme:()=>boolean;
  active:()=>boolean;retire:()=>void;
}
export type PreferenceWindow=Window & typeof globalThis & {JSGSitePreferences?:SitePreferences};
export const isLanguage=(value:unknown):value is Language=>value==='ru'||value==='en'||value==='jp';
export const isTheme=(value:unknown):value is Theme=>value==='light'||value==='dark';
export const serverPreferences:PreferenceSnapshot=Object.freeze({language:'ru',theme:'light'});
const documents=new WeakMap<Document,SitePreferences>();

/** Shared by React and classic compatibility entries. Only the document-scoped
 * service owns language/theme state and preference storage; it never edits UI. */
export function sitePreferences(win:PreferenceWindow):SitePreferences {
  const doc=win.document,previous=documents.get(doc);if(previous)return previous;
  const existing:unknown=win.JSGSitePreferences;
  if(existing!==undefined){
    if(!existing||typeof existing!=='object')throw Error('A different preference owner is already installed');
    const candidate=existing as Partial<SitePreferences>;
    if(candidate.version!==1||candidate.document!==doc||[candidate.snapshot,candidate.subscribe,candidate.restore,candidate.setLanguage,candidate.setTheme,candidate.toggleTheme,candidate.active,candidate.retire].some(value=>typeof value!=='function'))throw Error('A different preference owner is already installed');
    const owner=candidate as SitePreferences;documents.set(doc,owner);return owner;
  }
  const descriptor=Object.getOwnPropertyDescriptor(win,'JSGSitePreferences');
  if(descriptor&&!descriptor.configurable)throw Error('Preference owner slot is locked');
  let state=serverPreferences,retired=false,revision=0;
  const listeners=new Set<()=>void>();
  const active=()=>!retired&&win.document===doc&&Boolean(doc.documentElement?.isConnected);
  const read=(key:string):string|null|undefined=>{try{return win.localStorage.getItem(key);}catch{return undefined;}};
  const write=(key:string,value:string)=>{try{win.localStorage.setItem(key,value);}catch{/* Optional preference; never block a page. */}};
  function commit(next:PreferenceSnapshot,languageEvent:boolean,force=false){
    if(!active())return false;
    const changed=next.language!==state.language||next.theme!==state.theme;
    if(changed)state=Object.freeze({...next});
    const snapshot=state,version=++revision;
    doc.documentElement.lang=state.language==='jp'?'ja':state.language;
    doc.documentElement.dataset.theme=state.theme;
    doc.querySelector('meta[name="theme-color"]')?.setAttribute('content',state.theme==='dark'?'#101320':'#f4f6fc');
    if(changed||force)for(const listener of [...listeners])if(active()&&listeners.has(listener))listener();
    // A subscriber can retire or change language synchronously. Never emit the
    // superseded outer change after that newer state has already been applied.
    if(languageEvent&&active()&&revision===version&&state===snapshot)win.dispatchEvent(new win.CustomEvent('languageChanged',{detail:{language:state.language}}));
    return true;
  }
  function restore(){
    if(!active())return false;
    const language=read('siteLanguage'),theme=read('siteTheme');
    const next={language:language===undefined?state.language:isLanguage(language)?language:'ru',theme:theme===undefined?state.theme:isTheme(theme)?theme:'light'} as const;
    return commit(next,next.language!==state.language);
  }
  const storage=(event:StorageEvent)=>{if(event.key===null||event.key==='siteLanguage'||event.key==='siteTheme')restore();};
  const show=()=>restore();
  const hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};
  function retire(){if(retired)return;retired=true;listeners.clear();win.removeEventListener('storage',storage);win.removeEventListener('pageshow',show);win.removeEventListener('pagehide',hide);}
  const api:SitePreferences=Object.freeze({version:1,document:doc,snapshot:()=>state,
    subscribe(listener:()=>void){if(!active())return()=>{};listeners.add(listener);return()=>{listeners.delete(listener);};},restore,
    setLanguage(language:unknown){if(!active()||!isLanguage(language))return false;write('siteLanguage',language);return commit({...state,language},true,true);},
    setTheme(theme:unknown){if(!active()||!isTheme(theme))return false;write('siteTheme',theme);return commit({...state,theme},false);},
    toggleTheme(){return api.setTheme(state.theme==='dark'?'light':'dark');},active,retire});
  Object.defineProperty(win,'JSGSitePreferences',{configurable:true,value:api});documents.set(doc,api);
  win.addEventListener('storage',storage);win.addEventListener('pageshow',show);win.addEventListener('pagehide',hide);
  return api;
}
