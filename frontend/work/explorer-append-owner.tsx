import {createRoot} from 'react-dom/client';
import {createPortal,flushSync} from 'react-dom';
import {ExplorerAppend} from './ExplorerAppend';
import type {ExplorerAppendAttach} from './ExplorerAppend';
import type {ExplorerAppendFrame} from './explorer-model';
interface Entry {key:number;host:HTMLElement;data:ExplorerAppendFrame;nodes:Map<number,HTMLElement>;attach:ExplorerAppendAttach}
/** Only legacy append callers need this wrapper-free compatibility tree. All
 * hosts share one invisible document fragment root and the page's runtime. */
export function createExplorerAppendOwner(document:Document){
 const root=createRoot(document.createDocumentFragment()),entries:Entry[]=[],retiredHosts=new WeakSet<HTMLElement>();let sequence=0,retired=false;
 const paint=()=>flushSync(()=>root.render(entries.map(entry=>createPortal(<ExplorerAppend data={entry.data} attach={entry.attach}/>,entry.host,entry.key))));
 const restore=(entry:Entry)=>{for(const node of entry.nodes.values())if(node.parentElement!==entry.host)entry.host.append(node);};
 function prune(predicate:(entry:Entry)=>boolean){let changed=false;for(let i=entries.length-1;i>=0;i--){const entry=entries[i]!;if(predicate(entry)){restore(entry);entries.splice(i,1);changed=true;}}if(changed)paint();}
 function append(host:HTMLElement,data:ExplorerAppendFrame){
  if(retired||retiredHosts.has(host)||host.ownerDocument!==document)return;
  // A native consumer may clear its host between calls. Retire only those old
  // portal frames, keeping all unrelated children and their actual identity.
  prune(entry=>[...entry.nodes.values()].some(node=>node.parentElement!==entry.host));
  const nodes=new Map<number,HTMLElement>(),entry:Entry={key:++sequence,host,data,nodes,attach:(index,node)=>{if(node)nodes.set(index,node);else nodes.delete(index);}};entries.push(entry);paint();
 }
 function retireHost(host:HTMLElement){retiredHosts.add(host);prune(entry=>entry.host===host);}
 function retire(){if(retired)return;retired=true;for(const entry of entries)restore(entry);entries.length=0;paint();root.unmount();}
 return{append,retireHost,retire};
}
const owners=new WeakMap<Document,ReturnType<typeof createExplorerAppendOwner>>();
export function appendWorkExplorer(host:HTMLElement,data:ExplorerAppendFrame){let owner=owners.get(host.ownerDocument);if(!owner){owner=createExplorerAppendOwner(host.ownerDocument);owners.set(host.ownerDocument,owner);}owner.append(host,data);}
export function retireWorkExplorerHost(host:Element){owners.get(host.ownerDocument)?.retireHost(host as HTMLElement);}
export function retireWorkExplorerAppends(document:Document){owners.get(document)?.retire();}
