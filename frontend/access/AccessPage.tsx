import {useCallback,useLayoutEffect,useSyncExternalStore} from 'react';
import {flushSync} from 'react-dom';
import type {FormEvent} from 'react';
import {accessCopy as copy} from './copy';
import {initialAccessSnapshot} from './controller';
import type {AccessController,AccessView} from './controller';
const noopSubscribe=()=>()=>{},serverSnapshot=()=>initialAccessSnapshot;

/** The public document and interactive form island share this exact JSX.
 * The surrounding maintenance page needs no hydration or private page renderer. */
export function AccessFields({controller,host}:{controller?:AccessController;host?:HTMLDetailsElement}){
 const subscribe=useCallback((listener:()=>void)=>controller?controller.subscribe(()=>flushSync(listener)):noopSubscribe(),[controller]);
 const state=useSyncExternalStore(subscribe,controller?.getSnapshot??serverSnapshot,serverSnapshot);
 useLayoutEffect(()=>{if(state.reveal&&host)host.open=true;},[state.reveal,host]);
 useLayoutEffect(()=>{if(state.focus)host?.querySelector<HTMLFormElement>('#access'+state.view)?.querySelector('input')?.focus();},[state.focus,state.view,host]);
 const submit=(view:AccessView)=>(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();if(!controller)return;
  const form=event.currentTarget,fields=new FormData(form),values=Object.fromEntries(['email','password','passwordConfirm'].map(name=>[name,fields.get(name)]));
  void controller.submit(view,values,()=>form.querySelectorAll<HTMLInputElement>('input[type="password"]').forEach(input=>{input.value='';}));
 };
 return <>
  <summary>{copy.summary}</summary><p className="form-hint">{copy.hint}</p>
  <form id="accessLogin" method="post" action="/api/auth/login" hidden={state.view!=='Login'} onSubmit={submit('Login')}>
   <label>{copy.email}<input name="email" type="email" autoComplete="username" maxLength={254} required/></label>
   <label>{copy.password}<input name="password" type="password" autoComplete="current-password" maxLength={128} required/></label>
   <button type="submit" disabled={state.busy}>{copy.login}</button><button type="button" className="text-button" id="showRecovery" disabled={state.busy} onClick={()=>controller?.show('Recovery')}>{copy.forgot}</button>
  </form>
  <form id="accessRecovery" method="post" action="/api/auth/password-reset/request" hidden={state.view!=='Recovery'} onSubmit={submit('Recovery')}>
   <label>{copy.ownerEmail}<input name="email" type="email" autoComplete="username" maxLength={254} required/></label>
   <button type="submit" disabled={state.busy}>{copy.recovery}</button><button type="button" className="text-button" data-show-login="" disabled={state.busy} onClick={()=>controller?.show('Login')}>{copy.back}</button>
  </form>
  <form id="accessReset" method="post" action="/api/auth/password-reset/complete" hidden={state.view!=='Reset'} onSubmit={submit('Reset')}>
   <label>{copy.newPassword}<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
   <label>{copy.confirmPassword}<input name="passwordConfirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label>
   <p className="form-hint">{copy.resetHint}</p>
   <button type="submit" disabled={state.busy}>{copy.reset}</button><button type="button" className="text-button" data-show-login="" disabled={state.busy} onClick={()=>controller?.show('Login')}>{copy.back}</button>
  </form>
  <p id="accessStatus" role="status" aria-live="polite">{state.status}</p>
 </>;
}
export function AccessPage(){return <main className="access-card">
 <p className="brand">{copy.brand}</p><div className="access-symbol" aria-hidden="true">↗</div>
 <p className="eyebrow">{copy.eyebrow}</p><h1>{copy.heading}</h1><p className="intro">{copy.intro}</p><p className="note">{copy.note}</p>
 <details id="ownerAccess"><AccessFields/></details><noscript><p>{copy.noscript}</p></noscript>
 </main>;}
