import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Language } from '../lib/i18n';
import { checked, choicesFor, fields, mapUrl, matchesRegion, normalizePreferences, recommend, regions, specialties } from './regions';
import type { WorkField, WorkPreferences, WorkRegion } from './regions';
import { translate } from './copy';
import { clearPending, readPending } from './pending';
import type { PendingChoice } from './pending';
import { fieldLabels, otherFields, primaryFields, RegionPhoto, RegionPhotoCredit, visualFor, WorkIcon } from './visuals';

export interface RentExample { city: string; low: number; high: number; area: string; url: string; checked: string }
export interface WorkProfile { japanese?: string; english?: string; experience?: string; education?: string; budget?: number | null }
export interface PickerProps {
  language: Language; value: WorkPreferences; city: string; profile?: WorkProfile; rents?: RentExample[];
  disabled?: boolean; study?: boolean; map?: ReactNode; inspectedCity?: string | null;
  // The work plan previously disabled every button, including readonly local
  // inspection controls. Own that policy in JSX, without a native DOM override.
  lockAll?:boolean;
  // Optional journey slots keep a single React-owned picker and its state.
  targets?: { controls: HTMLElement; results: HTMLElement };
  onChange: (value: WorkPreferences) => void; onPick: (region: WorkRegion, preferences: WorkPreferences) => void;
}
export function WorkRegionPicker({ language, value, city, profile, rents = [], disabled = false, study = false, map, inspectedCity, targets, onChange, onPick,lockAll=false }: PickerProps) {
  const t = translate(language), prefs = normalizePreferences(value), id = useId();
  const [compared, setCompared] = useState<string[]>([]), [showAll, setShowAll] = useState(false);
  const [pending, setPending] = useState<PendingChoice | null>(null);
  const extraFields = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (otherFields.includes(prefs.field) && extraFields.current) extraFields.current.open = true; }, [prefs.field]);
  useEffect(() => {
    if (map) return;
    const restore = () => setPending(readPending());
    restore(); window.addEventListener('focus',restore); window.addEventListener('storage',restore);
    return () => { window.removeEventListener('focus',restore); window.removeEventListener('storage',restore); };
  }, [Boolean(map)]);
  const candidates = recommend(prefs, city), inspected = regions.find(item => item.cityId === inspectedCity);
  const visible = inspected ? [inspected] : showAll ? candidates : candidates.slice(0,3);
  const comparisons = regions.filter(item => compared.includes(item.id));
  const selected = regions.find(item => item.city.toLowerCase() === city.toLowerCase());
  const profileNotes = profile ? [
    !['n2','n1'].includes(profile.japanese ?? '') ? t('language') : null,
    profile.english && !['unknown','beginner'].includes(profile.english) ? t('english') : null,
    !['up2','under3','3plus'].includes(profile.experience ?? '') ? t('experience') : null,
    t('education'), Number(profile.budget) > 0 ? t('budget') : null,
  ].filter(Boolean) : [];
  const change = (next: WorkPreferences) => { if (disabled) return; setCompared([]); setShowAll(false); onChange(next); };
  const fieldButton = (field: WorkField) => <button key={field} type="button" data-work-field={field} aria-label={fields[field][language]} title={fields[field][language]} aria-pressed={prefs.field === field} disabled={lockAll&&disabled} onClick={() => change(normalizePreferences({field}))}><WorkIcon field={field}/><span>{fieldLabels[field][language]}</span></button>;
  const rent = (region: WorkRegion) => {
    const example = rents.find(item => item.city === region.city);
    if (!example) return <p className="wr-muted">{t('unknownCost')}</p>;
    const money = (value: number) => new Intl.NumberFormat(language === 'jp' ? 'ja-JP' : language, { style:'currency',currency:'JPY',maximumFractionDigits:0 }).format(value);
    const amount = `${money(example.low)}${example.high !== example.low ? ` – ${money(example.high)}` : ''}`;
    return <><strong>{amount}</strong><button type="button" className="visitor-price" disabled={disabled} onClick={event => window.dispatchEvent(new CustomEvent('jsg:convert-yen',{detail:{text:amount,trigger:event.currentTarget}}))}>{{ru:'В другой валюте',en:'In another currency',jp:'他の通貨で'}[language]}</button><p className="wr-muted">{t('rentNote')}</p><a href={example.url} target="_blank" rel="noopener noreferrer">{example.area} ↗</a><small>{t('checked')}: {example.checked}</small></>;
  };
  const controls = <div className="wr-controls">
      <h3 id={`${id}-title`}>{t('title')}</h3><p className="wr-intro">{t('intro')}</p>
      {study && <p className="wr-context">{t('study')}</p>}
      {pending && <div className="wr-pending" role="status"><p>{t('pending')} <strong>{pending.region.name[language]}</strong> · {fields[pending.preferences.field][language]}</p>
        <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => { clearPending(); setPending(null); onPick(pending.region,pending.preferences); }}>{t('apply')}</button>
        <button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => { clearPending(); setPending(null); }}>{t('dismiss')}</button></div>}
      <fieldset disabled={disabled}><legend>{t('field')}</legend><div className="wr-options wr-field-options">{primaryFields.map(fieldButton)}</div><details className="wr-other-fields" ref={extraFields}><summary>{t('otherFields')}</summary><div className="wr-options wr-field-options">{otherFields.map(fieldButton)}</div></details></fieldset>
      {choicesFor(prefs.field).length > 1 && <fieldset disabled={disabled}><legend>{t('specialty')}</legend><div className="wr-options wr-specialties">{choicesFor(prefs.field).map(specialty => <button key={specialty} type="button" data-work-specialty={specialty} aria-pressed={prefs.specialty === specialty} disabled={lockAll&&disabled} onClick={() => change({...prefs,specialty})}>{specialties[specialty][language]}</button>)}</div></fieldset>}
      {profileNotes.length > 0 && <details className="wr-profile"><summary>{t('profile')}</summary><ul>{profileNotes.map(note => <li key={note}>{note}</li>)}</ul></details>}
      {!map && <a className="wr-map-link" href={mapUrl(prefs,city)} target="_blank" rel="noopener noreferrer">{t('map')} ↗</a>}
      <details className="wr-method"><summary>{t('method')}</summary><p>{t('order')}</p><p>{t('methodText')}</p><a href="https://shigoto.mhlw.go.jp/User/topics/detail/584" target="_blank" rel="noopener noreferrer">MHLW · job tag ↗</a></details>
    </div>;
  const results = <div className="wr-results">
      {prefs.field === 'undecided' && !map ? <p className="wr-empty">{t('any')}</p> : <>
        <div className="wr-results-heading" role="status"><h4>{t('results')} <span className="wr-count">{candidates.length}</span></h4><p className="wr-muted">{t('shortDisclaimer')}</p></div>
        {city && (!selected || !matchesRegion(selected,prefs)) && <details className="wr-city-kept"><summary>{t('cityKept')}</summary><p>{t('selectedOutside')}</p></details>}
        {!candidates.length && <p className="wr-empty" role="status">{t('empty')}</p>}
        <div className="wr-grid">{visible.map(region => <article className="wr-card" key={region.id} data-work-region={region.id} data-selected={city.toLowerCase() === region.city.toLowerCase()}>
          <header><RegionPhoto region={region}/><div><h4>{region.name[language]}</h4><small>{visualFor(region).scope[language]}</small></div></header>
          {!matchesRegion(region,prefs) && <p className="wr-context">{t('noData')}</p>}
          <div className="wr-tags">{visualFor(region).tags.map(tag => <span key={tag.en}>{tag[language]}</span>)}</div>
          <footer><button type="button" className="btn btn-primary" disabled={disabled} data-work-pick={region.id} onClick={() => onPick(region,prefs)}>{city.toLowerCase() === region.city.toLowerCase() ? t('selected') : t('select')}</button>
            <label className="wr-compare"><input type="checkbox" checked={compared.includes(region.id)} disabled={disabled || compared.length >= 3 && !compared.includes(region.id)} onChange={() => setCompared(current => current.includes(region.id) ? current.filter(id => id !== region.id) : [...current,region.id].slice(0,3))}/>{t('compare')}</label></footer>
          <details className="wr-card-details"><summary>{t('details')}</summary><p className="wr-muted">{region.scope[language]}</p><p>{region.why[language]}</p><p>{region.check[language]}</p><div className="wr-rent"><h5>{t('costs')}</h5>{rent(region)}</div><p><a href={region.source.url} target="_blank" rel="noopener noreferrer">{region.source.title} ↗</a></p><small>{t('checked')}: {checked} · {region.source.period[language]}</small><p><a href="https://www.hellowork.mhlw.go.jp/" target="_blank" rel="noopener noreferrer">{t('jobs')}</a></p><p className="wr-muted">{t('jobsNote')}</p><RegionPhotoCredit region={region} language={language}/></details>
        </article>)}</div>
        {compared.length >= 3 && <p className="wr-muted" role="status">{t('compareLimit')}</p>}
        {!inspected && candidates.length > 3 && !showAll && <button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => setShowAll(true)}>{t('more')} · {candidates.length-3}</button>}
        {comparisons.length > 1 && <section className="wr-comparison" aria-label={t('compareTitle')}><h4>{t('compareTitle')}</h4><div className="wr-grid">{comparisons.map(region => <article className="wr-card" key={region.id}><header><RegionPhoto region={region}/><div><h4>{region.name[language]}</h4><small>{visualFor(region).scope[language]}</small></div></header><h5>{t('costs')}</h5>{rent(region)}<details><summary>{t('details')}</summary><p>{region.check[language]}</p><RegionPhotoCredit region={region} language={language}/></details></article>)}</div><button type="button" className="btn btn-secondary" disabled={lockAll&&disabled} onClick={() => setCompared([])}>{t('clear')}</button></section>}
      </>}
    </div>;
  if (targets && !map) return <>
    {createPortal(<section className="work-regions next-region-controls" data-work-regions-root="" aria-labelledby={`${id}-title`}>{controls}</section>, targets.controls)}
    {createPortal(<section className="work-regions next-region-results" data-work-regions-root="" aria-labelledby={`${id}-title`}>{results}</section>, targets.results)}
  </>;
  return <section className={`work-regions${map ? ' work-regions-map' : ''}`} aria-labelledby={`${id}-title`}>{controls}{map}{results}</section>;
}
