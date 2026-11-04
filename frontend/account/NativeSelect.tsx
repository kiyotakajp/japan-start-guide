import {useLayoutEffect,useRef} from 'react';
import type {ReactNode} from 'react';

export interface NativeSelectProps {
  focus:string;value:string;onValue:(source:HTMLSelectElement)=>void;children:ReactNode;
  surface?:'neighborhood'|'admission'|'route'|'saved'|'plain';name?:string;id?:string;disabled?:boolean;autocomplete?:'off';
}
const controlledChange=()=>{};
/** React owns the control, value and cleanup. One direct effect subscription
 * also supports the retained integrations' non-bubbling change events. */
export function NativeSelect({focus,value,onValue,children,surface='neighborhood',name,id,disabled,autocomplete}:NativeSelectProps){
  const ref=useRef<HTMLSelectElement>(null);
  useLayoutEffect(()=>{const node=ref.current;if(!node)return;const changed=()=>onValue(node);node.addEventListener('change',changed);return()=>node.removeEventListener('change',changed);},[onValue]);
  useLayoutEffect(()=>{if(ref.current&&autocomplete)ref.current.autocomplete=autocomplete;},[autocomplete]);
  return <select ref={ref} {...(surface==='saved'||surface==='plain'?{}:surface==='route'?{'data-route-focus':focus}:surface==='admission'?{'data-admission-focus':focus}:{'data-neighborhood-focus':focus})} id={id} name={name} disabled={disabled} value={value} onChange={controlledChange}>{children}</select>;
}
