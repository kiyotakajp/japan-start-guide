import type {WorkGuideEntryData} from './WorkGuideEntry';
export interface WorkGuideEntryWindow {
 document:Document;JSGRouteLanguages?:{mountWorkGuideEntry:(host:HTMLElement,data:WorkGuideEntryData)=>void;unmount?:(host:HTMLElement)=>void};
 addEventListener:Window['addEventListener'];removeEventListener:Window['removeEventListener'];
}
/** One pending frame per host: a late shared renderer must never paint an older
 * path or revive an entry after navigation. No copy or native UI is built here. */
export function createGuideEntryBinding(win:WorkGuideEntryWindow){
 const pending=new Map<HTMLElement,WorkGuideEntryData>(),rendered=new Set<HTMLElement>();let loader:HTMLScriptElement|null=null,waiting:HTMLScriptElement|null=null,retired=false;
 const paint=(host:HTMLElement,data:WorkGuideEntryData)=>{win.JSGRouteLanguages!.mountWorkGuideEntry(host,data);rendered.add(host);};
 function refresh(){
  if(retired||!win.JSGRouteLanguages?.mountWorkGuideEntry)return;
  for(const[host,data]of pending){pending.delete(host);if(host.isConnected)paint(host,data);}
 }
 function entry(host:HTMLElement,data:WorkGuideEntryData){
  if(retired||host.ownerDocument!==win.document)return;
  if(win.JSGRouteLanguages?.mountWorkGuideEntry){pending.delete(host);paint(host,data);return;}
  pending.set(host,data);
  const existing=win.document.querySelector<HTMLScriptElement>('script[src*="/assets/route-languages.js"]');
  if(existing){if(waiting!==existing){waiting?.removeEventListener('load',refresh);waiting=existing;existing.addEventListener('load',refresh,{once:true});}return;}
  if(!loader){loader=win.document.createElement('script');loader.src='/react-assets/assets/route-languages.js';loader.addEventListener('load',refresh,{once:true});loader.addEventListener('error',failed,{once:true});win.document.body.append(loader);}
 }
 function failed(){loader?.removeEventListener('load',refresh);loader?.remove();if(waiting===loader)waiting=null;loader=null;}
 function retire(){if(retired)return;retired=true;pending.clear();waiting?.removeEventListener('load',refresh);loader?.removeEventListener('load',refresh);loader?.removeEventListener('error',failed);loader?.remove();for(const host of rendered)win.JSGRouteLanguages?.unmount?.(host);rendered.clear();win.removeEventListener('pagehide',hide);}
 const hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};win.addEventListener('pagehide',hide);
 return{entry,retire};
}
