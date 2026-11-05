import type {ReactNode} from 'react';
import type {Language} from '../route/languages';
import type {calculateWorkBudget} from '../route/work-budget-model';
import type {WorkPlanSummaryCopy} from './plan-model';

export interface WorkPlanSummaryProps {
  data:ReturnType<typeof calculateWorkBudget>;copy:WorkPlanSummaryCopy;language:Language;
  text:(value:string,language:Language)=>ReactNode;price:(value:string)=>ReactNode;
}
const locales={ru:'ru-RU',en:'en-US',jp:'ja-JP'} as const;
const safeSource=(value:unknown)=>{try{const url=new URL(String(value));return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}};
const plain=(value:unknown)=>value==null?'':String(value);

/** One section presenter for the live work plan, saved account view and retained
 * summary callers. Only the canonical calculator result/copy cross this port. */
export function WorkPlanSummary({data,copy:c,language:lang,text,price}:WorkPlanSummaryProps){
  const money=(value:number|null)=>value===null?c.unknown:new Intl.NumberFormat(locales[lang],{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value);
  const range=(low:number|null,high:number|null)=>low===high?money(high):`${money(low)} – ${money(high)}`;
  return <section className="work-plan-summary trip-estimate">
    <h3>{data.complete?c.total:c.partial}</h3><strong className="trip-total">{range(data.totalLow,data.total)}{price(range(data.totalLow,data.total))}</strong><p className="trip-note">{text(`${data.state.months??'—'} ${c.monthUnit} · ${c.note}`,lang)}</p>
    <details><summary>{{ru:'Из чего складывается сумма',en:'Cost breakdown',jp:'費用の内訳'}[lang]}</summary><dl className="trip-breakdown">{data.lines.map(row=><div key={row.key}><dt>{`${c.labels[row.key]}${row.recurring?` × ${data.state.months??'—'} ${c.monthUnit}`:''}`}</dt><dd>{range(row.low,row.high)}{price(range(row.low,row.high))}</dd></div>)}</dl></details>
    {data.missing.length>0&&<p className="trip-note">{`${c.remaining}: ${data.missing.map(key=>c.labels[key]).join(', ')}.`}</p>}
    {data.state.funds!==null&&<p>{`${c.funds}: ${money(data.state.funds)}`}</p>}{data.gap!==null&&<p>{`${c.gap}: ${money(data.gap)}`}</p>}
    {data.state.housingMode==='reference'&&!data.example&&<p className="trip-note">{c.noExample}</p>}
    <details><summary>{c.sources}</summary><p className="trip-note">{text(c.assumptions,lang)}</p><p className="trip-note">{text(c.missingNote,lang)}</p><ul>{data.sources.map((source,index)=>{
      const href=safeSource(source.url),name=plain(Array.isArray(source.name)?source.name[{ru:0,en:1,jp:2}[lang]]:source.name);
      return <li key={index}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{text(name,lang)}</a>:text(name,lang)}{source.checked?` · ${source.checked}`:''}</li>;
    })}</ul></details>
  </section>;
}
