import {useEffect,useState} from 'react';
import {readVisitorText} from '../visitor/ReadVisitorText';
import type {Language} from './languages';
export interface RouteVisitorApi {parseYen:(text:string)=>number[]|null;priceLabel:()=>string;readonly readingLanguage?:Language}
/** Borrow the existing visitor service when it starts after the planner. This
 * stores readiness only, never exchange rates, preferences or account data. */
export function useRouteVisitor(document:Document,get:(()=>RouteVisitorApi|undefined)|undefined){
 const [api,setApi]=useState<RouteVisitorApi|null>(()=>get?.()??null);
 useEffect(()=>{if(api||!get)return;const Observer=document.defaultView?.MutationObserver;if(!Observer||!document.body)return;const observer=new Observer(()=>{const ready=get();if(ready){observer.disconnect();setApi(ready);}});observer.observe(document.body,{childList:true,subtree:true});return()=>observer.disconnect();},[document,get,api]);
 return api;
}
export function RouteText({text,language,api}:{text:string|undefined;language:Language;api:RouteVisitorApi|null}){return text===undefined?null:api?readVisitorText(text,language):text;}
export function RoutePriceAction({text,api,disabled}:{text:string;api:RouteVisitorApi|null;disabled:boolean}){
 const values=api?.parseYen(text);return values?<button type="button" className="visitor-price" data-amount={values.at(-1)} data-low={values[0]} title={values.length===2?`${text.trim()} · ${values.at(-1)} JPY`:text.trim()} disabled={disabled} onClick={event=>{if(!disabled)event.currentTarget.ownerDocument.defaultView?.dispatchEvent(new CustomEvent('jsg:convert-yen',{detail:{text,trigger:event.currentTarget}}));}}>{api!.priceLabel()}</button>:null;
}
export function RoutePrice(props:{text:string;api:RouteVisitorApi|null;disabled:boolean}){return <>{props.text}<RoutePriceAction {...props}/></>;}
