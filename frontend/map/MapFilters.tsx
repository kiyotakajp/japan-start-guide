import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { Catalog } from './catalog';
import { fieldIds } from './catalog';
import { explore, paths, teachingChoices, toggleTeaching } from './model';
import type { Filters, Path } from './model';
import type { MapTranslate } from './copy';

export function PathIcon({ path }: { path: Path | 'building' | 'map' }) {
  const drawings = {
    all: <><circle cx="12" cy="12" r="9" /><path d="m16 8-3 5-5 3 3-5Z" /></>,
    language: <path d="M5 4h14v12H9l-4 4ZM8 8h8M8 12h5" />,
    university: <path d="m2 9 10-5 10 5-10 5Zm4 2v6q6 5 12 0v-6M22 9v8" />,
    college: <><rect x="4" y="5" width="16" height="13" rx="2" /><path d="M9 21h6M12 18v3m-3-12-2 2 2 2m6-4 2 2-2 2" /></>,
    'study-work': <><rect x="3" y="7" width="18" height="14" rx="3" /><path d="M8 7V3h8v4M3 12q9 6 18 0M12 12v4" /></>,
    building: <path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-5h6v5M8 11h1m6 0h1M11 8h2" />,
    map: <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Zm6-3v15m6-12v15" />,
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{drawings[path === 'language-university' ? 'university' : path === 'language-college' ? 'college' : path]}</svg>;
}
interface Props {
  state: Filters; setState: (state: Filters) => void; reset: () => void; catalog: Catalog | null;
  count: number; t: MapTranslate; open: boolean; close: () => void; showResults: () => void;
  opener: RefObject<HTMLButtonElement | null>;
}
export function MapFilters({ state, setState, reset, catalog, count, t, open, close, showResults, opener }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), direct = useRef<HTMLDetailsElement>(null);
  const closeRef = useRef(close); closeRef.current = close;
  useEffect(() => {
    const node = dialog.current; if (!node) return;
    const compact = matchMedia('(max-width: 1199px)');
    const sync = () => {
      // Close first: a dialog cannot be made modal while already open non-modally.
      if (node.open) node.close();
      if (!compact.matches) node.show();
      else if (open) node.showModal();
    };
    sync(); compact.addEventListener('change', sync);
    return () => { compact.removeEventListener('change', sync); if (node.open) node.close(); };
  }, [open]);
  useEffect(() => { if ((state.path === 'university' || state.path === 'college') && direct.current) direct.current.open = true; }, [state.path]);
  const dismiss = () => { closeRef.current(); opener.current?.focus(); };
  const choices = teachingChoices(state.teaching);
  const pathButton = (path: Path) => <button key={path} type="button" className="om-path" data-path={path} disabled={!catalog} aria-pressed={state.path === path} onClick={() => setState({ ...state, path })}>
    <span className="om-path-icon"><PathIcon path={path} /></span><span className="om-path-title">{t(path)}</span><small>{catalog ? explore({ ...state, path }, catalog).filter(row => row.matches).length : '—'}</small>
  </button>;
  return <dialog open ref={dialog} id="filtersPanel" className="om-filters" aria-labelledby="filtersTitle" onCancel={event => { event.preventDefault(); dismiss(); }}>
    <div className="om-filter-header"><div className="om-filter-heading"><span className="om-filter-symbol"><PathIcon path="all" /></span><h2 id="filtersTitle">{t('filtersTitle')}</h2><button type="button" id="closeFilters" className="om-icon-button" aria-label={t('close')} onClick={dismiss}>×</button></div><p className="om-muted">{t('filtersHint')}</p></div>
    <form id="mapForm" onSubmit={event => event.preventDefault()} onReset={event => { event.preventDefault(); reset(); }}>
      <fieldset><legend>{t('pathLabel')}</legend><div id="pathChoices" className="om-paths">{paths.slice(0, 5).map(pathButton)}<details id="directPaths" className="om-direct" ref={direct}><summary>{t('directPaths')}</summary>{paths.slice(5).map(pathButton)}</details></div></fieldset>
      <div className="om-divider" />
      <fieldset aria-describedby="teachingHelp teachingHint"><legend>{t('teachingLabel')}</legend><div id="teachingChoices" className="om-teaching">{(['japanese', 'english'] as const).map(choice => <button type="button" key={choice} className="om-chip" data-teaching={choice} disabled={!catalog} aria-pressed={choices.includes(choice)} onClick={() => setState({ ...state, teaching: toggleTeaching(state.teaching, choice) })}>{t(`${choice}Button`)}</button>)}</div><p id="teachingHelp" className="om-small">{t('teachingHelp')}</p><p id="teachingHint" className="om-small">{choices.includes('english') ? t('englishHint') : choices.length ? t('japaneseTeachingHint') : state.fields.length ? t('generalFieldHint') : ''}</p></fieldset>
      <fieldset><legend>{t('fieldLabel')}</legend><div id="fieldChoices" className="om-chips">{fieldIds.map(field => <button key={field} type="button" className="om-chip" data-field={field} disabled={!catalog} aria-pressed={state.fields.includes(field)} onClick={() => setState({ ...state, fields: state.fields.includes(field) ? state.fields.filter(item => item !== field) : [...state.fields, field] })}>{t(field)}</button>)}</div><p className="om-small">{t('fieldsHint')}</p></fieldset>
      <button type="reset" className="om-reset">{t('reset')}</button>
    </form>
    <div className="om-filter-footer"><button type="button" id="applyMobileFilters" className="om-primary" disabled={!catalog} onClick={showResults}><PathIcon path="map" /><span>{t('showResults')}</span><span id="filterResultCount" className="om-footer-count">{catalog ? count : '—'}</span></button><div className="om-filter-bottom"><span className="om-live-dot" /><span>{t('auto')}</span></div></div>
  </dialog>;
}
