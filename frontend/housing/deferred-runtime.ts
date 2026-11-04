import type {browserReactRuntime} from '../lib/browser-react-runtime';
import type * as React from 'react';
import type * as Client from 'react-dom/client';
import type * as JSX from 'react/jsx-runtime';
type Runtime=typeof browserReactRuntime;
type HousingRuntimeWindow=Window & {JSGAccountReact?:Runtime;JSGRouteLanguages?:{housingReactRuntime?:Runtime}};
let selected:Runtime|undefined;
const candidate=()=>{const host=window as HousingRuntimeWindow;return host.JSGAccountReact??host.JSGRouteLanguages?.housingReactRuntime;};
const runtime=()=>{
 const value=candidate();if(!value)throw Error('Load the existing page React runtime before housing UI');
 if(selected&&selected.client.createRoot!==value.client.createRoot)throw Error('Housing cannot switch to a second page renderer');
 selected=value;return value;
};
export const available=()=>Boolean(candidate());
export const createElement=((...args:Parameters<typeof React.createElement>)=>runtime().react.createElement(...args)) as typeof React.createElement;
export const createRoot=(...args:Parameters<typeof Client.createRoot>)=>runtime().client.createRoot(...args);
export const jsx:typeof JSX.jsx=(...args)=>runtime().jsx.jsx(...args);
export const jsxs:typeof JSX.jsxs=(...args)=>runtime().jsx.jsxs(...args);
export function useRef<T>(value:T){return runtime().react.useRef(value);}
export const useLayoutEffect:typeof React.useLayoutEffect=(...args)=>runtime().react.useLayoutEffect(...args);
export const useState=((...args:[unknown?])=>runtime().react.useState(...args)) as typeof React.useState;
export function flushSync<T>(callback:()=>T):T{return runtime().dom.flushSync(callback);}
