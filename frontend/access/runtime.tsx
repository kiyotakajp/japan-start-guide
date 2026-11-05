import {hydrateRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {AccessFields} from './AccessPage';
import {createAccessController} from './controller';
import type {AccessResponse,AccessRequest} from './controller';
export interface AccessRuntime{document:Document;location:{search:string;assign:(path:string)=>void};history:{replaceState:(data:null,unused:string,url:string)=>void};fetch:(path:string,request:AccessRequest)=>Promise<AccessResponse>;addEventListener:Window['addEventListener'];removeEventListener:Window['removeEventListener']}
export interface AccessBinding{retire:()=>void;live:()=>boolean}
const installed=Symbol.for('jsg.site-access.installed');
/** Only the independent public access forms hydrate here. Private application
 * entries are never made public or loaded into this document. */
export function installAccessPage(runtime:AccessRuntime):AccessBinding|undefined{
 const host=runtime.document.querySelector<HTMLDetailsElement>('#ownerAccess');
 if(!host||!host.querySelector('#accessLogin')||Object.hasOwn(host,installed))return;
 Object.defineProperty(host,installed,{value:true});
 const controller=createAccessController({fetch:(path,request)=>runtime.fetch(path,request),search:()=>runtime.location.search,assign:path=>runtime.location.assign(path),replace:path=>runtime.history.replaceState(null,'',path)});
 const root=flushSync(()=>hydrateRoot(host,<AccessFields controller={controller} host={host}/>));
 const hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};
 function retire(){if(!controller.live())return;controller.retire();runtime.removeEventListener('pagehide',hide);root.unmount();}
 const binding={retire,live:controller.live};runtime.addEventListener('pagehide',hide);
 flushSync(()=>controller.start());return binding;
}
