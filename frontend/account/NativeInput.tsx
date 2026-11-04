import {useLayoutEffect,useRef} from 'react';
import type {InputHTMLAttributes} from 'react';
export interface NativeInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'onChange'|'onInput'> {value:string;onValue:(source:HTMLInputElement)=>void}
const noop=()=>{};
/** Retained forms dispatch non-bubbling events too. JSX owns the real field;
 * its effect only adds that compatibility subscription and removes it again. */
export function NativeInput({value,onValue,...props}:NativeInputProps){
 const ref=useRef<HTMLInputElement>(null);
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const changed=()=>onValue(node);node.addEventListener('input',changed);node.addEventListener('change',changed);return()=>{node.removeEventListener('input',changed);node.removeEventListener('change',changed);};},[onValue]);
 return <input {...props} ref={ref} value={value} onChange={noop}/>;
}
