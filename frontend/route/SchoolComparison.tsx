import { Fragment, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { resultHref } from './ResultIntroduction';
import { comparisonCanChoose } from './school-comparison';
import type { ComparisonCard, ComparisonReceiptData, SchoolComparisonActions, SchoolComparisonData } from './school-comparison';

const localeFor = (language: SchoolComparisonData['language']) => language === 'jp' ? 'ja-JP' : language === 'en' ? 'en-US' : 'ru-RU';
function Source({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const safe = resultHref(href, false);
  return safe ? <a href={safe} className={className} target="_blank" rel="noopener noreferrer">{children}</a> : <span className={className}>{children}</span>;
}
function Amount({ text, language }: { text: string; language: SchoolComparisonData['language'] }) {
  return <>{text}<button type="button" className="visitor-price" onClick={event => window.dispatchEvent(new CustomEvent('jsg:convert-yen', { detail: { text, trigger: event.currentTarget } }))}>
    {{ ru: 'В другой валюте', en: 'In another currency', jp: '別の通貨で見る' }[language]}</button></>;
}

/** The shared native change binding commits fields once, as the old comparison did. */
function Expense({ field, copy }: { field: SchoolComparisonData['expenses'][number]; copy: SchoolComparisonData['copy'] }) {
  const ref = useRef<HTMLInputElement>(null), value = String(field.value ?? '');
  useLayoutEffect(() => { if (ref.current && ref.current.value !== value) ref.current.value = value; }, [value]);
  return <label>{copy[field.key]}<input ref={ref} type="number" inputMode="numeric" min="0" max={field.key === 'reserve' ? '100' : '100000000'} step="1" required defaultValue={value}
    data-compare-focus={`expense-${field.key}`} aria-invalid={field.invalid} aria-describedby={`compare-hint-${field.key}`} />
    <small id={`compare-hint-${field.key}`}>{field.invalid ? copy.invalid : copy[field.origin]}</small></label>;
}
function Programme({ card, copy }: { card: ComparisonCard; copy: SchoolComparisonData['copy'] }) {
  const ref = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => { if (ref.current && ref.current.value !== card.programme) ref.current.value = card.programme; }, [card.programme]);
  return <label>{copy.programme}<select ref={ref} defaultValue={card.programme} data-compare-focus={`programme-${card.id}`} aria-label={`${copy.programme}: ${card.name}`} disabled={!card.options.length}>
    <option value="">{card.options.length ? copy.selectProgramme : copy.unknown}</option>{card.options.map(option => <option key={option.id} value={option.id}>{option.campus} · {copy[option.program]}</option>)}
  </select></label>;
}
function ReferenceReceipt({ data, language }: { data: ComparisonReceiptData; language: SchoolComparisonData['language'] }) {
  const { copy: c, estimate, record } = data;
  const money = (value: number) => new Intl.NumberFormat(localeFor(language), { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(value);
  if (estimate.status !== 'estimate') return <div className="compare-reference-receipt tuition-receipt"><h3>{data.name}</h3><p>{c.unknown}</p>
    {record && <small>{c.checked}: {record.source.checked} · {c.edition}: {record.source.edition}</small>}<Source href={data.website}>{c.website}</Source></div>;
  const sources = [...new Map(estimate.items.map(item => [item.source.url, item.source])).values()];
  return <div className="compare-reference-receipt tuition-receipt"><h3>{data.name}</h3><p>{estimate.firstYear ? c.firstYear : `${c.price} ${data.months} ${c.months}`}</p>
    <strong className="tuition-amount"><Amount text={`≈ ${estimate.low === estimate.high ? money(estimate.high) : `${money(estimate.low)} – ${money(estimate.high)}`}`} language={language} /></strong>
    <p className="tuition-caution">{c.caution}</p>{record && estimate.items.some(item => item.label) && <p className="tuition-important">{record.fees}</p>}
    {sources.map(source => <Fragment key={source.url}><Source href={source.url} className="tuition-source">{c.source}</Source><small>{c.checked}: {source.checked} · {source.edition ? `${c.edition} ${source.edition}` : `${c.coverage}: ${source.from} → ${source.until}`}</small>
      {source.edition && <p className="tuition-important">{c.reference}</p>}</Fragment>)}
    {estimate.firstYear && <p className="tuition-important">{c.period}</p>}{estimate.low !== estimate.high && <p>{c.range}</p>}
    <p className="tuition-important">{c.excludes}</p>{estimate.insurance && <p className="tuition-important tuition-insurance-note">{c.insurance}</p>}<p>{c.noProgramme}</p></div>;
}
function Card({ card, data, onChoose }: { card: ComparisonCard; data: SchoolComparisonData; onChoose: (id: string) => void }) {
  const { copy: c, language } = data, { quote, calculation } = card;
  const selected = card.options.find(option => option.id === card.programme), priced = quote.status === 'available' || quote.status === 'reference';
  const money = (value: number) => new Intl.NumberFormat(localeFor(language), { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(value);
  const amount = (value: number) => <Amount text={money(value)} language={language} />;
  const month = (n: number) => new Intl.DateTimeFormat(localeFor(language), { month: 'short' }).format(new Date(2027, n - 1, 1));
  const row = (label: string, content: ReactNode, className?: string) => <div className={className}><dt>{label}</dt><dd>{content}</dd></div>;
  const explanation = quote.status === 'reference' ? c.reference : quote.status === 'available' ? quote.estimatedMaterials ? c.bookNote : '' : !card.programme && card.options.length ? c.selectProgramme : quote.status === 'unsupported' ? c.noProgramme : c[quote.status];
  const quoteOption = quote.status === 'unsupported' ? null : quote.option, source = quoteOption?.source;
  return <article className="compare-card" data-comparison-school={card.id}><h4>{card.name}</h4><p className="compare-campus">{data.city}</p>{card.summary && <p className="compare-summary">{card.summary}</p>}
    <Programme card={card} copy={c} />{selected && <p>{c.schedules}: {Object.entries(selected.schedules).map(([duration, starts]) => `${duration} ${c.months}: ${starts.map(month).join(', ')}`).join('; ')}</p>}
    <div className="compare-total"><span>{calculation.budget ? quote.status === 'reference' ? c.referenceTotal : c.total : c.partial}</span><strong>{calculation.budget ? <Amount text={`≈ ${money(calculation.budget.total)}`} language={language} /> : '—'}</strong>
      {!!calculation.missing.length && <p>{c.missing}{calculation.missing.map(key => c[key]).join(' · ')}</p>}{!priced && <p>{c.noTotal}</p>}</div>
    {!priced && card.receipt && <ReferenceReceipt data={card.receipt} language={language} />}
    <dl>{row(quote.status === 'reference' ? c.referencePrice : c.price, priced ? amount(quote.total) : c.unknown, 'compare-price')}
      {calculation.budget && <>{row(c.rentTotal, amount(calculation.budget.rentTotal))}{row(c.livingTotal, amount(calculation.budget.livingTotal))}
        {row(c.flight, amount(Number(data.expenses.find(field => field.key === 'flight')?.value)))}{row(c.setup, amount(Number(data.expenses.find(field => field.key === 'setup')?.value)))}{row(c.reserveTotal, amount(calculation.budget.contingency))}</>}
      {row(c.included, priced ? quote.parts.map(([key]) => c[key]).join(' · ') : c.unknown)}
      {row(c.source, source ? <Source href={source.url}>{c.source}</Source> : c.unknown)}{row(c.checked, source ? source.checked : c.unknown)}
      {source && row(c.coverage, quote.status === 'reference' || quoteOption?.reference ? c.referenceCoverage : `${source.scope === 'intake' ? c.intake : c.study}: ${source.from ?? c.unknown} → ${source.until ?? c.unknown}`)}</dl>
    <details className="compare-school-details"><summary>{c.details}</summary>{card.facts.map(fact => <section key={fact.key}><h5>{fact.key === 'fees' ? c.price : c[fact.key]}</h5><p>{fact.text}</p>
      {fact.source && <><Source href={fact.source}>{c.sourceFacts}</Source><small>{c.factsChecked}: {fact.checked}</small></>}</section>)}</details>
    <p className="compare-explanation">{explanation}</p><Source href={card.website}>{c.school}</Source>
    <button type="button" className="btn btn-primary" data-compare-choose={card.id} disabled={data.busy || !comparisonCanChoose(card)} onClick={() => onChoose(card.id)}>{selected?.reference ? c.chooseReference : c.choose}</button></article>;
}
export function SchoolComparison({ data, actions }: { data: SchoolComparisonData; actions: Pick<SchoolComparisonActions, 'toggle' | 'expand' | 'choose' | 'terms'> }) {
  const c = data.copy, displayed = !!data.city && data.expanded && data.selected.length >= 2;
  const add = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => { if (add.current) add.current.value = ''; });
  return <><h3 id="schoolCompareTitle">{c.title}</h3><p>{c.intro}</p><p className="compare-status" role="status">{data.status}</p>
    {!data.city ? <p>{c.city}</p> : <><div className="compare-controls"><label>{c.add}<select ref={add} defaultValue="" data-compare-focus="add" disabled={data.selected.length >= 3 || !data.available.some(school => !data.selected.includes(school.id))}>
      <option value="">{c.placeholder}</option>{data.available.filter(school => !data.selected.includes(school.id)).map(school => <option key={school.id} value={school.id}>{school.name}</option>)}</select></label>
      <button type="button" className="btn btn-secondary" data-compare-focus="open" disabled={data.selected.length < 2} aria-expanded={data.expanded} aria-controls="schoolCompareGrid" onClick={actions.expand}>{c.compare} · {data.selected.length}/3</button></div>
      <div className="compare-selected">{data.selected.map(id => { const school = data.available.find(item => item.id === id)!; return <button key={id} type="button" data-compare-focus={`remove-${id}`} aria-label={`${c.remove}: ${school.name}`} onClick={() => actions.toggle(id, false)}>{school.name} ×</button>; })}</div>
      {data.selected.length < 2 && <p>{c.minimum}</p>}{displayed && <><p className="compare-terms">{c.terms}: {data.city} · {data.start} · {data.months} {c.months}</p>
        <button type="button" className="btn btn-secondary" onClick={actions.terms}>{c.change}</button><fieldset className="compare-budget-controls"><legend>{c.budgetTitle}</legend><p>{c.budgetNote}</p><p>{c.defaults}</p>
          <div className="compare-expenses">{data.expenses.map(field => <Expense key={field.key} field={field} copy={c} />)}</div><p>{c.extra}</p><Source href="https://www.studyinjapan.go.jp/en/life/cost-of-living/">{c.livingSource}</Source></fieldset><p>{c.review}</p></>}
      <div className="compare-grid" id="schoolCompareGrid" hidden={!displayed}>{data.cards.map(card => <Card key={card.id} card={card} data={data} onChoose={actions.choose} />)}</div></>}
  </>;
}
