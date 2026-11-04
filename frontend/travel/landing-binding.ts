import type { MouseEvent } from 'react';
import type { Language } from '../lib/i18n';
import type { TripCalculatorRuntime } from './calculator';
import { availableTravelControl } from './controls';
import { landingCopy, landingDictionaryKeys } from './landing-copy';
import type { LandingDictionaryKey } from './landing-copy';
import { renderTravelLanding,renderTravelLandingContent } from './TravelLanding';
import {readTravelComposition} from './composition-contract';
import { createTravelModes } from './modes';
import type { TravelModePorts,TravelMode } from './modes';

export interface LandingPorts { language:()=>unknown; translate:(key:LandingDictionaryKey)=>unknown; modes:TravelModePorts; deferInitialBuild?:boolean }
export interface LandingBinding { active:()=>boolean; refresh:()=>boolean; retire:()=>void; activate:(value:unknown,options?:unknown)=>boolean; refreshMap:()=>boolean; completeBootstrap:()=>void }
type LandingHosts=Record<'hero'|'planning'|'modes'|'video'|'shortcuts',HTMLElement>;
export interface LandingState {
  language:Language; dictionary:Record<LandingDictionaryKey,string>; posterFallback:boolean;
  posterRef:(node:HTMLImageElement|null)=>void; posterCheck:(node:HTMLImageElement,error:boolean)=>void;
  mode:TravelMode|''; modeFlags:Record<TravelMode,{disabled:boolean;hidden:boolean;inert:boolean}>;
  modeRef:(mode:TravelMode,node:HTMLButtonElement|null)=>void; chooseMode:(node:HTMLButtonElement,mode:TravelMode)=>void;
  activate:(event:MouseEvent<HTMLAnchorElement>,mode:'build'|'routes')=>void;
}
export interface LandingPresentation extends LandingState { hosts:LandingHosts }
const bindings=new WeakMap<HTMLElement,LandingBinding>();
export function bindTravelLanding(root:HTMLElement,ports:LandingPorts|undefined,runtime:TripCalculatorRuntime):LandingBinding|null {
  const previous=bindings.get(root);if(previous)return previous.active() && previous.refresh()?previous:null;
  const win=root.ownerDocument.defaultView;
  if(!win || !root.isConnected || !ports || [ports.language,ports.translate].some(value=>typeof value!=='function'))return null;
  const selectors={hero:'.tl-hero',planning:'.travel-mode-head',modes:'.travel-mode-grid',video:'.tl-video',shortcuts:'.tl-shortcuts'} as const;
  const hosts={} as LandingHosts;
  for(const key of Object.keys(selectors) as (keyof LandingHosts)[]){const matches=root.querySelectorAll<HTMLElement>(selectors[key]);if(matches.length!==1)return null;hosts[key]=matches[0]!;}
  const targets=Object.values(hosts);if(targets.some(host=>targets.some(other=>other!==host && other.contains(host))))return null;
  const modeFlags={} as LandingPresentation['modeFlags'],controls=new Map<TravelMode,HTMLButtonElement>();
  for(const mode of ['build','routes'] as const){const nodes=hosts.modes.querySelectorAll<HTMLButtonElement>(`button[data-travel-target="${mode==='build'?'buildTripSection':'readyRoutes'}"]`);if(nodes.length!==1)return null;const node=nodes[0]!;controls.set(mode,node);modeFlags[mode]={disabled:node.disabled,hidden:Boolean(node.hidden),inert:node.hasAttribute('inert')};}
  const read=()=>{
    try{const value=ports.language(),language:Language=value==='en'||value==='jp'?value:'ru',dictionary={} as LandingPresentation['dictionary'];
      for(const key of landingDictionaryKeys){const value=ports.translate(key);if(typeof value!=='string'||!value.trim()||value.length>12000) return null;dictionary[key]=value;}
      return{language,dictionary};
    }catch{return null;}
  };
  let view=read();if(!view)return null;
  const focus=root.ownerDocument.activeElement;
  const focusedMode=([...controls] as const).find(([,node])=>node===focus)?.[0];
  const focusedHost=targets.find(host=>host.contains(focus)),focusedHref=focus instanceof win.HTMLAnchorElement?focus.getAttribute('href'):null;
  const focusedLinkIndex=focusedHost?Array.from(focusedHost.querySelectorAll('a[href]')).findIndex(link=>link===focus):-1;
  let poster:HTMLImageElement|null=null,posterFallback=false;
  const modes=createTravelModes(root,ports.modes,()=>active(),()=>paint());if(!modes)return null;
  const dispose=()=>{win.removeEventListener('languageChanged',refresh);modes.dispose();poster=null;controls.clear();};
  const content=readTravelComposition(root.ownerDocument)?.join('landing',root,dispose),owner=content?.owner??runtime.joinTravelTree(root,dispose);
  if(!owner)return null;
  function active(){return Boolean(owner?.active() && root.isConnected && targets.every(host=>root.contains(host)));}
  function paint():boolean {
    if(!active())return false;
    const s:LandingPresentation={...view!,hosts,mode:modes!.mode(),modeFlags,modeRef:(mode,node)=>{if(node)controls.set(mode,node);else controls.delete(mode);},
      chooseMode:(node,mode)=>{if(active() && controls.get(mode)===node && availableTravelControl(node))modes!.activate(mode);},posterFallback,posterRef:node=>{poster=node;},posterCheck,
      activate:(event,mode)=>{const source=event.currentTarget;if(active() && availableTravelControl(source) && hosts.shortcuts.contains(source) && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button===0)modes!.activate(mode,{scroll:false});}};
    const shortcutsLabel=landingCopy.shortcuts[{ru:0,en:1,jp:2}[s.language]]!,modeLabel=s.dictionary.travelPlannerAria;
    if(content)return content.render({content:renderTravelLandingContent(runtime,s),modeLabel,shortcutsLabel});
    owner!.render(renderTravelLanding(runtime,s));hosts.shortcuts.setAttribute('aria-label',shortcutsLabel);hosts.modes.setAttribute('aria-label',modeLabel);return true;
  }
  function refresh():boolean {if(!active())return false;const next=read();if(!next)return false;view=next;return paint();}
  function posterCheck(node:HTMLImageElement,error:boolean){
    if(active() && node===poster && hosts.video.contains(node) && !posterFallback && (error || node.naturalWidth>0 && node.naturalWidth<=120)){posterFallback=true;paint();}
  }
  for(const host of targets){if(!content||!root.closest('[data-travel-ssr="1"]'))host.replaceChildren();host.dataset.summaryRoot='';}
  hosts.modes.removeAttribute('data-i18n-aria-label');
  paint();
  const image=poster as HTMLImageElement|null;if(image?.complete)posterCheck(image,!image.naturalWidth);
  if(focusedHost && focusedHref!==null){const links=Array.from(focusedHost.querySelectorAll<HTMLAnchorElement>('a[href]')),indexed=links[focusedLinkIndex];(indexed?.getAttribute('href')===focusedHref?indexed:links.find(link=>link.getAttribute('href')===focusedHref))?.focus({preventScroll:true});}
  if(focusedMode)controls.get(focusedMode)?.focus({preventScroll:true});
  const binding={active,refresh,retire:owner.retire,activate:modes.activate,refreshMap:modes.refreshMap,completeBootstrap:modes.completeBootstrap};bindings.set(root,binding);
  win.addEventListener('languageChanged',refresh);modes.start(ports.deferInitialBuild===true);return binding;
}
export function unmountTravelLanding(root:HTMLElement|null){if(root)bindings.get(root)?.retire();}
