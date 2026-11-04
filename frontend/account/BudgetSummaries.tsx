import type {ReactNode} from 'react';
import type {Language} from '../lib/preferences';
import type {RouteWorkBudget,RouteTripBudget,WorkSummaryCopy,TripSummaryCopy} from './route-contract';

type Reading=(value:string,language:Language)=>ReactNode;
const locales={ru:'ru-RU',en:'en-US',jp:'ja-JP'} as const;
const safeSource=(value:unknown)=>{try{const url=new URL(String(value));return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}};
const plain=(value:unknown)=>value==null?'':String(value);

/** JSX counterparts of the retained planner summaries. These read the exact
 * existing model result/copy; they never mount native builders in a React tree. */
export function WorkBudgetSummary({data,copy:c,language:lang,text,price}:{data:RouteWorkBudget;copy:WorkSummaryCopy;language:Language;text:Reading;price:(value:string)=>ReactNode}){
  const money=(value:number|null)=>value===null?c.unknown:new Intl.NumberFormat(locales[lang],{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value);
  const range=(low:number|null,high:number|null)=>low===high?money(high):`${money(low)} – ${money(high)}`;
  return <div><section className="work-plan-summary trip-estimate">
    <h3>{data.complete?c.total:c.partial}</h3><strong className="trip-total">{range(data.totalLow,data.total)}{price(range(data.totalLow,data.total))}</strong><p className="trip-note">{text(`${data.state.months??'—'} ${c.monthUnit} · ${c.note}`,lang)}</p>
    <details><summary>{{ru:'Из чего складывается сумма',en:'Cost breakdown',jp:'費用の内訳'}[lang]}</summary><dl className="trip-breakdown">{data.lines.map(row=><div key={row.key}><dt>{`${c.labels[row.key]}${row.recurring?` × ${data.state.months??'—'} ${c.monthUnit}`:''}`}</dt><dd>{range(row.low,row.high)}{price(range(row.low,row.high))}</dd></div>)}</dl></details>
    {data.missing.length>0&&<p className="trip-note">{`${c.remaining}: ${data.missing.map(key=>c.labels[key]).join(', ')}.`}</p>}
    {data.state.funds!==null&&<p>{`${c.funds}: ${money(data.state.funds)}`}</p>}{data.gap!==null&&<p>{`${c.gap}: ${money(data.gap)}`}</p>}
    {data.state.housingMode==='reference'&&!data.example&&<p className="trip-note">{c.noExample}</p>}
    <details><summary>{c.sources}</summary><p className="trip-note">{text(c.assumptions,lang)}</p><p className="trip-note">{text(c.missingNote,lang)}</p><ul>{data.sources.map((source,index)=>{
      const href=safeSource(source.url),name=plain(Array.isArray(source.name)?source.name[{ru:0,en:1,jp:2}[lang]]:source.name);
      return <li key={index}>{href?<a href={href} target="_blank" rel="noopener noreferrer">{text(name,lang)}</a>:text(name,lang)}{source.checked?` · ${source.checked}`:''}</li>;
    })}</ul></details>
  </section></div>;
}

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
