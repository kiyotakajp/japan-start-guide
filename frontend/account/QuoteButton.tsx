import type {RoutePresentation} from './route-contract';

/** Reuses the existing visitor parser, localized label, dialog and rate cache.
 * Available after that optional owner announces readiness, never a new converter. */
export function QuoteButton({text,p}:{text:string;p:RoutePresentation}){
  const quote=p.ports.price(text);if(!quote)return null;
  return <button type="button" className="visitor-price" data-amount={quote.amount} data-low={quote.low} title={quote.range?`${text.trim()} · ${quote.amount} JPY`:text.trim()} onClick={event=>p.actions.convert(event.currentTarget,text)}>{quote.label}</button>;
}
