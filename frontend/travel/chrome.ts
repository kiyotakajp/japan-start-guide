import type {DocumentChromeRuntime} from './TravelChrome';
import { createSiteHeaderController } from '../components/site-header-controller';
import { headerCopyKeys } from '../components/SiteHeaderView';
import type { HeaderCopyKey,HeaderOptions } from '../components/SiteHeaderView';
import { footerCopyKeys } from '../components/SiteFooterView';
import type { FooterCopyKey } from '../components/SiteFooterView';
import type { Language } from '../lib/i18n';
import { renderTravelChrome } from './TravelChrome';
import { availableTravelControl } from './controls';

type CopyKey = HeaderCopyKey | FooterCopyKey;
export interface TravelChromePorts {
  language:()=>unknown;translate:(key:CopyKey)=>unknown;
  setLanguage:(language:Language)=>void;toggleTheme:()=>void;
  afterPaint?:(headerHost:HTMLElement,footerHost:HTMLElement)=>void;
}
export interface TravelChromeBinding {active:()=>boolean;refresh:()=>boolean;retire:()=>void}
const bindings=new WeakMap<Document,TravelChromeBinding>();
const guideLabels={ru:'Гид',en:'Guide',jp:'ガイド'} as const;
/** Replace only unowned native chrome. The main page's existing clients join the same React tree. */
export function bindTravelChrome(doc:Document,ports:TravelChromePorts,runtime:DocumentChromeRuntime,options:HeaderOptions={page:'travel.html'}):TravelChromeBinding|null {
  const previous=bindings.get(doc);if(previous)return previous.active() && previous.refresh()?previous:null;
  const win=doc.defaultView,headers=doc.querySelectorAll<HTMLElement>('.site-refresh .header'),footers=doc.querySelectorAll<HTMLElement>('.site-refresh .footer'),skips=doc.querySelectorAll<HTMLAnchorElement>('body > .site-skip-link');
  if(!win || !doc.body || headers.length!==1 || footers.length!==1 || skips.length!==1 || headers[0]!.hasAttribute('data-travel-chrome-owned')
    || !ports || [ports.language,ports.translate,ports.setLanguage,ports.toggleTheme].some(value=>typeof value!=='function'))return null;
  function read():{language:Language;theme:'light'|'dark';copy:Record<CopyKey,string>}|null {
    try{const language=ports.language();if(language!=='ru' && language!=='en' && language!=='jp')return null;
      const copy={} as Record<CopyKey,string>;for(const key of new Set<CopyKey>([...headerCopyKeys,...footerCopyKeys])){
        const raw=ports.translate(key),value=key==='navGuide' && raw===key?guideLabels[language]:raw;
        if(typeof value!=='string'||!value.trim()||value.length>12000)return null;copy[key]=value;
      }
      return{language,theme:doc.documentElement.dataset.theme==='dark'?'dark' as const:'light' as const,copy};
    }catch{return null;}
  }
  let view=read();if(!view)return null;
  const oldHeader=headers[0]!,oldFooter=footers[0]!,oldSkip=skips[0]!,focused=doc.activeElement;
  const focusKind=focused instanceof win.HTMLElement && (oldHeader.contains(focused)||oldFooter.contains(focused)||focused===oldSkip)?focused:null;
  const footerFocus=oldFooter.contains(focusKind);
  const headerHost=doc.createElement('div'),footerHost=doc.createElement('div');
  for(const host of [headerHost,footerHost]){host.style.display='contents';host.dataset.travelChromeHost='';host.dataset.summaryRoot='';}
  oldSkip.before(headerHost);oldFooter.before(footerHost);
  const controller=createSiteHeaderController({open:oldHeader.classList.contains('is-menu-open')});
  const owner=runtime.joinTravelTree(headerHost,()=>{
    bindings.delete(doc);controller.stop();unsubscribe();observer.disconnect();win.removeEventListener('languageChanged',refresh);win.removeEventListener('hashchange',reveal);
    doc.removeEventListener('click',budgetLink);headerHost.remove();footerHost.remove();
  });
  if(!owner){headerHost.remove();footerHost.remove();return null;}
  function active(){return Boolean(owner?.active() && footerHost.isConnected);}
  function paint(){if(!active())return false;const value=view!;
    const rendered=owner!.render(renderTravelChrome(runtime,headerHost,footerHost,{...value,t:key=>value.copy[key],
      setLanguage:language=>{if(active())ports.setLanguage(language);},toggleTheme:()=>{if(active())ports.toggleTheme();}},key=>value.copy[key],controller,options));
    if(rendered)ports.afterPaint?.(headerHost,footerHost);return rendered;
  }
  function refresh(){if(!active())return false;const next=read();if(!next)return false;view=next;return paint();}
  function reveal(){
    if(!active())return;let id:string;try{id=decodeURIComponent(win!.location.hash.slice(1));}catch{return;}
    const target=doc.getElementById(id);if(!target)return;
    for(const details of target.querySelectorAll<HTMLDetailsElement>('details[data-reveal-anchor]'))details.open=true;
    for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent instanceof win!.HTMLDetailsElement)parent.open=true;
  }
  function budgetLink(event:MouseEvent){
    if(!active() || !(event.target instanceof win!.Element))return;
    const link=event.target.closest<HTMLAnchorElement>('a[href="#tripBudgetCalculator"]');
    if(link && availableTravelControl(link)){const details=doc.getElementById('tripBudgetDetails');if(details instanceof win!.HTMLDetailsElement)details.open=true;}
  }
  const observer=new win.MutationObserver(records=>{if(!active()){owner.retire();return;}if(records.some(record=>record.target===doc.documentElement))refresh();});
  const unsubscribe=controller.subscribe(paint);
  // Old nodes are native fallback markup, not React-owned children.
  oldHeader.remove();oldFooter.remove();oldSkip.remove();paint();controller.start(win);
  if(focusKind){const scope=options.legacyMetadata?(focusKind===oldSkip?doc:doc.querySelector(footerFocus?'.footer':'.header')!):footerFocus?footerHost:headerHost;
    const language=focusKind.getAttribute('data-lang'),href=focusKind.getAttribute('href');
    const role=focusKind===oldSkip?'site-skip-link':['site-menu-toggle','theme-toggle'].find(name=>focusKind.classList.contains(name));
    const node=Array.from(scope.querySelectorAll<HTMLElement>('a,button')).find(node=>language!==null?node.getAttribute('data-lang')===language
      :role?node.classList.contains(role):href!==null&&node.getAttribute('href')===href);
    node?.focus({preventScroll:true});
  }
  observer.observe(doc.body,{childList:true,subtree:true});observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-theme']});
  win.addEventListener('languageChanged',refresh);win.addEventListener('hashchange',reveal);doc.addEventListener('click',budgetLink);reveal();
  const binding={active,refresh,retire:owner.retire};bindings.set(doc,binding);return binding;
}
