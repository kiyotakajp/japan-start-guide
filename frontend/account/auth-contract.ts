import type {KeyboardEvent,ReactNode} from 'react';
import type {Language} from '../lib/preferences';
import type {LedgerState} from './ledger-contract';

export interface AccountUser {id:string;displayName:string;email:string;language:Language;emailVerified?:boolean}
export interface CoreAccountState extends Omit<LedgerState,'user'> {user:AccountUser|null;csrfToken:string}
export type AuthFormId='loginForm'|'registerForm'|'passwordResetRequestForm'|'verificationResendForm'|'passwordResetForm'|'profileForm';
export type AuthFollowup=Exclude<AuthFormId,'loginForm'|'registerForm'|'profileForm'>;
export interface BrowserImport {saved:Record<string,unknown>[];tasks:Record<string,unknown>[]}
export interface AuthPorts {
 state:()=>CoreAccountState;t:(key:string,values?:Record<string,unknown>)=>string;
 api:(path:string,options?:{method?:string;body?:unknown})=>Promise<unknown>;
 loggedIn:(payload:unknown,noticeKey?:string)=>Promise<void>;loggedOut:()=>void;clearQuery:()=>void;
 notice:(text:string,error?:boolean)=>void;error:(error:unknown)=>string;
 changeLanguage:(language:Language)=>void;language:()=>Language;renderAccount:()=>void;refresh:()=>Promise<void>;
 browserData:()=>BrowserImport;imported:()=>void;confirmLeave:()=>boolean;
 text:(value:string)=>ReactNode;plainText:(value:string)=>string;
}
export interface AuthUi {tab:'login'|'register';tabTouched:boolean;followup:AuthFollowup|null;hidePrimary:boolean;forms:Record<AuthFormId,Record<string,string>>;busy:Set<AuthFormId>;importing:boolean;loggingOut:boolean}
export interface AuthActions {field:(kind:AuthFormId,source:EventTarget|null)=>void;submit:(kind:AuthFormId,source:HTMLFormElement)=>void;click:(id:string,source:HTMLButtonElement)=>void;key:(event:KeyboardEvent<HTMLButtonElement>)=>void}
export interface AuthPresentation {ports:AuthPorts;ui:AuthUi;user:AccountUser|null;actions:AuthActions}
export interface AccountAuthentication {
 prepare:()=>void;render:()=>void;reset:()=>void;retire:()=>void;active:()=>boolean;
 acceptUser:(user:AccountUser)=>void;tab:(value:string,focus?:boolean)=>void;
 followup:(form:HTMLElement,options?:{hidePrimary?:boolean})=>void;hideFollowups:()=>void;
 generation:()=>number;sessionActive:(generation:number)=>boolean;
}
export const authRecord=(value:unknown):value is Record<string,unknown>=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);
export function decodeAccountUser(value:unknown):AccountUser {
 if(!authRecord(value)||typeof value.id!=='string'||!value.id||typeof value.displayName!=='string'||typeof value.email!=='string'||!['ru','en','jp'].includes(String(value.language)))throw Error('Invalid account response');
 return value as unknown as AccountUser;
}
