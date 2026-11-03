import { createRoot } from 'react-dom/client';
import { availableTravelControl } from './controls';
import { flushSync } from 'react-dom';
import { ReadyRoutes } from './ReadyRoutes';
import { readReadyRoutes } from './ready-routes';
import type { ReadyRoutesView, RouteFilter } from './ready-routes';

export interface ReadyRoutesPorts {
  selectFilter: (id: RouteFilter) => void;
  selectMap: (id: string) => void;
  openBudget: (id: string) => void;
}
export interface ReadyRoutesBinding {
  refresh: (raw: unknown) => boolean;
  show: (id: string, back: boolean) => boolean;
  retire: () => void;
  active: () => boolean;
}
const bindings = new WeakMap<HTMLElement, ReadyRoutesBinding>();
const retired = new WeakSet<HTMLElement>();

export function mountReadyRoutes(root: HTMLElement, raw: unknown, ports: ReadyRoutesPorts): ReadyRoutesBinding | null {
  if (retired.has(root) || !root.isConnected) return null;
  const view = readReadyRoutes(raw);
  if (!view || !ports || ['selectFilter', 'selectMap', 'openBudget'].some(key => typeof ports[key as keyof ReadyRoutesPorts] !== 'function')) return null;
  const previous = bindings.get(root);
  if (previous) { previous.refresh(view); return previous; }
  const grid = root.querySelector<HTMLElement>('#readyRoutesGrid'), filters = root.querySelector<HTMLElement>('.route-filter-buttons');
  const win = root.ownerDocument.defaultView;
  if (!grid || !filters || !win) return null;
  const host = root.ownerDocument.createElement('span'); host.hidden = true; host.dataset.readyRoutesRoot = ''; root.append(host);
  grid.replaceChildren(); filters.replaceChildren();
  const reactRoot = createRoot(host), expanded = new Set<string>(), sections = new Set<string>();
  let current: ReadyRoutesView = view, disposed = false;
  for (const item of view.items) sections.add(`${item.id}:plan`);
  const active = () => !disposed && root.isConnected && root.contains(host) && root.contains(grid) && root.contains(filters);
  // Keep the existing route-card visibility policy; its JSX controls route faces/filter membership.
  const enabled = (element: HTMLElement) => active() && root.contains(element) && availableTravelControl(element, false);
  const capture = () => {
    if (!active()) return;
    for (const details of grid.querySelectorAll<HTMLDetailsElement>('details[data-route-section]')) {
      const key = details.dataset.routeSection!;
      if (details.open) sections.add(key); else sections.delete(key);
    }
  };
  const known = (id: string) => current.items.some(item => item.id === id && (current.filter === 'all' || item.category === current.filter));
  function render() {
    flushSync(() => reactRoot.render(<ReadyRoutes view={current} grid={grid!} filters={filters!} expanded={expanded} sections={sections}
      enabled={enabled} flip={show}
      section={(key, open) => { if (active()) { if (open) sections.add(key); else sections.delete(key); } }}
      chooseFilter={(id, source) => { if (enabled(source)) { capture(); ports.selectFilter(id); } }}
      chooseMap={(id, source) => { if (known(id) && enabled(source)) { capture(); ports.selectMap(id); } }}
      budget={(id, source) => { if (known(id) && enabled(source)) ports.openBudget(id); }} />));
  }
  function show(id: string, back: boolean, tips = false): boolean {
    if (!active() || !known(id) || typeof back !== 'boolean') return false;
    const card = grid!.querySelector<HTMLElement>(`[data-route-card="${id}"]`);
    if (!card) return false;
    capture();
    if (tips) { sections.add(`${id}:plan`); sections.add(`${id}:advice`); }
    if (back) expanded.add(id); else expanded.delete(id);
    render();
    const face = card.querySelector<HTMLElement>(back ? '.route-side-back' : '.route-side-front');
    if (!win!.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      face?.getAnimations?.().forEach(animation => animation.cancel());
      face?.animate?.([
        { transform: `perspective(1000px) rotateY(${back ? '-75deg' : '75deg'})`, opacity: .25 },
        { transform: 'perspective(1000px) rotateY(0deg)', opacity: 1 },
      ], { duration: 280, easing: 'cubic-bezier(.2,.65,.3,1)' });
    }
    card.querySelector<HTMLButtonElement>(back ? '[data-route-return]' : '[data-route-details]')?.focus({ preventScroll: true });
    card.scrollIntoView?.({ block: 'nearest', behavior: 'auto' });
    return true;
  }
  function refresh(raw: unknown) {
    if (!active()) return false;
    const next = readReadyRoutes(raw); if (!next) return false;
    capture();
    for (const item of next.items) if (!current.items.some(previous => previous.id === item.id)) sections.add(`${item.id}:plan`);
    current = next; render(); return true;
  }
  const hide = (event: PageTransitionEvent) => { if (!event.persisted) retire(); };
  function retire() {
    if (disposed) return;
    disposed = true; retired.add(root); bindings.delete(root); win!.removeEventListener('pagehide', hide);
    flushSync(() => reactRoot.unmount()); host.remove();
  }
  const binding = { refresh, show, retire, active };
  bindings.set(root, binding); win.addEventListener('pagehide', hide); render(); return binding;
}
export function unmountReadyRoutes(root: HTMLElement | null): void {
  if (root) bindings.get(root)?.retire();
}
