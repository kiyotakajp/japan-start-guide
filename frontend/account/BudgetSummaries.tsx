import type {ReactNode} from 'react';
import type {Language} from '../lib/preferences';
import type {RouteTripBudget,TripSummaryCopy} from './route-contract';
import {WorkPlanSummary} from '../work/WorkPlanSummary';
import type {WorkPlanSummaryProps} from '../work/WorkPlanSummary';

type Reading=(value:string,language:Language)=>ReactNode;
const locales={ru:'ru-RU',en:'en-US',jp:'ja-JP'} as const;

/** JSX counterparts of the retained planner summaries. These read the exact
 * existing model result/copy; they never mount native builders in a React tree. */
export function WorkBudgetSummary(props:WorkPlanSummaryProps){return <div><WorkPlanSummary {...props}/></div>;}

export function TripBudgetSummary({data,copy:c,language:lang,text,price}:{data:RouteTripBudget;copy:TripSummaryCopy;language:Language;text:Reading;price:(value:string)=>ReactNode}){
  const money=(value:number|null)=>value!==null&&Number.isFinite(value)?new Intl.NumberFormat(locales[lang],{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value):c.unknown;
  const range=(low:number|null,high:number|null)=>high===null?c.unknown:low===high?money(high):`${money(low)} – ${money(high)}`;
  const daysPending={ru:'Укажи число дней или точные даты, когда определишься. Пока длительность неизвестна, итоговую стоимость поездки не рассчитываем.',en:'Enter a duration or exact dates when you decide. We do not calculate a whole-trip cost while the duration is unknown.',jp:'決まったら日数か日付を入力してください。日数が未定の間は旅行総費用を計算しません。'};
  return <div className="trip-estimate">
    <p className="trip-eyebrow">{data.complete?c.total:c.partial}</p><strong className="trip-total">{range(data.totalLow,data.total)}{price(range(data.totalLow,data.total))}</strong>
    <p>{`${data.days??'—'} ${c.duration} · ${data.nights??'—'} ${c.nights} · ${data.travelers??'—'} ${c.group}`}</p>
    {data.travelers!==null&&data.travelers>1&&data.total!==null&&<p>{`${c.person}: ${range(Math.round((data.totalLow??0)/data.travelers),Math.round(data.total/data.travelers))}`}</p>}
    <dl className="trip-breakdown" aria-label={c.breakdown}>{data.lines.map(line=><div key={line.key}><dt>{c.labels[line.key]}</dt><dd>{range(line.low,line.high)}{price(range(line.low,line.high))}</dd></div>)}</dl>
    {data.funds!==null&&<p className="trip-funds">{`${c.available}: ${money(data.funds)}`}</p>}{data.gap!==null&&<p className="trip-note">{data.gap?`${c.shortfall}: ${money(data.gap)}`:c.enough}</p>}
    {data.invalid.length>0&&<p className="trip-error">{c.invalid}</p>}{data.missing.length>0&&<p className="trip-note">{`${c.pending}: ${data.missing.map(key=>c.missing[key]).join(', ')}.`}</p>}
    {data.warnings.map(warning=><p className="trip-note" key={warning}>{text((warning==='daysPending'?daysPending[lang]:c.warnings[warning])??'',lang)}</p>)}
    <p className="trip-note">{c.estimate}</p><details className="trip-assumptions"><summary>{{ru:'Как считаем',en:'How we estimate',jp:'計算の前提'}[lang]}</summary><p className="trip-note">{text(c.assumptions,lang)}</p></details>
  </div>;
}
