import type { MouseEvent } from 'react';
import type { Language } from '../lib/i18n';
import type { TripCalculatorRuntime } from './calculator';
import { availableTravelControl } from './controls';
import { landingCopy, landingDictionaryKeys } from './landing-copy';
import type { LandingDictionaryKey } from './landing-copy';
import { renderTravelLanding } from './TravelLanding';

export interface LandingPorts { language:()=>unknown; translate:(key:LandingDictionaryKey)=>unknown; activate:(mode:'build'|'routes',options:{scroll:false})=>void }
export interface LandingBinding { active:()=>boolean; refresh:()=>boolean; retire:()=>void }
type LandingHosts=Record<'hero'|'planning'|'build'|'routes'|'video'|'shortcuts',HTMLElement>;
export interface LandingPresentation {
  language:Language; dictionary:Record<LandingDictionaryKey,string>; hosts:LandingHosts; posterFallback:boolean;
  posterRef:(node:HTMLImageElement|null)=>void; posterCheck:(node:HTMLImageElement,error:boolean)=>void;
  activate:(event:MouseEvent<HTMLAnchorElement>,mode:'build'|'routes')=>void;
}
const bindings=new WeakMap<HTMLElement,LandingBinding>();
export function bindTravelLanding(root:HTMLElement,ports:LandingPorts,runtime:TripCalculatorRuntime):LandingBinding|null {
  const previous=bindings.get(root);if(previous)return previous.active() && previous.refresh()?previous:null;
  const win=root.ownerDocument.defaultView;
  if(!win || !root.isConnected || !ports || [ports.language,ports.translate,ports.activate].some(value=>typeof value!=='function'))return null;
  const selectors={hero:'.tl-hero',planning:'.travel-mode-head',build:'button.travel-mode-card[data-travel-target="buildTripSection"]',routes:'button.travel-mode-card[data-travel-target="readyRoutes"]',video:'.tl-video',shortcuts:'.tl-shortcuts'} as const;
  const hosts={} as LandingHosts;
  for(const key of Object.keys(selectors) as (keyof LandingHosts)[]){const matches=root.querySelectorAll<HTMLElement>(selectors[key]);if(matches.length!==1)return null;hosts[key]=matches[0]!;}
  const targets=Object.values(hosts);if(targets.some(host=>targets.some(other=>other!==host && other.contains(host))))return null;
  const read=()=>{
    try{const value=ports.language(),language:Language=value==='en'||value==='jp'?value:'ru',dictionary={} as LandingPresentation['dictionary'];
      for(const key of landingDictionaryKeys){const value=ports.translate(key);if(typeof value!=='string'||!value.trim()||value.length>12000) return null;dictionary[key]=value;}
      return{language,dictionary};
    }catch{return null;}
  };
  let view=read();if(!view)return null;
  const focus=root.ownerDocument.activeElement;
  const focusedHost=targets.find(host=>host.contains(focus)),focusedHref=focus instanceof win.HTMLAnchorElement?focus.getAttribute('href'):null;
  const focusedLinkIndex=focusedHost?Array.from(focusedHost.querySelectorAll('a[href]')).findIndex(link=>link===focus):-1;
  let poster:HTMLImageElement|null=null,posterFallback=false;
  const owner=runtime.joinTravelTree(root,()=>{win.removeEventListener('languageChanged',refresh);win.removeEventListener('hashchange',reveal);poster=null;});
  if(!owner)return null;
  const active=()=>owner.active() && root.isConnected && targets.every(host=>root.contains(host));
  function paint():boolean {
    if(!active())return false;
    const s:LandingPresentation={...view!,hosts,posterFallback,posterRef:node=>{poster=node;},posterCheck,
      activate:(event,mode)=>{const source=event.currentTarget;if(active() && availableTravelControl(source) && hosts.shortcuts.contains(source) && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button===0)ports.activate(mode,{scroll:false});}};
    owner!.render(renderTravelLanding(runtime,s));hosts.shortcuts.setAttribute('aria-label',landingCopy.shortcuts[{ru:0,en:1,jp:2}[s.language]]!);return true;
  }
  function refresh():boolean {if(!active())return false;const next=read();if(!next)return false;view=next;return paint();}
  function posterCheck(node:HTMLImageElement,error:boolean){
    if(active() && node===poster && hosts.video.contains(node) && !posterFallback && (error || node.naturalWidth>0 && node.naturalWidth<=120)){posterFallback=true;paint();}
  }
  function reveal(){if(active() && win?.location.hash==='#buildTripSection')ports.activate('build',{scroll:false});}
  for(const host of targets){host.replaceChildren();host.dataset.summaryRoot='';}
  paint();
  const image=poster as HTMLImageElement|null;if(image?.complete)posterCheck(image,!image.naturalWidth);
  if(focusedHost && focusedHref!==null){const links=Array.from(focusedHost.querySelectorAll<HTMLAnchorElement>('a[href]')),indexed=links[focusedLinkIndex];(indexed?.getAttribute('href')===focusedHref?indexed:links.find(link=>link.getAttribute('href')===focusedHref))?.focus({preventScroll:true});}
  const binding={active,refresh,retire:owner.retire};bindings.set(root,binding);
  win.addEventListener('languageChanged',refresh);win.addEventListener('hashchange',reveal);reveal();return binding;
}
export function unmountTravelLanding(root:HTMLElement|null){if(root)bindings.get(root)?.retire();}
