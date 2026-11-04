/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as React from 'react';
import type {VisitorPresentation,VisitorRuntime,VisitorViewFactory} from './view';
import {visitorCurrencies} from './data';

/** Borrow the page renderer. This module never creates a root or bundles React. */
export function renderVisitorCurrency(React:VisitorRuntime,s:VisitorPresentation):React.ReactNode {
  const c=s.copy;
  return <dialog id="currencyConverter" className="visitor-currency" aria-labelledby="currencyTitle" ref={s.refs.dialog}
    onClose={s.actions.closed} onCancel={event=>{event.preventDefault();s.actions.cancel();}}>
    <div className="visitor-dialog-top"><h2 id="currencyTitle">{c.title}</h2><button type="button" className="visitor-close" ref={s.refs.close} onClick={e=>s.actions.close(e.currentTarget)}>{c.close}</button></div>
    <p className="visitor-note" hidden={s.rangeHidden}>{s.range}</p>
    <label><span>{c.amount}</span><input name="yen" type="number" min="0" max="1000000000000" step="any" defaultValue="100000" inputMode="decimal" ref={s.refs.yen} onInput={e=>s.actions.input('yen',e.currentTarget)}/></label>
    <label><span>{c.to}</span><select name="currency" value={s.currency} ref={s.refs.currency} onChange={e=>s.actions.currency(e.currentTarget)}>
      {visitorCurrencies.map((code,index)=><option key={code} value={code}>{code} · {c.names[index]}</option>)}
    </select></label>
    <label className="visitor-manual"><input type="checkbox" checked={s.manual} ref={s.refs.manual} onChange={e=>s.actions.manual(e.currentTarget)}/><span>{c.manual}</span></label>
    <label hidden={!s.manual}><span>{c.rate}</span><input name="rate" type="number" min="0.000000001" max="1000000" step="any" inputMode="decimal" ref={s.refs.rate} onInput={e=>s.actions.input('rate',e.currentTarget)}/></label>
    <output className="visitor-result" aria-live="polite" aria-atomic="true">{s.result}</output>
    <p className="visitor-rate-status">{s.status}</p>
    <button type="button" className="visitor-refresh" disabled={s.retryDisabled} hidden={s.retryHidden} ref={s.refs.retry} onClick={e=>s.actions.retry(e.currentTarget)}>{c.auto}</button>
    <a href="https://frankfurter.dev/" target="_blank" rel="noopener noreferrer">{c.source}</a><p className="visitor-note">{c.note}</p>
  </dialog>;
}

export function reactVisitorView(runtime:VisitorRuntime):VisitorViewFactory {
  return (main,_refs,_actions,dispose)=>{
    const doc=main.ownerDocument,host=doc.createElement('span');host.style.display='contents';host.dataset.visitorReactHost='';doc.body.append(host);
    const owner=runtime.joinTravelTree(host,()=>{dispose();host.remove();});
    if(!owner){host.remove();return null;}
    return {active:()=>owner.active()&&main.isConnected,
      draw:state=>owner.render(runtime.createPortal(renderVisitorCurrency(runtime,state),host,'visitor-currency')),
      retire:owner.retire};
  };
}
