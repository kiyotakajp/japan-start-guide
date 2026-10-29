import type { Language } from './languages';
import { budgetMoney } from './budget-report';
import type { BudgetReportData, BudgetReportRow, LegacyBudgetReportData } from './budget-report';

function Amount({ text, convert, language }: { text: string; convert: boolean; language: Language }) {
  return <>{text}{convert && <button type="button" className="visitor-price" onClick={event => {
    if (!event.currentTarget.disabled) window.dispatchEvent(new CustomEvent('jsg:convert-yen', { detail: { text, trigger: event.currentTarget } }));
  }}>{{ ru: 'В другой валюте', en: 'In another currency', jp: '他の通貨で' }[language]}</button>}</>;
}
function Breakdown({ rows, language, label }: { rows: BudgetReportRow[]; language: Language; label: string | null }) {
  const content = <dl className="study-breakdown">{rows.map((row, index) => <div key={index}><dt>{row.label}{row.detail && <small>{row.detail}</small>}</dt><dd><Amount text={row.value} convert={row.convert} language={language} /></dd></div>)}</dl>;
  return label === null ? content : <details className="flow-details" data-budget-breakdown><summary>{label}</summary>{content}</details>;
}
export function BudgetReport({ data, breakdown }: { data: BudgetReportData; breakdown: string | null }) {
  return <>{data.context && <p className="route-budget-context">{data.context}</p>}
    <div className="route-budget-totals">{data.totals.map((total, index) => <div className="route-budget-total" key={index}><span>{total.label}</span><strong><Amount text={total.value} convert language={data.language} /></strong><small>{total.note}</small></div>)}</div>
    <p className="route-budget-assumption">{data.assumption}</p>{data.missing && <p className="study-missing">{data.missing}</p>}
    <Breakdown rows={data.rows} language={data.language} label={breakdown} />
    <div className="study-stats">{data.stats.map((stat, index) => <div key={index}><span>{stat.label}</span><strong><Amount text={stat.value} convert={stat.convert} language={data.language} /></strong></div>)}</div>
    {data.cautions.map((text, index) => <p key={index} className={index === 0 ? 'route-budget-caution' : undefined}>{text}</p>)}
    {data.sources.map((source, index) => <a key={index} className="route-budget-source" href={source.href} target="_blank" rel="noopener noreferrer">{source.label}</a>)}</>;
}
export function LegacyBudgetReport({ data, breakdown }: { data: LegacyBudgetReportData; breakdown: string | null }) {
  const money = (amount: number | null) => amount === null ? data.copy.unknown : budgetMoney(data.language, amount);
  return <><div className="study-total"><span>{data.title}</span><strong><Amount text={money(data.total)} convert language={data.language} /></strong><p>{data.school}</p><p>{data.period}</p></div>
    {data.missing && <p className="study-missing">{data.missing}</p>}
    <Breakdown rows={data.rows.map(row => ({ label: row.label, detail: '', value: money(row.value), convert: row.value !== null }))} language={data.language} label={breakdown} />
    <div className="study-stats"><div><span>{data.copy.monthly}</span><strong><Amount text={data.monthly === null ? '—' : money(data.monthly)} convert={data.monthly !== null} language={data.language} /></strong></div>
      {data.complete && <><div><span>{data.copy.gap}</span><strong><Amount text={money(data.gap)} convert language={data.language} /></strong></div><div><span>{data.copy.savings}</span><strong><Amount text={data.savings === null ? '—' : money(data.savings)} convert={data.savings !== null} language={data.language} /></strong></div></>}
    </div>{data.note && <p>{data.note}</p>}</>;
}
