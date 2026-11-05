import type {ExplorerAppendFrame} from './explorer-model';
export interface ExplorerAppendWindow {document:Document;JSGRouteLanguages?:{appendWorkExplorer:(host:HTMLElement,data:ExplorerAppendFrame)=>void;retireWorkExplorerAppends:(document:Document)=>void};addEventListener:Window['addEventListener'];removeEventListener:Window['removeEventListener']}
/** Append calls are queued in order, not coalesced. This keeps the original
 * append-only API while borrowing the one existing page renderer. */
export function createExplorerAppendBinding(win:ExplorerAppendWindow){
 const pending:{host:HTMLElement;data:ExplorerAppendFrame}[]=[];let script:HTMLScriptElement|null=null,owned:HTMLScriptElement|null=null,retired=false;
 function refresh(){if(retired||!win.JSGRouteLanguages?.appendWorkExplorer)return;for(const entry of pending.splice(0))if(entry.host.isConnected)win.JSGRouteLanguages.appendWorkExplorer(entry.host,entry.data);}
 function failed(){owned?.removeEventListener('load',refresh);owned?.remove();if(script===owned)script=null;owned=null;}
 function append(host:HTMLElement,data:ExplorerAppendFrame){
  if(retired||host.ownerDocument!==win.document)return;
  if(win.JSGRouteLanguages?.appendWorkExplorer){win.JSGRouteLanguages.appendWorkExplorer(host,data);return;}
  pending.push({host,data});const existing=win.document.querySelector<HTMLScriptElement>('script[src*="/assets/route-languages.js"]');
  if(existing){if(script!==existing){script?.removeEventListener('load',refresh);script=existing;script.addEventListener('load',refresh,{once:true});}return;}
  if(!owned){owned=win.document.createElement('script');owned.src='/react-assets/assets/route-languages.js';owned.addEventListener('load',refresh,{once:true});owned.addEventListener('error',failed,{once:true});win.document.body.append(owned);}
 }
 function retire(){if(retired)return;retired=true;pending.length=0;script?.removeEventListener('load',refresh);owned?.removeEventListener('load',refresh);owned?.removeEventListener('error',failed);owned?.remove();win.JSGRouteLanguages?.retireWorkExplorerAppends(win.document);win.removeEventListener('pagehide',hide);}
 const hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};win.addEventListener('pagehide',hide);return{append,retire};
}
