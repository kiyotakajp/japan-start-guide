import { useEffect, useMemo, useState } from 'react';
import { SiteHeader } from '../components/SiteHeader';
import { usePreferences } from '../lib/i18n';
import { MapCanvas } from '../map/MapCanvas';
import { mapTranslate } from '../map/copy';
import type { MapTranslate } from '../map/copy';
import { cities } from '../map/model';
import type { CityId, CityResult } from '../map/model';
import type { MapFactory } from '../map/leaflet-map';
import { useCatalog } from '../map/use-catalog';
import { WorkRegionPicker } from './WorkRegionPicker';
import { mapUrl, matchesRegion, normalizePreferences, regions } from './regions';
import { translate } from './copy';
import { savePending } from './pending';

export function WorkModeSwitch({ mode }: { mode:'work'|'study' }) {
  const { language } = usePreferences(), t = translate(language);
  return <nav className="wr-mode-switch" aria-label={t('field')}><a href="/map.html" aria-current={mode === 'study' ? 'page' : undefined}>{t('mapStudy')}</a><a href="/map.html?mode=work" aria-current={mode === 'work' ? 'page' : undefined}>{t('mapWork')}</a></nav>;
}
export function workMapRows(input: unknown): CityResult[] {
  return cities.map(city => {
    const region = regions.find(item => item.cityId === city.id);
    return {city,available:[],stageItems:[],failures:[],matches:Boolean(region && matchesRegion(region,input)),hasWorkProfile:Boolean(region),counts:{language:0,university:0,college:0},allCounts:{language:0,university:0,college:0}};
  });
}
export function WorkMap({ mapFactory }: { mapFactory?: MapFactory }) {
  const { language, theme } = usePreferences(), t = translate(language), base = mapTranslate(language);
  const [prefs,setPrefs] = useState(() => normalizePreferences(null));
  const [selected,setSelected] = useState<CityId|null>(null), [chosen,setChosen] = useState('');
  const [notice,setNotice] = useState<'prepared'|'storageError'|null>(null), [ready,setReady] = useState(false);
  const access = useCatalog();
  useEffect(() => {
    const restore = () => {
      const query = new URLSearchParams(location.search);
      setPrefs(normalizePreferences({field:query.get('field'),specialty:query.get('specialty')}));
      setSelected(cities.find(city => city.id === query.get('city'))?.id ?? null);setReady(true);
    };
    restore(); window.addEventListener('popstate',restore); return () => window.removeEventListener('popstate',restore);
  }, []);
  useEffect(() => { if (ready) { const url = new URL(mapUrl(prefs),location.origin); if (selected) url.searchParams.set('city',selected); history.replaceState(null,'',`${url.pathname}${url.search}`); } },[ready,prefs,selected]);
  useEffect(() => { document.title = `${t('mapTitle')} · Japan Start Guide`; },[language]);
  const results = useMemo(() => workMapRows(prefs),[prefs]);
  const mt: MapTranslate = (key, args) => key === 'legendMatch' ? t('match') : key === 'legendOther' ? t('other') : key === 'legendEmpty' ? t('noData') : key === 'mapCaption' || key === 'mapAria' ? t('mapCaption') : base(key,args);
  if (access.status === 'locked') return <div role="alert"><p>{base('expired')}</p><a href="/index.html">{base('home')}</a></div>;
  return <><SiteHeader page="map.html" skipTarget="workMapMain" rootLinks/><main id="workMapMain" className="om-main" tabIndex={-1}>
    <div className="om-heading"><div><h1>{t('mapTitle')}</h1><p>{t('mapIntro')}</p></div></div><WorkModeSwitch mode="work"/>
    <a href="/personal-route.html#result" className="wr-map-link">← {t('back')}</a>
    {notice && <p className="wr-pending" role="status">{t(notice)} <a href="/personal-route.html#result">{t('back')} →</a></p>}
    {access.status === 'error' && <p role="alert">{base('catalogError')} <button type="button" onClick={access.retry}>{base('retry')}</button></p>}
    {selected && !regions.some(region => region.cityId === selected) && <p className="wr-pending" role="status">{cities.find(city => city.id === selected)?.[language]} · {t('noData')}. {t('empty')}</p>}
    <WorkRegionPicker language={language} value={prefs} city={chosen} inspectedCity={selected} disabled={access.status !== 'ready'}
      onChange={value => {setPrefs(value);setSelected(null);setNotice(null);}}
      onPick={(region,value) => {setChosen(region.city);setNotice(savePending(region,value)?'prepared':'storageError');}}
      map={<MapCanvas results={results} selected={selected} language={language} theme={theme} kind="work" visible enabled={access.status === 'ready'} select={id => setSelected(id)} t={mt} {...(mapFactory ? {factory:mapFactory} : {})}/>}/>
    {selected && <button className="btn btn-secondary" type="button" onClick={() => setSelected(null)}>{t('results')}</button>}
    <details className="om-source-note"><summary>{base('limitsTitle')}</summary><p>{t('methodText')}</p><p><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener noreferrer">Natural Earth</a> · <a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a></p></details>
  </main></>;
}
