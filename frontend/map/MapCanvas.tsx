import { useEffect, useRef, useState } from 'react';
import type { MapController, MapFactory, MapState } from './leaflet-map';
import type { MapTranslate } from './copy';
import type { CityId } from './model';

// The lazy boundary keeps Leaflet and its browser-only globals out of prerendering.
const loadMap: MapFactory = async (...args) => (await import('./leaflet-map')).createMap(...args);
interface Props extends MapState { t: MapTranslate; theme: string; visible: boolean; enabled: boolean; select: (id: CityId) => void; factory?: MapFactory }
export function MapCanvas({ t, theme, visible, enabled, factory = loadMap, ...state }: Props) {
  const element = useRef<HTMLDivElement>(null), controller = useRef<MapController | null>(null);
  const latest = useRef(state); latest.current = state;
  const [attempt, setAttempt] = useState(0), [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled || !element.current) return;
    const abort = new AbortController(); setError(false);
    void factory(element.current, latest.current, id => latest.current.select(id), abort.signal).then(map => {
      if (abort.signal.aborted) map.destroy();
      else { controller.current = map; map.update(latest.current); }
    }).catch(() => { if (!abort.signal.aborted) setError(true); });
    return () => { abort.abort(); controller.current?.destroy(); controller.current = null; };
  }, [factory, attempt, enabled]);
  useEffect(() => { controller.current?.update(latest.current); }, [state.results, state.selected, state.language, state.kind, theme]);
  useEffect(() => { if (visible) controller.current?.resize(); }, [visible]);
  return <section className="om-map-panel" aria-label={t('mapAria')}>
    <div id="opportunityMap" ref={element} aria-label={t('mapAria')} />
    <div className="om-map-top"><span className="om-map-label"><span className="om-live-dot" />{t('mapCaption')}</span><button type="button" id="fitMap" disabled={!enabled || error} onClick={() => controller.current?.fit()}>{t('wholeJapan')}</button></div>
    <div className="om-map-legend">{(['match', 'other', 'empty'] as const).map(status => <span key={status}><i className={`om-dot is-${status}`} /><span>{t(status === 'match' ? 'legendMatch' : status === 'other' ? 'legendOther' : 'legendEmpty')}</span></span>)}<small className="om-cluster-hint">{t('clusterHint')}</small></div>
    <div id="mapError" className="om-map-error" role="status" hidden={!error}><p>{t('mapError')}</p><button type="button" id="retryMap" onClick={() => setAttempt(value => value + 1)}>{t('retry')}</button></div>
    <span className="om-map-tip">{t('mapTip')}</span>
  </section>;
}
