import type {RoutePresentation} from './route-contract';

/** Reuses the existing visitor parser, localized label, dialog and rate cache.
 * Available after that optional owner announces readiness, never a new converter. */
export function QuoteButton({text,p}:{text:string;p:RoutePresentation}){
  return <PriceShortcut text={text} quote={p.ports.price(text)} convert={p.actions.convert}/>;
}
export function PriceShortcut({text,quote,convert}:{text:string;quote:ReturnType<RoutePresentation['ports']['price']>;convert:(source:HTMLButtonElement,text:string)=>void}){
  if(!quote)return null;
  return <button type="button" className="visitor-price" data-amount={quote.amount} data-low={quote.low} title={quote.range?`${text.trim()} · ${quote.amount} JPY`:text.trim()} onClick={event=>convert(event.currentTarget,text)}>{quote.label}</button>;
}
