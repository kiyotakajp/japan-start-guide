import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TravelCities } from './TravelCities';
import { readTravelCities } from './cities';
import type { CitySeason } from './cities';

export interface TravelCitiesPorts {
  chooseSeason: (season: CitySeason) => void;
  chooseCity: (id: string) => void;
  clearCity: (back: boolean) => void;
  focusPlace: (id: string, index: number) => void;
}
export interface TravelCitiesBinding { refresh: (raw: unknown) => boolean; retire: () => void; active: () => boolean }
const bindings = new WeakMap<HTMLElement, TravelCitiesBinding>(), retired = new WeakSet<HTMLElement>();
export function mountTravelCities(root: HTMLElement, raw: unknown, ports: TravelCitiesPorts): TravelCitiesBinding | null {
  if (retired.has(root) || !root.isConnected) return null;
  const view = readTravelCities(raw);
  if (!view || !ports || ['chooseSeason', 'chooseCity', 'clearCity', 'focusPlace'].some(key => typeof ports[key as keyof TravelCitiesPorts] !== 'function')) return null;
  const previous = bindings.get(root); if (previous) { previous.refresh(view); return previous; }
  const host = root.querySelector<HTMLElement>(':scope > .container'), win = root.ownerDocument.defaultView;
  if (!host || !win) return null;
  host.dataset.travelCitiesOwned = ''; host.dataset.summaryRoot = '';
  const reactRoot = createRoot(host); let current = view, disposed = false;
  const active = () => !disposed && root.isConnected && root.contains(host);
  const enabled = (element: HTMLElement) => active() && element.isConnected && host.contains(element)
    && !element.matches(':disabled') && !element.closest('[inert],[hidden],fieldset[disabled],.hidden-content');
  const known = (id: string) => current.cities.some(city => city.id === id);
  function render() {
    flushSync(() => reactRoot.render(<TravelCities view={current} enabled={enabled}
      chooseSeason={(season, source) => { if (enabled(source)) ports.chooseSeason(season); }}
      chooseCity={(id, source) => { if (!enabled(source)) return; if (id === '') ports.clearCity(false); else if (known(id)) ports.chooseCity(id); }}
      back={source => { if (enabled(source)) { ports.clearCity(true); if (active()) host!.querySelector<HTMLSelectElement>('#citySelect')?.focus({ preventScroll: true }); } }}
      focusPlace={(id, index, source) => {
        if (enabled(source) && current.selectedCityId === id && Number.isInteger(index)
          && current.cities.find(city => city.id === id)?.places.some(place => place.index === index)) ports.focusPlace(id, index);
      }} />));
  }
  function refresh(raw: unknown) { if (!active()) return false; const next = readTravelCities(raw); if (!next) return false; current = next; render(); return true; }
  const hide = (event: PageTransitionEvent) => { if (!event.persisted) retire(); };
  function retire() {
    if (disposed) return; disposed = true; retired.add(root); bindings.delete(root); win!.removeEventListener('pagehide', hide);
    flushSync(() => reactRoot.unmount());
  }
  const binding = { refresh, active, retire }; bindings.set(root, binding); win.addEventListener('pagehide', hide); render(); return binding;
}
export function unmountTravelCities(root: HTMLElement | null): void { if (root) bindings.get(root)?.retire(); }
