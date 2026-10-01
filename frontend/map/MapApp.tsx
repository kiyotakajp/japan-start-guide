import { useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { PreferencesProvider, usePreferences } from '../lib/i18n';
import { mapTranslate } from './copy';
import { cities, explore, normalize, queryString, readLocation, teachingChoices, toggleTeaching } from './model';
import type { CityId, Filters } from './model';
import type { MapFactory } from './leaflet-map';
import { MapFilters, PathIcon } from './MapFilters';
import { MapCanvas } from './MapCanvas';
import { CityCounts, CityDetails, CityPhoto, ExternalLink, PhotoCredit } from './CityResults';
import { useCatalog } from './use-catalog';

export function MapApp({ mapFactory }: { mapFactory?: MapFactory }) {
  return <ErrorBoundary><PreferencesProvider><OpportunityMap {...(mapFactory ? { mapFactory } : {})} /></PreferencesProvider></ErrorBoundary>;
}
function OpportunityMap({ mapFactory }: { mapFactory?: MapFactory }) {
  const { language, theme, setLanguage, toggleTheme } = usePreferences();
  const t = mapTranslate(language);
  const resource = useCatalog(), catalog = resource.catalog;
  const [state, setState] = useState<Filters>(normalize), [selected, setSelected] = useState<CityId | null>(null);
  const [initialized, setInitialized] = useState(false), [filtersOpen, setFiltersOpen] = useState(false), [view, setView] = useState<'map' | 'list'>('map');
  const opener = useRef<HTMLButtonElement>(null);
  const [focusTarget, setFocusTarget] = useState<string | null>(null);
  const results = useMemo(() => catalog ? explore(state, catalog) : [], [state, catalog]);
  const matches = useMemo(() => results.filter(row => row.matches).sort((a, b) => b.stageItems.flat().length - a.stageItems.flat().length || a.city[language].localeCompare(b.city[language], language === 'jp' ? 'ja' : language)), [results, language]);
  const row = results.find(item => item.city.id === selected);
  useEffect(() => {
    const restore = () => { const value = readLocation(location.search); setState(value.filters); setSelected(value.selected); if (value.selected && matchMedia('(max-width: 720px)').matches) setView('list'); setInitialized(true); };
    restore(); window.addEventListener('popstate', restore); return () => window.removeEventListener('popstate', restore);
  }, []);
  useEffect(() => { if (initialized) history.replaceState(null, '', `${location.pathname}${queryString(state, selected)}${location.hash}`); }, [state, selected, initialized]);
  useEffect(() => { document.title = `${t('title')} · Japan Start Guide`; }, [language]);
  useEffect(() => {
    if (!focusTarget) return;
    const target = document.getElementById(focusTarget);
    if (target) { target.focus({ preventScroll: !matchMedia('(max-width: 720px)').matches }); setFocusTarget(null); }
  }, [focusTarget, row, view, filtersOpen]);
  const reset = () => { setState(normalize()); setSelected(null); };
  const select = (id: CityId) => { setSelected(id); if (matchMedia('(max-width: 720px)').matches) setView('list'); setFocusTarget('cityDetailTitle'); };
  const back = () => { setSelected(null); setFocusTarget(selected && matches.some(item => item.city.id === selected) ? `city-${selected}` : 'resultsTitle'); };
  const remove = (next: Filters) => { setState(next); setFocusTarget('resultsTitle'); };
  if (resource.status === 'locked') return <div id="mapSessionNotice" role="alert"><p>{t('expired')}</p><a href="/index.html">{t('home')}</a></div>;
  return <>
    <a className="site-skip-link" href="#mapMain">{t('skip')}</a>
    <header className="om-header"><a className="logo" href="/index.html">Japan Start Guide<span className="site-brand-dot">.</span></a><nav aria-label={t('navigation')}><a href="/index.html">{t('home')}</a><span className="om-current" aria-current="page">{t('navMap')}</span><a href="/account.html">{t('cabinet')}</a></nav><div className="om-header-controls"><div className="om-languages" role="group" aria-label={t('languageLabel')}>{(['ru', 'en', 'jp'] as const).map(lang => <button type="button" key={lang} data-language={lang} aria-pressed={lang === language} onClick={() => setLanguage(lang)}>{lang.toUpperCase()}</button>)}</div><button type="button" id="mapTheme" className="om-icon-button" aria-label={t('theme')} onClick={toggleTheme}>◐</button></div></header>
    <main id="mapMain" className="om-main" tabIndex={-1}>
      <div className="om-heading"><div><p className="om-eyebrow">{t('eyebrow')}</p><h1>{t('title')}</h1><p>{t('intro')}</p></div></div>
      <div className="om-mobile-tools"><button type="button" id="openFilters" ref={opener} aria-haspopup="dialog" aria-expanded={filtersOpen} aria-controls="filtersPanel" onClick={() => setFiltersOpen(true)}>{t('filters')}</button><div className="om-view-switch" role="group" aria-label={t('viewLabel')}>{(['map', 'list'] as const).map(mode => <button type="button" key={mode} data-view={mode} aria-pressed={view === mode} onClick={() => setView(mode)}>{t(mode)}{mode === 'list' && <span id="mobileCount"> ({catalog ? matches.length : '—'})</span>}</button>)}</div></div>
      <div className="om-workspace" data-view={view} id="workspace">
        <MapFilters state={state} setState={setState} reset={reset} catalog={catalog} count={matches.length} t={t} open={filtersOpen} close={() => setFiltersOpen(false)} opener={opener} showResults={() => { setFiltersOpen(false); setView('list'); setFocusTarget('resultsTitle'); }} />
        <MapCanvas results={results} selected={selected} language={language} theme={theme} visible={view === 'map'} enabled={catalog !== null} select={select} t={t} {...(mapFactory ? { factory: mapFactory } : {})} />
        <section className="om-results" aria-labelledby="resultsTitle" aria-busy={resource.status === 'loading'}>
          <div className="om-results-heading"><div><p className="om-eyebrow">{t('resultsEyebrow')}</p><h2 id="resultsTitle" tabIndex={-1}>{t('found')} <span id="resultCount" className="om-count">{catalog ? matches.length : '—'}</span></h2></div><p id="resultSummary" className="om-small" role="status">{catalog ? t('summary', { n: matches.length, total: results.length }) : t(resource.status === 'error' ? 'catalogError' : 'loading')}</p>
            <div id="activeFilters" className="om-active">
              {state.path !== 'all' && <button type="button" aria-label={`${t('remove')}: ${t(state.path)}`} onClick={() => remove({ ...state, path: 'all' })}>{t(state.path)} <span aria-hidden="true">×</span></button>}
              {teachingChoices(state.teaching).map(choice => <button type="button" key={choice} aria-label={`${t('remove')}: ${t(choice === 'english' ? 'teachingEnglish' : 'teachingJapanese')}`} onClick={() => remove({ ...state, teaching: toggleTeaching(state.teaching, choice) })}>{t(choice === 'english' ? 'teachingEnglish' : 'teachingJapanese')} <span aria-hidden="true">×</span></button>)}
              {state.fields.map(field => <button type="button" key={field} aria-label={`${t('remove')}: ${t(field)}`} onClick={() => remove({ ...state, fields: state.fields.filter(item => item !== field) })}>{t(field)} <span aria-hidden="true">×</span></button>)}
            </div>
            {resource.status === 'error' && <button type="button" className="om-reset" onClick={resource.retry}>{t('retry')}</button>}
          </div>
          {catalog && (row ? <CityDetails key={row.city.id} row={row} state={state} catalog={catalog} language={language} t={t} back={back} reset={reset} /> : <div id="cityList" className="om-city-list">
            {matches.map(item => <button type="button" key={item.city.id} id={`city-${item.city.id}`} className="om-city-row" data-city={item.city.id} aria-label={`${t('openCity')}: ${item.city[language]}`} onClick={() => select(item.city.id)}><CityPhoto city={item.city} catalog={catalog} language={language} t={t} /><span><span className="om-city-name">{item.city[language]}</span><span className="om-city-region">{t(item.city.region)}</span><CityCounts row={item} t={t} /></span><span className="om-city-arrow" aria-hidden="true">↗</span></button>)}
            {!matches.length && <div className="om-empty"><PathIcon path="all" /><h3>{t('emptyTitle')}</h3><p>{t('emptyText')}</p><button type="button" className="om-reset" onClick={reset}>{t('reset')}</button></div>}
          </div>)}
        </section>
      </div>
      <div className="om-explainer">{(['step1', 'step2', 'step3'] as const).map((key, index) => <div key={key}><span className="om-step">0{index + 1}</span><p>{t(key)}</p></div>)}</div>
      <details className="om-source-note"><summary>{t('limitsTitle')}</summary><p>{t('limits')}</p><p>Made with <ExternalLink href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</ExternalLink> · <ExternalLink href="https://leafletjs.com">Leaflet</ExternalLink></p></details>
      <details className="om-source-note om-photo-sources"><summary>{t('photoSources')}</summary><p>{t('photoChanges')}</p><ul id="photoCredits">{catalog && cities.map(city => { const photo = catalog.photos[city.id]; return photo ? <li key={city.id}><strong>{city[language]}</strong> · <PhotoCredit photo={photo} /></li> : null; })}</ul></details>
      <noscript><p>Для интерактивной карты нужен JavaScript. <a href="/move.html#study">Открыть каталог</a></p></noscript>
    </main>
  </>;
}
