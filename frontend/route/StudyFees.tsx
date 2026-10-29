import { useLayoutEffect, useRef } from 'react';
import type { StudyFeesData } from './study-fees';
import { studyFeesCopy } from './study-fees-copy';
import { resultHref } from './ResultIntroduction';

export function StudyProgrammeField({ data }: { data: StudyFeesData }) {
  const field = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => { if (field.current && field.current.value !== data.selected) field.current.value = data.selected; });
  return <><span>{studyFeesCopy[data.language].option}</span><select ref={field} id="study-feeOption" name="feeOption" disabled={!data.options.length}>
    {data.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
  </select></>;
}
export function StudyFeeHint({ language }: { language: StudyFeesData['language'] }) { return <>{studyFeesCopy[language].note}</>; }
export function StudyFeeDetails({ data, onApply }: { data: StudyFeesData; onApply: () => void }) {
  const { quote, language } = data, c = studyFeesCopy[language], locale = language === 'jp' ? 'ja-JP' : language === 'en' ? 'en-US' : 'ru-RU';
  const money = (amount: number) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(amount);
  const monthLabel = (month: number) => new Intl.DateTimeFormat(locale, { month: 'short' }).format(new Date(2027, month - 1, 1));
  const amount = (text: string) => <>{text}<button type="button" className="visitor-price" onClick={event => {
    if (!event.currentTarget.disabled) window.dispatchEvent(new CustomEvent('jsg:convert-yen', { detail: { text, trigger: event.currentTarget } }));
  }}>{{ ru: 'В другой валюте', en: 'In another currency', jp: '他の通貨で' }[language]}</button></>;
  const option = quote.status === 'unsupported' ? null : quote.option;
  const href = option ? resultHref(option.source.url, false) : null;
  return <><h4>{c.heading}</h4>{quote.status === 'available' ? <>
    <p className="study-tariff-status">{data.official ? c.automatic : c.manual}</p>
    <dl>{quote.parts.map(([key, high, low], index) => <div key={`${key}-${index}`}><dt>{c[key]}</dt><dd>{amount(low !== undefined && low !== high ? `${money(low)}–${money(high)}` : money(high))}</dd></div>)}
      <div className="study-tariff-total"><dt>{c.total}</dt><dd>{amount(money(quote.total))}</dd></div></dl>
    {quote.estimatedMaterials && <p>{c.range}</p>}{quote.derived && <p>{c.derived}</p>}
    <p>{quote.option.group === 'genki' ? c.genki : c.excludes}</p>
    {!data.official && <button type="button" className="btn btn-secondary" data-apply-tariff onClick={event => {
      if (!event.currentTarget.disabled && !event.currentTarget.closest<HTMLFieldSetElement>('fieldset')?.disabled) onApply();
    }}>{c.apply}</button>}
  </> : <p>{c[quote.status]}</p>}
  {option && <><p>{c.schedules}: {Object.entries(option.schedules).map(([months, starts]) => `${months} ${c.months} — ${starts.map(monthLabel).join(', ')}`).join('; ')}</p>
    <p className="study-tariff-meta">{c.checked}: {option.source.checked} · {c[option.source.scope]}: {option.source.from} → {option.source.until}</p>
    {href ? <a href={href} target="_blank" rel="noopener noreferrer">{c.source}</a> : <span>{c.source}</span>}<p>{c.provisional}</p></>}
  </>;
}
