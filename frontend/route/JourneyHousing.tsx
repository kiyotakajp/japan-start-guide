import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { resultHref } from './ResultIntroduction';
import { housingStages, housingTypes, housingBuffers } from './journey-housing';
import type { HousingBuffer, HousingStage, HousingType, JourneyHousingData } from './journey-housing';

const paths = {
  home: 'M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10',
  utilities: 'm13 2-8 12h6l-1 8 9-12h-6l1-8',
  management: 'M5 21V5l7-3 7 3v16M9 7h.01M15 7h.01M9 11h.01M15 11h.01M10 21v-6h4v6',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 7h6M9 11h6M9 15h3',
  renewal: 'M20 8a8 8 0 1 0 0 8M20 3v5h-5',
  calculator: 'M6 2h12a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM8 6h8v4H8ZM8 14h1M15 14h1M8 18h1M15 18h1',
  flower: 'M12 11C3-3 1 11 10 12c-14 3-5 13 2 2 3 14 13 5 2-2 14-3 5-13-2-2C9-2 1 5 12 11Z',
  truck: 'M2 5h12v12H2ZM14 9h5l3 4v4h-8M7 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0ZM21 19a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z',
  info: 'M12 11v6M12 7h.01M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0Z',
};
function Icon({ name }: { name: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="housing-icon"><path d={paths[name as keyof typeof paths] ?? paths.receipt} /></svg>;
}
function Source({ href, children }: { href: string; children: ReactNode }) {
  const safe = resultHref(href);
  return safe ? <a href={safe} target="_blank" rel="noopener noreferrer">{children}</a> : <span>{children}</span>;
}
const money = (amount: number, data: JourneyHousingData) => new Intl.NumberFormat(data.language === 'jp' ? 'ja-JP' : data.language === 'en' ? 'en-US' : 'ru-RU', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(amount);
export interface HousingViewActions {
  type: (stage: HousingStage, type: HousingType) => void;
  buffer: (months: HousingBuffer) => void;
  convert: (amount: number, trigger: HTMLButtonElement) => void;
}
function Convert({ amount, caption, data, actions }: { amount: number; caption: string; data: JourneyHousingData; actions?: HousingViewActions }) {
  return actions ? <button type="button" className="housing-convert" disabled={data.busy} data-yen={amount} aria-label={`${caption}: ${money(amount, data)} — ${data.design.convert}`} onClick={event => actions.convert(amount, event.currentTarget)}>{data.design.convert}</button> : null;
}
function Cards({ data, actions }: { data: JourneyHousingData; actions?: HousingViewActions }) {
  const c = data.copy;
  return <div className="journey-housing-cards">{data.stages.map((stage, index) => <Fragment key={stage.key}><article className="journey-housing-card" data-housing-stage={stage.key} data-housing-city={stage.city}>
    <header className="housing-stage-header"><span className="housing-stage-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div className="housing-stage-heading"><h4>{c.names[housingStages.indexOf(stage.key)]} — {stage.cityLabel}</h4><p className="journey-period">{stage.start || c.pending} → {stage.end || '—'} · {stage.months} {c.months}</p></div><span className="housing-stage-badge">{data.design.stage} {index + 1}</span></header>
    {actions && <label className="housing-type">{c.type}<select id={`journey-housing-type-${stage.key}`} data-housing-type={stage.key} value={stage.type} disabled={data.busy} onChange={event => { const type = housingTypes.find(type => type === event.currentTarget.value); if (type) actions.type(stage.key, type); }}>
      {housingTypes.map((type, index) => <option key={type} value={type}>{c.types[index]}</option>)}</select></label>}
    {stage.note && <p className="work-note housing-rent-note" data-housing-rent-note>{stage.note}</p>}
    <div className="housing-cost-columns">{([['rent', 'utilities', 'management', 'monthly'], ['setup', 'upfront', 'renewal', 'total']] as const).map((keys, index) => <dl key={index} className="housing-breakdown">{keys.map(key => <div key={key} className={`housing-cost-row${key === 'monthly' || key === 'total' ? ' housing-cost-highlight' : ''}`} data-housing-cost={key}>
      <dt><Icon name={key === 'rent' ? 'home' : key === 'monthly' ? 'calculator' : key === 'total' ? 'flower' : key} /><span>{c[key]}</span></dt><dd><strong className="housing-money">{money(stage[key], data)}</strong>{key !== 'monthly' && key !== 'total' && actions && <Convert amount={stage[key]} caption={c[key]} data={data} actions={actions} />}</dd></div>)}</dl>)}</div>
    {actions && <details className="housing-stage-source"><summary>{c.basis}</summary><p className="work-note">{stage.basis} · {stage.checked}</p><Source href={stage.source}>{c.source}</Source></details>}
  </article>{stage.moving && <section className="housing-moving" data-housing-move={stage.key}><Icon name="truck" /><div className="housing-moving-copy"><h4>{c.move}: {stage.moving.total ? `${stage.fromLabel} → ${stage.cityLabel}` : c.noMove}</h4>{stage.moving.total > 0 && <p>{c.shipment}: {money(stage.moving.shipment, data)} + {c.ticket}: {money(stage.moving.ticket, data)}</p>}</div>
    {stage.moving.total > 0 && <div className="housing-moving-amount"><strong>{money(stage.moving.total, data)}</strong>{actions && <Convert amount={stage.moving.total} caption={c.move} data={data} actions={actions} />}</div>}</section>}
  {stage.key === 'work' && <div className="housing-work-note"><p className="work-note">{c.work}</p>{actions && <details><summary>{c.adjust}</summary><label>{c.period}<select id="journey-housing-buffer" data-housing-buffer value={stage.months} disabled={data.busy} onChange={event => { const months = housingBuffers.find(months => String(months) === event.currentTarget.value); if (months) actions.buffer(months); }}>{housingBuffers.map(months => <option key={months} value={months}>{months} {c.months}</option>)}</select></label></details>}</div>}</Fragment>)}
    {data.incomplete && <p>{c.missing}</p>}{data.gap && data.gap.amount > 0 && <p>{c.gap}: {data.gap.months} {c.months} · {money(data.gap.amount, data)}</p>}</div>;
}
function Total({ data, actions }: { data: JourneyHousingData; actions?: HousingViewActions }) {
  return <section className="journey-housing-total"><div className="housing-total-top"><Icon name="calculator" /><div><h4>{data.design.housing}</h4><p>{data.copy.formula}</p></div><div className="housing-total-price"><strong>{data.overlap ?? `${data.approximate ? '≈ ' : ''}${money(data.total, data)}`}</strong>{!data.overlap && actions && <Convert amount={data.total} caption={data.design.housing} data={data} actions={actions} />}</div></div>
    <aside className="housing-estimate-note"><Icon name="info" /><div><strong>{data.design.estimate}</strong><p>{data.design.caution}</p><small>{data.copy.note}</small></div></aside></section>;
}
export function JourneyHousing({ data, actions }: { data: JourneyHousingData; actions: HousingViewActions }) {
  const c = data.copy;
  return <><Cards data={data} actions={actions} /><Total data={data} actions={actions} /><details className="housing-method"><summary>{c.basis}</summary><p>{c.method}</p><p>{c.movingNote}</p><p>{c.note}</p>{data.sources.map((source, index) => <Source key={`${index}-${source.href}`} href={source.href}>{source.title}</Source>)}<p>{c.legacy}</p></details></>;
}
/** Render the same snapshot read-only; never clone live controls or DOM event handlers. */
export function JourneyHousingReport({ data }: { data: JourneyHousingData }) {
  return <><p>{data.copy.note}</p><Cards data={data} /><Total data={data} /><p>{data.copy.formula}</p></>;
}
