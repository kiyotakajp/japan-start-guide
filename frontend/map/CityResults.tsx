import { useState } from 'react';
import type { PropsWithChildren } from 'react';
import type { Catalog, Photo } from './catalog';
import type { City, CityResult, Filters, MatchedSchool } from './model';
import { fee, routeUrl, stages } from './model';
import type { Language } from '../lib/i18n';
import type { MapKey, MapTranslate } from './copy';
import { PathIcon } from './MapFilters';
import { catalogueUrl } from '../route/study-context';

export function ExternalLink({ href, children }: PropsWithChildren<{ href: string }>) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}
export function PhotoCredit({ photo }: { photo: Photo }) {
  return <><ExternalLink href={photo.source}>{photo.author}</ExternalLink> · <ExternalLink href={photo.licenseUrl}>{photo.license}</ExternalLink></>;
}
const travelPhotos = new Set(['sapporo', 'tokyo', 'kyoto', 'osaka', 'fukuoka', 'okinawa', 'nara', 'kanazawa', 'hiroshima']);
export function CityPhoto({ city, catalog, language, t, cover = false }: { city: City; catalog: Catalog; language: Language; t: MapTranslate; cover?: boolean }) {
  const [failed, setFailed] = useState(false);
  const photo = catalog.photos[city.id];
  const src = photo?.src ?? (travelPhotos.has(city.id) ? `/assets/images/travel/${city.id}-card.webp` : null);
  if (!src || failed) return cover ? null : <span className="om-city-illustration" aria-hidden="true"><PathIcon path="building" /><span>{city.jp}</span></span>;
  const img = <img className={cover ? 'om-detail-cover' : 'om-city-thumb'} src={src} alt={cover ? city[language] : ''} loading="lazy" decoding="async" width={cover ? 400 : 90} height={cover ? 150 : 80} onError={() => setFailed(true)} />;
  return cover && photo ? <figure className="om-city-photo">{img}<figcaption className="om-photo-credit">{t('photo')}: <PhotoCredit photo={photo} /></figcaption></figure> : img;
}
export function CityCounts({ row, t }: { row: CityResult; t: MapTranslate }) {
  return <span className="om-city-counts">{([['language', 'schoolsLabel'], ['university', 'universitiesLabel'], ['college', 'collegesLabel']] as const).map(([type, label]) => <span key={type}>{t(label)}: <b>{row.counts[type]}</b></span>)}</span>;
}
function SchoolCard({ item, city, state, language, t }: { item: MatchedSchool; city: City; state: Filters; language: Language; t: MapTranslate }) {
  const price = fee(item, city), campus = item.campuses[city.key];
  const money = (value: number) => `¥${new Intl.NumberFormat(language === 'jp' ? 'ja-JP' : language).format(value)}`;
  return <article className="om-school" data-school={item.id}>
    <span className="om-school-name">{campus?.name ?? item.name}</span>
    {item.english.map(programme => <div key={programme.id} className="om-programme"><strong>{programme.name}</strong><p>{programme.summary[language]}</p><ExternalLink href={programme.admissions}>{t('programme')}</ExternalLink></div>)}
    {price ? <><p className="om-small">{t('feeLabel')}</p><p className="om-fee">{money(price.low)}{price.high !== price.low ? `–${money(price.high)}` : ''}</p><p>{t('feeHint')}</p><p>{t('feePeriod')}</p>{price.insurance && <p>{t('feeInsurance')}</p>}</> : <p className="om-fee">{t('feeUnknown')}</p>}
    <div className="om-school-links"><a href={catalogueUrl({ ...state, city: city.id }, item.id)}>{t('details')}</a>{campus?.url && <ExternalLink href={campus.url}>{t('source')}</ExternalLink>}{price?.source && <ExternalLink href={price.source}>{t('feesSource')}</ExternalLink>}</div>
  </article>;
}
export function CityDetails({ row, state, catalog, language, t, back, reset }: { row: CityResult; state: Filters; catalog: Catalog; language: Language; t: MapTranslate; back: () => void; reset: () => void }) {
  const chain = stages(state).length > 1;
  const warnings: MapKey[] = [];
  if (row.city.area) warnings.push('areaNote');
  if (chain) warnings.push('chainAdvice');
  if (state.path === 'study-work') warnings.push('workAdvice');
  if (state.teaching === 'english' || state.teaching === 'both') warnings.push('englishAdvice');
  return <div id="cityDetails" className="om-city-details">
    <button type="button" className="om-back" onClick={back}>{t('back')}</button>
    <CityPhoto key={row.city.id} city={row.city} catalog={catalog} language={language} t={t} cover />
    <h3 tabIndex={-1} id="cityDetailTitle">{row.city[language]}</h3><p className="om-small">{t(row.city.region)}</p>
    {row.matches ? <><p className="om-match-note"><span className="om-live-dot" />{t(chain ? 'chainMatch' : 'oneMatch')}</p><div className="om-detail-cta"><a className="om-primary" href={routeUrl(row.city, state)}>{t('build')}</a></div><p className="om-small">{t('buildHint')}</p></> : <div className="om-advice"><strong>{t('whyNot')}</strong>{row.failures.map(key => <p key={key}>{t(key)}</p>)}<button type="button" className="om-reset" onClick={reset}>{t('reset')}</button></div>}
    {row.stageItems.map((items, index) => items.length > 0 && <section className="om-stage" key={index}><h4>{t(chain ? index ? 'secondStage' : 'firstStage' : 'options')} · {items.length}</h4>
      {items.slice(0, 2).map(item => <SchoolCard key={item.id} item={item} city={row.city} state={state} language={language} t={t} />)}
      {items.length > 2 && <details className="om-stage-more"><summary>{t('moreSchools')} (+{items.length - 2})</summary>{items.slice(2).map(item => <SchoolCard key={item.id} item={item} city={row.city} state={state} language={language} t={t} />)}</details>}
    </section>)}
    {warnings.length > 0 && <div className="om-advice"><strong>{t('adviceTitle')}</strong>{warnings.map(key => <p key={key}>{t(key)}</p>)}</div>}
  </div>;
}
