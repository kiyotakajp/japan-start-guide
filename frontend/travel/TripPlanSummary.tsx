import type {ReactNode} from 'react';
import type {Language} from '../route/languages';
import type {TripSummaryBudget,TripSummaryCopy} from './trip-plan-model';
import {tripPlanMoney,tripPlanRange} from './trip-plan-model';
export interface TripPlanSummaryProps{data:TripSummaryBudget;copy:TripSummaryCopy;language:Language;text:(value:string,language:Language)=>ReactNode;price:(value:string)=>ReactNode}
// Borrow the account's existing JSX factories without requiring another runtime
// export or adding a wrapper inside the retained native estimate host.
const Contents=({children}:{children?:ReactNode})=>children;
/** The same contents serve the result tree, account and retained summary host. */
export function TripPlanSummaryContent({data,copy:c,language:lang,text,price}:TripPlanSummaryProps){
 const money=(value:number|null)=>tripPlanMoney(value,lang,c.unknown),range=(low:number|null,high:number|null)=>tripPlanRange(low,high,lang,c.unknown);
 const daysPending={ru:'Укажи число дней или точные даты, когда определишься. Пока длительность неизвестна, итоговую стоимость поездки не рассчитываем.',en:'Enter a duration or exact dates when you decide. We do not calculate a whole-trip cost while the duration is unknown.',jp:'決まったら日数か日付を入力してください。日数が未定の間は旅行総費用を計算しません。'};
 return <Contents>
  <p className="trip-eyebrow">{data.complete?c.total:c.partial}</p><strong className="trip-total">{range(data.totalLow,data.total)}{price(range(data.totalLow,data.total))}</strong>
  <p>{`${data.days??'—'} ${c.duration} · ${data.nights??'—'} ${c.nights} · ${data.travelers??'—'} ${c.group}`}</p>
  {data.travelers!==null&&data.travelers>1&&data.total!==null&&<p>{`${c.person}: ${range(Math.round((data.totalLow??0)/data.travelers),Math.round(data.total/data.travelers))}`}</p>}
  <dl className="trip-breakdown" aria-label={c.breakdown}>{data.lines.map(line=><div key={line.key}><dt>{c.labels[line.key]}</dt><dd>{range(line.low,line.high)}{price(range(line.low,line.high))}</dd></div>)}</dl>
  {data.funds!==null&&<p className="trip-funds">{`${c.available}: ${money(data.funds)}`}</p>}{data.gap!==null&&<p className="trip-note">{data.gap?`${c.shortfall}: ${money(data.gap)}`:c.enough}</p>}
  {data.invalid.length>0&&<p className="trip-error">{c.invalid}</p>}{data.missing.length>0&&<p className="trip-note">{`${c.pending}: ${data.missing.map(key=>c.missing[key]).join(', ')}.`}</p>}
  {data.warnings.map(warning=><p className="trip-note" key={warning}>{text((warning==='daysPending'?daysPending[lang]:c.warnings[warning])??'',lang)}</p>)}
  <p className="trip-note">{c.estimate}</p><details className="trip-assumptions"><summary>{{ru:'Как считаем',en:'How we estimate',jp:'計算の前提'}[lang]}</summary><p className="trip-note">{text(c.assumptions,lang)}</p></details>
 </Contents>;
}
export function TripPlanSummary(props:TripPlanSummaryProps){return <div className="trip-estimate"><TripPlanSummaryContent {...props}/></div>;}
