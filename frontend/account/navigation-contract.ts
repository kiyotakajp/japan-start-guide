import type {ReactNode} from 'react';
import type {AccountUser} from './auth-contract';

export const accountViews=['overview','budget','tasks','documents','housing','neighborhood','admissions','saved','profile'] as const;
export type AccountView=typeof accountViews[number];
export const viewKey=(view:AccountView)=>'view'+view[0]!.toUpperCase()+view.slice(1);
export function normalizeAccountView(value:unknown):AccountView {
 const candidate=value==='preparation'?'tasks':value;
 return accountViews.includes(candidate as AccountView)?candidate as AccountView:'overview';
}
export interface NavigationPorts {
 user:()=>AccountUser|null;view:()=>string;setView:(view:AccountView)=>void;
 t:(key:string,values?:Record<string,unknown>)=>string;
 text:(value:string)=>ReactNode;plainText:(value:string)=>string;
 arrival:()=>void;neighborhood:()=>void;admissions:()=>void;
}
export interface AccountNavigation {
 prepare:()=>void;render:()=>void;setView:(value:unknown,focus?:boolean)=>void;
 heading:(arrived:boolean,copy:{title:string;overview:string})=>void;
 notice:(message:string,error?:boolean)=>void;clearPrivate:()=>void;
 retire:()=>void;active:()=>boolean;
}
export interface NavigationPresentation {
 ports:NavigationPorts;view:AccountView;ready:boolean;more:boolean;
 heading:{title:string;description:string}|null;
 go:(value:string,source:HTMLElement)=>void;toggle:(node:HTMLDetailsElement)=>void;
}
