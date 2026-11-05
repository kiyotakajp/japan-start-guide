import {z} from 'zod';
import type {ReadinessTarget} from './readiness-model';

export const readinessViewSchema=z.object({
  language:z.enum(['ru','en','jp']),
  copy:z.object({title:z.string(),note:z.string(),check:z.string(),open:z.string()}),
  items:z.array(z.object({id:z.enum(['language','qualifications','employer']),label:z.string(),title:z.string(),body:z.string(),target:z.enum(['language','requirements','field','documents','search'])})).length(3),
}).refine(value=>value.items.map(item=>item.id).join(',')==='language,qualifications,employer','Readiness needs the three canonical rows');
export type ReadinessViewData=z.infer<typeof readinessViewSchema>;
export interface ReadinessActions {onOpen:(target:ReadinessTarget)=>void;busy:()=>boolean;onRetire?:()=>void}
export interface ReadinessFrame {key:string;host:HTMLElement;data:ReadinessViewData;disabled:boolean;onOpen:(target:ReadinessTarget)=>void}

/** Transient view lifetime only. No account writes, persistence or copied rules.
 * A detached portal anchor may be populated during work-plan construction, but
 * actions are never live until it belongs to the current connected result. */
export function createReadinessOwner(key:string,host:HTMLElement,data:ReadinessViewData,actions:ReadinessActions,ports:{active:()=>boolean;contains:()=>boolean;busy:()=>boolean;paint:()=>void;onRetire?:()=>void}){
  let retired=false;
  const active=()=>!retired&&ports.active();
  const busy=()=>actions.busy()||ports.busy();
  const locked=()=>{
    for(let el:HTMLElement|null=host;el;el=el.parentElement){
      // Existing summary/restore navigation may call a readiness button on the
      // other work screen. It only opens guidance; keep that read-only proxy.
      if(el.hasAttribute('inert')||el.matches('fieldset[disabled]')||el.hidden&&!el.classList.contains('work-plan-screen'))return true;
    }
    return false;
  };
  const onOpen=(target:ReadinessTarget)=>{
    if(active()&&host.isConnected&&ports.contains()&&!busy()&&!locked()&&data.items.some(item=>item.target===target))actions.onOpen(target);
  };
  return{
    active,
    snapshot:():ReadinessFrame=>({key,host,data,disabled:busy(),onOpen}),
    update(){if(!active())return false;ports.paint();return true;},
    retire(){if(retired)return;retired=true;ports.onRetire?.();actions.onRetire?.();},
  };
}
export type ReadinessOwner=ReturnType<typeof createReadinessOwner>;
export interface ReadinessContext {result?:HTMLElement;busy?:()=>boolean}
