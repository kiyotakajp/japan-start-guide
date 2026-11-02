import { Fragment, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import { resultHref } from './ResultIntroduction';
import type { ReceiptCoreData, TuitionReceiptData, TuitionReceiptView } from './tuition-receipt';

type Language = TuitionReceiptData['language'];
export function ReceiptSource({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const safe = resultHref(href, false);
  return safe ? <a href={safe} className={className} target="_blank" rel="noopener noreferrer">{children}</a> : <span className={className}>{children}</span>;
}
export function ReceiptAmount({ text, language }: { text: string; language: Language }) {
  return <>{text}<button type="button" className="visitor-price" onClick={event => {
    if (event.currentTarget.isConnected && !event.currentTarget.disabled) window.dispatchEvent(new CustomEvent('jsg:convert-yen', { detail: { text, trigger: event.currentTarget } }));
  }}>{{ ru: 'В другой валюте', en: 'In another currency', jp: '別の通貨で見る' }[language]}</button></>;
}
/** Shared by the study receipt and comparison; unknown tuition never becomes zero. */
export function TuitionReceiptContents({ data, language, compact = false, foldLabel = '' }: { data: ReceiptCoreData; language: Language; compact?: boolean; foldLabel?: string }) {
  const { copy: c, estimate, record } = data;
  const money = (value: number) => new Intl.NumberFormat(language === 'jp' ? 'ja-JP' : language === 'en' ? 'en-US' : 'ru-RU', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(value);
  if (estimate.status !== 'estimate') return <><h3>{data.name}</h3><p>{c.unknown}</p>
    {record && <small>{c.checked}: {record.source.checked} · {c.edition}: {record.source.edition}</small>}{!compact && <ReceiptSource href={data.website}>{c.website}</ReceiptSource>}</>;
  const sources = [...new Map(estimate.items.map(item => [item.source.url, item.source])).values()];
  const extras = <>{estimate.low !== estimate.high && <p>{c.range}</p>}<p>{c.noProgramme}</p></>;
  return <><h3>{data.name}</h3><p>{estimate.firstYear ? c.firstYear : `${c.price} ${data.months} ${c.months}`}</p>
    <strong className="tuition-amount"><ReceiptAmount text={`≈ ${estimate.low === estimate.high ? money(estimate.high) : `${money(estimate.low)} – ${money(estimate.high)}`}`} language={language} /></strong>
    <p className="tuition-caution">{c.caution}</p>{record && estimate.items.some(item => item.label) && <p className="tuition-important">{record.fees}</p>}
    {sources.map(source => <Fragment key={source.url}>{!compact && <ReceiptSource href={source.url} className="tuition-source">{c.source}</ReceiptSource>}<small>{c.checked}: {source.checked} · {source.edition ? `${c.edition} ${source.edition}` : `${c.coverage}: ${source.from} → ${source.until}`}</small>
      {source.edition && <p className="tuition-important">{c.reference}</p>}</Fragment>)}
    {estimate.firstYear && <p className="tuition-important">{c.period}</p>}
    <p className="tuition-important">{c.excludes}</p>{estimate.insurance && <p className="tuition-important tuition-insurance-note">{c.insurance}</p>}
    {foldLabel && !compact ? <details className="flow-details"><summary>{foldLabel}</summary>{extras}</details> : extras}</>;
}
export function InstitutionFacts({ facts }: { facts: NonNullable<TuitionReceiptData['facts']> }) {
  const c = facts.copy;
  return <details className="institution-facts"><summary>{c.details}</summary><p>{c.notice}</p>{facts.sections.map(section => <section key={section.key}><h5>{c[section.key]}</h5><p>{section.text}</p>
    {section.source && <p><ReceiptSource href={section.source}>{c.source}</ReceiptSource> <small>{c.checked}: {section.checked}</small></p>}</section>)}
    {facts.extra.map((source, index) => <p key={`${index}-${source}`}><ReceiptSource href={source}>{c.source}</ReceiptSource></p>)}</details>;
}
export function TuitionReceipt({ data, view, onArt }: { data: TuitionReceiptData; view: TuitionReceiptView; onArt: (shown: boolean) => void }) {
  const [failed, setFailed] = useState(false), photo = view.mode === 'dates' && data.school ? view.photo : null;
  useLayoutEffect(() => { onArt(!!photo && !failed); }, [photo, failed, onArt]);
  if (!data.school) return <p>{data.receipt.copy.ready}</p>;
  const contents = <TuitionReceiptContents data={data.receipt} language={data.language} compact={view.mode === 'dates'} foldLabel={view.mode === 'folded' ? view.foldLabel : ''} />;
  return <>{photo && <figure className="dates-school-photo" hidden={failed}><img src={photo.src} alt={photo.alt} width={240} height={180} loading="lazy" decoding="async" onError={() => { flushSync(() => setFailed(true)); }} /><figcaption>
    {photo.source ? <ReceiptSource href={photo.source}>{photo.credit}</ReceiptSource> : photo.credit}{photo.license && photo.licenseUrl && <> · <ReceiptSource href={photo.licenseUrl}>{photo.license}</ReceiptSource></>}
  </figcaption></figure>}{view.mode === 'dates' ? <div className="dates-receipt-body">{contents}</div> : <>{contents}{data.facts && <InstitutionFacts facts={data.facts} />}</>}</>;
}
