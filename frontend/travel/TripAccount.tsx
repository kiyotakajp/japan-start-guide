/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as React from 'react';
import type { TripCalculatorRuntime } from './calculator';
import type { TripAccountState,TripAccountPresentation } from './trip-account-binding';
import { tripAccountCopy } from './trip-account-copy';
import { describeTrip, previousDescription } from './trip-account-model';

/** Authored panel/review without mounting targets. Requests and confirmation
 * guards remain in the typed controller; account titles are still plain text. */
export function renderTripAccountContent(React:Pick<TripCalculatorRuntime,'createElement'>,s:TripAccountState) {
  const c=tripAccountCopy[s.language], review=s.review;
  return {panel:<section className="tb-account-save" aria-label={c.save}>
    <button className="btn btn-primary" type="button" id="tripSaveAccountBtn" ref={s.saveRef} disabled={s.disabled} onClick={e=>s.save(e.currentTarget)}>{s.busy?c.busy:s.retry?c.retry:c.save}</button>
    <p>{c.hint}</p><p role="status" aria-live="polite">{s.message?c[s.message]:''}</p>
    <a hidden={!s.link} href={s.link==='login'?'account.html?continue=trip':'account.html?route=travel#overview'}>{s.link==='login'?c.loginLink:c.open}</a>
  </section>,review:review &&
    <dialog className="trip-save-dialog" aria-labelledby="tripSaveDialogTitle" data-summary-root="" ref={s.dialogRef}
      onCancel={event=>{event.preventDefault();s.cancel();}} onClose={()=>s.cancel()}>
      <h2 id="tripSaveDialogTitle">{review.previous?c.replace:c.review}</h2><p>{review.previous?c.warning:c.hint}</p>
      <div className="trip-save-comparison"><section hidden={!review.previous}><h3>{c.previous}</h3><p>{previousDescription(review.previous,s.language,s.models)}</p></section>
        <section><h3>{c.next}</h3><p>{describeTrip(review.trip,s.language)}</p></section></div>
      <div className="trip-save-actions"><button className="btn btn-secondary" type="button" ref={s.cancelRef} onClick={e=>s.cancel(e.currentTarget)}>{c.cancel}</button>
        <button className="btn btn-primary" type="button" onClick={e=>s.confirm(e.currentTarget)}>{review.previous?c.update:c.confirm}</button></div>
    </dialog>};
}
export type TripAccountContent=ReturnType<typeof renderTripAccountContent>;

/** Only portal placement differs from the direct/SSR presentation. */
export function renderTripAccount(React:TripCalculatorRuntime,s:TripAccountPresentation,includePanel=true,parts=renderTripAccountContent(React,s)):React.ReactNode {
  return [includePanel&&React.createPortal(parts.panel,s.panelHost,'trip-account-panel'),parts.review && React.createPortal(parts.review,s.root,'trip-account-review')];
}
