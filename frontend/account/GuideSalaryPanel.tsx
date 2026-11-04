import {PriceShortcut} from './QuoteButton';
import {salaryCopy} from './guide-tools-copy';
import type {Language} from '../lib/preferences';
import type {SalaryPorts} from './guide-tools-controller';
export interface SalaryPresentation {language:Language;ports:SalaryPorts;result:{net:number;remaining:number}|null;hasSaved:boolean;stamp:string|null;convert:(source:HTMLButtonElement,text:string)=>void}
export function GuideSalaryPanel({p}:{p:SalaryPresentation}){
 const c=salaryCopy[p.language],text=(value:string)=>p.ports.text(value,p.language);
 const amounts=p.result?[{label:c.net,value:p.result.net},{label:c.remaining,value:p.result.remaining}]:[];
 return [
  <h2 key="title">{text(c.title)}</h2>,
  p.result?[
   <div key="amounts" className="planner-insights">
    {amounts.map(({label,value})=>{
     const amount=p.ports.money(value,'JPY');
     return <div key={label}>
      <span>{text(label)}</span>
      <strong>{amount}<PriceShortcut text={amount} quote={p.ports.price(amount)} convert={p.convert}/></strong>
     </div>;
    })}
   </div>,
   <p key="note" className="planner-muted">{text(c.note)}</p>,
   p.stamp&&<p key="stamp" className="planner-muted">{`${c.saved}: ${p.stamp}`}</p>
  ]:<p key="empty" className="planner-muted">{text(p.hasSaved?c.invalid:c.empty)}</p>,
  <a key="link" className="planner-link" href="guide.html#salary">{text(c.open)}</a>
 ];
}
