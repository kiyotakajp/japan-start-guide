import type {AccountReactRuntime} from './runtime';
import type * as React from 'react';
import type * as Client from 'react-dom/client';
import type * as JSX from 'react/jsx-runtime';

/** Early classic account URLs precede the shared renderer in retained HTML.
 * Build aliases resolve standard React imports to these lazy forwarders. No
 * module, renderer, dispatcher or dictionary is copied or installed here. */
const runtime=()=>{
  const value=(window as Window & {JSGAccountReact?:AccountReactRuntime}).JSGAccountReact;
  if(!value)throw Error('Load the shared account React runtime before rendering');
  return value;
};
export const available=()=>Boolean((window as Window & {JSGAccountReact?:AccountReactRuntime}).JSGAccountReact);
export const createElement=((...args:Parameters<typeof React.createElement>)=>runtime().react.createElement(...args)) as typeof React.createElement;
export const createRoot=(...args:Parameters<typeof Client.createRoot>)=>runtime().client.createRoot(...args);
export const jsx:typeof JSX.jsx=(...args)=>runtime().jsx.jsx(...args);
export const jsxs:typeof JSX.jsxs=(...args)=>runtime().jsx.jsxs(...args);
export function useRef<T>(value:T){return runtime().react.useRef(value);}
export const useLayoutEffect:typeof React.useLayoutEffect=(...args)=>runtime().react.useLayoutEffect(...args);
export function flushSync<T>(callback:()=>T):T{return runtime().dom.flushSync(callback);}
