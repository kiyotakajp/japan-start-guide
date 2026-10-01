import type * as Leaflet from 'leaflet';
import type { FeatureCollection, Geometry, GeoJsonProperties } from 'geojson';
import { z } from 'zod';
import type { Language } from '../lib/i18n';
import type { CityId, CityResult } from './model';
import { mapTranslate } from './copy';
import { translate as workTranslate } from '../work/copy';

// Local, static geography only. Never request third-party map tiles.
const position = z.array(z.number().finite()).min(2);
const geometry = z.discriminatedUnion('type', [
  z.object({ type: z.literal('Polygon'), coordinates: z.array(z.array(position)) }),
  z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(z.array(z.array(position))) }),
]);
const geography = z.object({ type: z.literal('FeatureCollection'), features: z.array(z.object({
  type: z.literal('Feature'), properties: z.object({ name: z.string() }).passthrough(), geometry,
})).max(300) });
export interface MapState { results: CityResult[]; selected: CityId | null; language: Language; kind?: 'work' }
export interface MapController {
  update(state: MapState): void;
  fit(): void;
  resize(): void;
  destroy(): void;
}
export type MapFactory = (element: HTMLElement, state: MapState, select: (city: CityId) => void, signal: AbortSignal) => Promise<MapController>;
const textNode = (text: string, className = '') => {
  const span = document.createElement('span'); span.textContent = text; span.className = className; return span;
};
const priority: string[] = ['tokyo', 'kyoto', 'fukuoka', 'sapporo', 'sendai', 'nagoya'];
const rank = (id: CityId) => { const index = priority.indexOf(id); return index < 0 ? 100 : index; };

export const createMap: MapFactory = async (element, initial, select, signal) => {
  const [L, response] = await Promise.all([import('leaflet'), fetch('/map-assets/geography.json', { signal, cache: 'no-store', credentials: 'same-origin' })]);
  if (!response.ok) throw new Error('Geography unavailable');
  const data: FeatureCollection<Geometry, GeoJsonProperties> = geography.parse(await response.json());
  signal.throwIfAborted();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = L.map(element, { attributionControl: false, zoomControl: false, minZoom: 4, maxZoom: 10, zoomSnap: .25,
    scrollWheelZoom: false, maxBounds: [[20, 117], [50, 154]], maxBoundsViscosity: .8, zoomAnimation: !reduced, fadeAnimation: !reduced, markerZoomAnimation: !reduced });
  let observer: ResizeObserver | undefined;
  try {
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    const markers = L.layerGroup().addTo(map), labels = L.layerGroup().addTo(map);
    let state = initial;
    const landStyle: Leaflet.StyleFunction = feature => {
      const css = getComputedStyle(document.body), japan = feature?.properties?.name === 'Japan';
      return { fillColor: css.getPropertyValue(japan ? '--om-land' : '--ui-soft').trim(), fillOpacity: japan ? 1 : .6,
        color: css.getPropertyValue('--om-coast').trim(), weight: japan ? 1.1 : .55, opacity: japan ? .9 : .5 };
    };
    const land = L.geoJSON(data, { style: landStyle }).addTo(map).bringToBack();
    function drawMarkers() {
      const focused = document.activeElement instanceof HTMLElement && element.contains(document.activeElement) ? document.activeElement.dataset.mapCity : undefined;
      markers.clearLayers();
      const groups: CityResult[][] = [];
      for (const row of [...state.results].sort((a, b) => rank(a.city.id) - rank(b.city.id))) {
        const point = map.latLngToContainerPoint([row.city.lat, row.city.lng]);
        const group = groups.find(items => items[0] && point.distanceTo(map.latLngToContainerPoint([items[0].city.lat, items[0].city.lng])) < 29);
        if (group) group.push(row); else groups.push([row]);
      }
      const t = mapTranslate(state.language);
      for (const group of groups) {
        const first = group[0]; if (!first) continue;
        const cluster = group.length > 1, matches = group.filter(row => row.matches).length;
        const status = matches ? 'match' : group.some(row => state.kind === 'work' ? row.hasWorkProfile : row.available.length) ? 'other' : 'empty';
        const selected = group.some(row => row.city.id === state.selected);
        const label = group.map(row => row.city[state.language]).join(' · ');
        const description = state.kind === 'work' ? workTranslate(state.language)(status === 'match' ? 'match' : status === 'other' ? 'other' : 'noData') : t(status === 'match' ? 'legendMatch' : status === 'other' ? 'legendOther' : 'legendEmpty');
        const title = `${label} — ${description}${cluster ? ` (${matches}/${group.length})` : ''}`;
        const core = textNode(cluster ? String(matches) : '', cluster ? 'om-cluster-core' : 'om-marker-core');
        if (cluster) { const total = document.createElement('small'); total.textContent = `/${group.length}`; core.append(total); }
        const marker = L.marker([group.reduce((n, row) => n + row.city.lat, 0) / group.length, group.reduce((n, row) => n + row.city.lng, 0) / group.length], {
          title, keyboard: true, zIndexOffset: selected ? 1000 : matches ? 500 : 0,
          icon: L.divIcon({ className: `om-marker is-${status}${selected ? ' is-selected' : ''}${cluster ? ' is-cluster' : ''}`, html: core, iconSize: [40, 40], iconAnchor: [20, 20] }),
        }).addTo(markers);
        marker.on('click', () => {
          if (cluster) map.fitBounds(group.map(row => [row.city.lat, row.city.lng] as [number, number]), { padding: [65, 65], maxZoom: 10, animate: !reduced });
          else select(first.city.id);
        });
        const icon = marker.getElement();
        if (icon) {
          icon.setAttribute('role', 'button'); icon.setAttribute('aria-label', title);
          icon.dataset.mapCity = cluster ? `cluster-${first.city.id}` : first.city.id;
          icon.addEventListener('keydown', event => { if (event.key === ' ') { event.preventDefault(); marker.fire('click'); } });
          if (focused === icon.dataset.mapCity) icon.focus({ preventScroll: true });
        }
        if (cluster || first.city.major || map.getZoom() >= 7 || selected) {
          const left = cluster && ['kyoto', 'fukuoka'].includes(first.city.id);
          marker.bindTooltip(textNode(`${first.city[state.language]}${cluster ? ` +${group.length - 1}` : ''}`), {
            permanent: true, direction: left ? 'left' : first.city.id === 'kyoto' ? 'top' : 'right', className: 'om-city-label', offset: [left ? -8 : 8, first.city.id === 'kyoto' ? -10 : 0],
          });
        }
      }
    }
    function update(next: MapState) {
      state = next; land.setStyle(landStyle); labels.clearLayers();
      const names = state.language === 'ru' ? ['Японское море', 'Тихий океан', 'Хоккайдо', 'Кюсю'] : state.language === 'en' ? ['Sea of Japan', 'Pacific Ocean', 'Hokkaido', 'Kyushu'] : ['日本海', '太平洋', '北海道', '九州'];
      ([[39, 134], [31.4, 141.7], [44.9, 140.4], [31.6, 129]] as const).forEach((point, index) => {
        L.marker([point[0], point[1]], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'om-place-label', html: textNode(names[index] ?? ''), iconSize: [110, 20] }) }).addTo(labels);
      });
      drawMarkers();
    }
    const fit = () => map.fitBounds([[25.7, 127], [45.3, 145]], { padding: [22, 50], animate: !reduced });
    const resize = () => map.invalidateSize({ pan: false });
    fit(); update(initial); map.on('zoomend moveend', drawMarkers);
    if (typeof ResizeObserver !== 'undefined') { observer = new ResizeObserver(resize); observer.observe(element); }
    let destroyed = false;
    return { update, fit, resize, destroy() { if (!destroyed) { destroyed = true; observer?.disconnect(); map.off(); map.remove(); } } };
  } catch (error) { observer?.disconnect(); map.remove(); throw error; }
};
