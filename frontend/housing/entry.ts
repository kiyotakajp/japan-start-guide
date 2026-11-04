import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {HousingGuide} from './HousingGuide';
import type {HousingGuideApi,HousingGuideBinding,HousingContext,HousingGuideProps,HousingPorts} from './contract';
import type {HousingDataApi} from './model';
import type {browserReactRuntime} from '../lib/browser-react-runtime';
import type {VisitorApi} from '../visitor/binding';
import type {Language} from '../lib/preferences';
type Runtime=typeof browserReactRuntime;
type HousingWindow=Window & typeof globalThis & {JSGHousingData:HousingDataApi;JSGHousingGuide?:HousingGuideApi;JSGGuideCatalog?:{cityLabel:(value:unknown,language:Language)=>string};JSGAccountReact?:Runtime;JSGRouteLanguages?:{housingReactRuntime?:Runtime};JSGVisitorTools?:VisitorApi};
const win=window as HousingWindow,doc=document;
if(win.JSGHousingGuide)throw Error('Housing guide is already installed');
const mounts=new WeakMap<HTMLElement,HousingGuideBinding>();
const runtime=()=>win.JSGAccountReact??win.JSGRouteLanguages?.housingReactRuntime;
const ports:HousingPorts={
 window:win,data:win.JSGHousingData,now:()=>win.Date.now(),cityLabel:(value,language)=>win.JSGGuideCatalog?.cityLabel(value,language)||value,
 text:(value,language)=>runtime()!.readText(value,language),
 price:text=>{const api=win.JSGVisitorTools,values=api?.parseYen(text);return values&&api?.priceLabel?{label:api.priceLabel(),amount:values.at(-1)!,low:values[0]!,range:values.length===2}:null;},
 convert:(source,text)=>win.dispatchEvent(new win.CustomEvent('jsg:convert-yen',{detail:{text,trigger:source}}))
};
function mount(host:HTMLElement,initial:HousingContext):HousingGuideBinding|null{
 if(host.ownerDocument!==doc||!host.isConnected)throw Error('Housing host must belong to this document');
 const previous=mounts.get(host);if(previous)return previous.active()?previous:null;
 if(host.hasAttribute('data-housing-guide-owned'))return null;
 if(!runtime())throw Error('Housing requires the existing page React runtime');
 let context={...initial},retired=false;
 host.classList.add('housing-guide');host.dataset.housingGuideOwned='';host.dataset.summaryRoot='';
 const root=createRoot(host),active=()=>!retired&&win.document===doc&&host.isConnected;
 function paint(){if(active())flushSync(()=>root.render(createElement(HousingGuide,{context,ports,host:()=>host,active})));}
 function update(next:Partial<HousingContext>){if(active()){context={...context,...next};paint();}}
 function retire(){if(retired)return;retired=true;observer.disconnect();win.removeEventListener('pagehide',hide);win.removeEventListener('jsg:exchange-rates-updated',changed);flushSync(()=>root.unmount());host.removeAttribute('data-housing-guide-owned');host.removeAttribute('data-summary-root');}
 const observer=new win.MutationObserver(()=>{if(!host.isConnected)retire();}),hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();},changed=()=>paint();
 const api=Object.freeze({update,retire,active});mounts.set(host,api);observer.observe(doc.body,{childList:true,subtree:true});win.addEventListener('pagehide',hide);win.addEventListener('jsg:exchange-rates-updated',changed);paint();return api;
}
/** The account renders this same component directly, not another nested root. */
function View(p:HousingGuideProps){return createElement(HousingGuide,p);}
win.JSGHousingGuide=Object.freeze({mount,View});
