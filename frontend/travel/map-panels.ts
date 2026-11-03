import type { Language } from '../lib/i18n';
import type { TravelPanelComposition, TravelPanelDrawing } from './custom-places-binding';
import { renderMapPanels } from './MapPanels';
import { availableTravelControl } from './controls';
import { isRouteFilter, routeFilters } from './ready-routes';
import type { RouteFilter } from './ready-routes';
import { record, text, list } from './projection';
import { isPlaceStatus } from './custom-places';
import type { PlaceStatus } from './custom-places';

export const mapPanelCopyKeys = ['title','intro','all','routes','journey','cities','cityHint','places','focus','budget','details',
  'popupSelect','popupActive','popupVisited','popupWant','popupFavorite','popupNone','popupButtonVisited','popupButtonWant','popupButtonFavorite'] as const;
interface MapRoute { id: string; category: Exclude<RouteFilter, 'all'>; icon: string; title: string; summary: string; meta: string; cityIds: string[] }
interface MapCity { id: string; name: string; popupName: string; status: PlaceStatus | 'none'; image: string; tags: string[]; description: string;
  places: { name: string; description: string; rating: number; tags: string[] }[] }
export interface MapPanelsView {
  language: Language; filter: RouteFilter; activeRouteId: string;
  copy: Record<typeof mapPanelCopyKeys[number], string>; filters: { id: RouteFilter; label: string }[];
  routes: MapRoute[]; cities: MapCity[];
}
export interface MapPanelsTargets { choices: HTMLElement; itinerary: HTMLElement }
type MapPanelAction = 'route' | 'filter' | 'city' | 'all' | 'budget' | 'details';
export type MapPanelsPorts = Record<MapPanelAction, (id: string) => void> & { selectCity: (id: string) => void; setStatus: (id: string, status: PlaceStatus) => void };
export type MapPopupKind = 'city' | 'route' | 'place';
export interface MapPopupTarget { kind: MapPopupKind; cityId: string; index: number; target: HTMLElement }
export interface MapPanelsBinding { refresh: (raw: unknown) => boolean; active: () => boolean; retire: () => void;
  popup: (kind: MapPopupKind, cityId: string, index?: number) => HTMLElement | null }
export interface MapPanelsPresentation { view: MapPanelsView; targets: MapPanelsTargets; focusedCity: string; popups: ReadonlyMap<string, MapPopupTarget>;
  act: (action: MapPanelAction, id: string, source: HTMLElement) => void;
  popupAction: (action: 'select' | PlaceStatus, popup: MapPopupTarget, source: HTMLElement) => void }
type Compose = (root: HTMLElement, draw: TravelPanelDrawing, prepare: () => void) => TravelPanelComposition | null;
function identity(value: unknown): string { const id = text(value, 64); if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw Error('Invalid map identity'); return id; }
function unique(values: readonly string[]): boolean { return new Set(values).size === values.length; }
export function readMapPanels(raw: unknown): MapPanelsView | null {
  try {
    const s = record(raw), copy = record(s.copy);
    if ((s.language !== 'ru' && s.language !== 'en' && s.language !== 'jp') || !isRouteFilter(s.filter)) return null;
    const cities = list(s.cities, value => {
      const city = record(value), id = identity(city.id), image = text(city.image, 250);
      if (image !== `assets/images/travel/${id}-card.webp` || (!isPlaceStatus(city.status) && city.status !== 'none')) throw Error('Invalid map photo/status');
      return { id, image, status:city.status, name: text(city.name, 500), popupName:text(city.popupName,500), description: text(city.description), tags: list(city.tags, value => text(value, 500), 30),
        places: list(city.places, value => { const place = record(value);
          if (typeof place.rating !== 'number' || !Number.isInteger(place.rating) || place.rating < 0 || place.rating > 5) throw Error('Invalid map place rating');
          return { name: text(place.name, 500), description: text(place.description), rating:place.rating, tags:list(place.tags,value=>text(value,500),30) }; }, 80) } satisfies MapCity;
    }, 30);
    const routes = list(s.routes, value => {
      const route = record(value), id = identity(route.id), cityIds = list(route.cityIds, identity, 30);
      if (!isRouteFilter(route.category) || route.category === 'all' || !unique(cityIds) || cityIds.some(id => !cities.some(city => city.id === id))) throw Error('Invalid map route');
      return { id, category: route.category, cityIds, icon: text(route.icon, 32), title: text(route.title, 500), summary: text(route.summary), meta: text(route.meta, 500) } satisfies MapRoute;
    }, 50);
    const filters = list(s.filters, value => { const filter = record(value); if (!isRouteFilter(filter.id)) throw Error('Invalid map filter'); return { id: filter.id, label: text(filter.label, 500) }; }, 6);
    const activeRouteId = text(s.activeRouteId, 64);
    if (!unique(cities.map(item => item.id)) || !unique(routes.map(item => item.id)) || (activeRouteId && !routes.some(item => item.id === activeRouteId))
      || filters.length !== routeFilters.length || routeFilters.some((id, index) => filters[index]?.id !== id)) return null;
    return { language: s.language, filter: s.filter, activeRouteId, cities, routes, filters,
      copy: Object.fromEntries(mapPanelCopyKeys.map(key => [key, text(copy[key])])) as MapPanelsView['copy'] };
  } catch { return null; }
}
/** Only presentation/inspection state lives here; map, route selection and storage stay canonical. */
export function bindMapPanels(root: HTMLElement, targets: MapPanelsTargets, raw: unknown, ports: MapPanelsPorts, compose: Compose): MapPanelsBinding | null {
  let view = readMapPanels(raw), disposed = false, focusedCity = '';
  const hosts = { ...targets }, nodes = Object.values(hosts), scope = hosts.choices?.closest<HTMLElement>('.travel-map-workspace');
  if (!view || !root.isConnected || !scope || root.closest('.map-section') !== scope.closest('.map-section')
    || !ports || (['route','filter','city','all','budget','details','selectCity','setStatus'] as const).some(key => typeof ports[key] !== 'function')
    || nodes.length !== 2 || new Set(nodes).size !== 2 || nodes.some(node => !node?.isConnected || !scope.contains(node) || root.contains(node) || node.contains(root))
    || hosts.choices.contains(hosts.itinerary) || hosts.itinerary.contains(hosts.choices)) return null;
  let composition: TravelPanelComposition | null = null;
  const popups = new Map<string,MapPopupTarget>();
  const active = () => !disposed && root.isConnected && root.closest('.map-section') === scope.closest('.map-section')
    && nodes.every(node => node.isConnected && scope.contains(node)) && (composition?.active() ?? true);
  const act: MapPanelsPresentation['act'] = (action, id, source) => {
    if (!active() || !availableTravelControl(source) || !nodes.some(node => node.contains(source))) return;
    const route = view!.routes.find(item => item.id === view!.activeRouteId);
    if (action === 'route' && !view!.routes.some(item => item.id === id && (view!.filter === 'all' || item.category === view!.filter))) return;
    if (action === 'filter' && !view!.filters.some(filter => filter.id === id)) return;
    if ((action === 'budget' || action === 'details') && (!route || route.id !== id)) return;
    if (action === 'city') {
      if (!view!.cities.some(city => city.id === id) || (route && !route.cityIds.includes(id))) return;
      focusedCity = id; composition?.refresh();
    }
    ports[action](id);
  };
  const knownPopup = (popup: MapPopupTarget) => {
    const city=view!.cities.find(city=>city.id===popup.cityId);
    return city && (popup.kind==='city' || (popup.kind==='place' ? Boolean(city.places[popup.index])
      : view!.routes.find(route=>route.id===view!.activeRouteId)?.cityIds.includes(city.id)));
  };
  const popupAction: MapPanelsPresentation['popupAction'] = (action,popup,source) => {
    if (!active() || !availableTravelControl(scope) || !knownPopup(popup) || ![...popups.values()].includes(popup) || !popup.target.contains(source) || !availableTravelControl(source)) return;
    if (action==='select') ports.selectCity(popup.cityId);
    else if (popup.kind==='city' && isPlaceStatus(action)) ports.setStatus(popup.cityId,action);
  };
  // Do not clear good/native hosts until the existing cohort has accepted this view slot.
  composition = compose(root, (h, portal) => active() ? renderMapPanels({ createElement: h }, portal, { view: view!, targets: hosts, focusedCity, popups, act, popupAction }) : null,
    () => { for (const node of nodes) node.replaceChildren(); });
  if (!composition) return null;
  for (const node of nodes) node.dataset.summaryRoot = '';
  return {
    active,
    refresh(raw) {
      if (!active()) return false; const next = readMapPanels(raw); if (!next) return false;
      view = next; const route = next.routes.find(item => item.id === next.activeRouteId);
      for (const [key,popup] of popups) if (!knownPopup(popup)) popups.delete(key);
      if (!next.cities.some(city => city.id === focusedCity) || (route && !route.cityIds.includes(focusedCity))) focusedCity = '';
      return composition!.refresh();
    },
    popup(kind,cityId,index=0) {
      if (!active() || !['city','route','place'].includes(kind) || !Number.isInteger(index) || index<0) return null;
      const key=`${kind}:${cityId}:${kind==='place'?index:0}`, previous=popups.get(key);
      if (previous) return knownPopup(previous)?previous.target:null;
      const popup={kind,cityId,index,target:root.ownerDocument.createElement('div')};
      if (!knownPopup(popup)) return null;
      popup.target.dataset.travelMapOwned='';popup.target.dataset.summaryRoot='';popups.set(key,popup);composition!.refresh();return popup.target;
    },
    retire() { if (disposed) return; disposed = true; popups.clear();composition!.retire(); },
  };
}
