import { useState } from 'react';
import type { CatalogueCard, CatalogueComparison, CataloguePhoto, CatalogueView, ResultCatalogueData } from './result-catalogue';

function SchoolPhoto({ photo }: { photo: CataloguePhoto }) {
  const [failed, setFailed] = useState(false);
  return <figure className="school-card-photo" hidden={failed}><img src={photo.src} alt={photo.alt} width={600} height={330} loading="lazy" decoding="async" onError={() => setFailed(true)} /><figcaption>
    {photo.source ? <a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.credit}</a> : photo.credit}
    {photo.license && photo.licenseUrl && <> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></>}
  </figcaption></figure>;
}
const Price = ({ card, currency }: { card: CatalogueCard; currency: string }) => <div className="route-catalog-price"><strong><span>{card.cost}</span>{card.convert && <button type="button" className="visitor-price" onClick={event => {
  if (!event.currentTarget.disabled) window.dispatchEvent(new CustomEvent('jsg:convert-yen', { detail: { text: card.cost, trigger: event.currentTarget } }));
}}>{currency}</button>}</strong><p>{card.note}</p></div>;
const Reasons = ({ card, school }: { card: CatalogueCard; school: boolean }) => <ul className={school ? 'school-card-facts' : undefined}>{card.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>;
const Open = ({ card, label }: { card: CatalogueCard; label: string }) => card.href ? <a className="btn btn-secondary" href={card.href}>{label}</a> : <span className="btn btn-secondary">{label}</span>;
export interface ResultCatalogueProps { data: ResultCatalogueData; view: CatalogueView; comparison: CatalogueComparison | null; onChoose: (id: string) => void; onCompare: (id: string, checked: boolean) => void }
export function ResultCatalogue({ data, view, comparison, onChoose, onCompare }: ResultCatalogueProps) {
  return <><h3>{data.title}</h3><p>{data.intro}</p><div className="route-catalog-grid">{data.cards.map(card => {
    const selected = view.schoolLayout && view.confirmed && view.selected === card.id, checked = !!comparison?.selected.includes(card.id);
    const compareDisabled = view.busy || !comparison?.available.includes(card.id) || comparison.selected.length >= 3 && !checked;
    return <article key={card.id} className={`route-catalog-card${selected ? ' school-card-selected' : ''}`}>
      {view.schoolLayout && card.photo && <SchoolPhoto key={card.photo.src} photo={card.photo} />}
      <h4>{card.title}</h4><p className="route-catalog-meta">{card.meta}</p>
      {view.schoolLayout && <Reasons card={card} school />}
      {view.folded ? <details className="flow-details"><summary>{view.more}</summary><Price card={card} currency={data.currency} />{!view.schoolLayout && <Reasons card={card} school={false} />}<Open card={card} label={data.open} /></details> : <><Price card={card} currency={data.currency} />{!view.schoolLayout && <Reasons card={card} school={false} />}</>}
      <div className="route-catalog-actions">{!view.folded && <Open card={card} label={data.open} />}
        {card.selectable && <button type="button" className="btn btn-primary study-select" data-study-school={card.id} aria-pressed={view.schoolLayout ? selected : undefined} disabled={view.busy} onClick={() => { if (!view.busy) onChoose(card.id); }}>{selected ? data.selected : data.choose}</button>}
        {card.selectable && comparison && <label className="compare-check"><input type="checkbox" data-compare-school={card.id} aria-label={`${comparison.label}: ${card.title}`} checked={checked} disabled={compareDisabled} onChange={event => { if (!compareDisabled) onCompare(card.id, event.currentTarget.checked); }} /><span>{comparison.label}</span></label>}
      </div></article>;
  })}</div></>;
}
