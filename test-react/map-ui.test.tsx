import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM, VirtualConsole } from 'jsdom';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { MapApp } from '../frontend/map/MapApp';
import { App } from '../frontend/App';
import { MapCanvas } from '../frontend/map/MapCanvas';
import { mapTranslate } from '../frontend/map/copy';
import { catalogSchema } from '../frontend/map/catalog';
import { explore, normalize } from '../frontend/map/model';
import type { MapController, MapFactory, MapState } from '../frontend/map/leaflet-map';

const catalog = catalogSchema.parse(JSON.parse(await readFile('dist/data/opportunity-catalog.json', 'utf8')));
const geo = await readFile('server/owner-map/assets/geography.json', 'utf8');
const dom = new JSDOM('<!doctype html><html><head><title></title></head><body class="opportunity-page"></body></html>', { url: 'https://guide.example/map.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'Element', 'SVGElement', 'Event', 'MouseEvent', 'KeyboardEvent', 'FormData', 'StorageEvent', 'navigator', 'history', 'location'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w), getComputedStyle: w.getComputedStyle.bind(w) });
let compact = false, phone = false;
const media = new Map<string, MediaQueryList>();
w.matchMedia = query => {
  if (!media.has(query)) media.set(query, Object.defineProperty(Object.assign(new w.EventTarget(), { matches: false, media: query, onchange: null, addListener() {}, removeListener() {} }), 'matches', { get() { return query.includes('1199') ? compact : query.includes('720') ? phone : true; } }) as MediaQueryList);
  return media.get(query)!;
};
Object.defineProperty(globalThis, 'matchMedia', { value: w.matchMedia, configurable: true, writable: true });
const modals = new WeakSet<HTMLDialogElement>();
w.HTMLDialogElement.prototype.show = function () { this.open = true; modals.delete(this); };
w.HTMLDialogElement.prototype.showModal = function () { assert.equal(this.open, false); this.open = true; modals.add(this); };
w.HTMLDialogElement.prototype.close = function () { this.open = false; modals.delete(this); };
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent, act, waitFor } = await import('@testing-library/react');
const { hydrateRoot } = await import('react-dom/client');
const fetchData: typeof fetch = async input => new Response(JSON.stringify(String(input).includes('map-access') ? { available: true } : catalog), { headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = fetchData;
const mapInstances: { updates: MapState[]; destroyed: boolean; resizes: number }[] = [];
const fakeMap: MapFactory = async () => {
  const item = { updates: [] as MapState[], destroyed: false, resizes: 0 }; mapInstances.push(item);
  return { update(state) { item.updates.push(state); }, fit() {}, resize() { item.resizes++; }, destroy() { item.destroyed = true; } };
};
afterEach(() => { cleanup(); globalThis.fetch = fetchData; w.localStorage.clear(); w.history.replaceState(null, '', '/map.html'); compact = false; phone = false; media.clear(); mapInstances.length = 0; });
const ready = async (container: HTMLElement) => waitFor(() => assert.equal(container.querySelector('#resultCount')?.textContent, '17'));
const button = (container: HTMLElement, selector: string) => { const node = container.querySelector<HTMLButtonElement>(selector); assert.ok(node, selector); return node; };

test('React map hydrates without mismatches, owns filters, preserves focus and updates both map and URL', async t => {
  const rootNode = document.createElement('div'); rootNode.innerHTML = renderToString(<MapApp mapFactory={fakeMap} />); document.body.append(rootNode);
  const errors: unknown[] = [];
  let root: ReturnType<typeof hydrateRoot> | undefined;
  t.after(async () => { if (root) await act(async () => root!.unmount()); rootNode.remove(); });
  await act(async () => { root = hydrateRoot(rootNode, <StrictMode><MapApp mapFactory={fakeMap} /></StrictMode>, { onRecoverableError: error => errors.push(error) }); });
  await ready(rootNode);
  const fields = button(rootNode, '[data-field="it"]'); fields.focus(); fireEvent.click(fields);
  assert.equal(document.activeElement, fields);
  fireEvent.click(button(rootNode, '[data-path="language-university"]'));
  fireEvent.click(button(rootNode, '[data-teaching="english"]'));
  assert.ok(rootNode.querySelector('[data-city="osaka"]')); assert.ok(rootNode.querySelector('[data-city="kyoto"]'), 'KUAS adds an English engineering/IT pathway in Kyoto');
  assert.equal(new URLSearchParams(w.location.search).get('teaching'), 'english');
  assert.equal(mapInstances.at(-1)?.updates.at(-1)?.results.find(row => row.city.id === 'osaka')?.matches, true);
  fireEvent.click(button(rootNode, '[data-teaching="japanese"]'));
  assert.equal(new URLSearchParams(w.location.search).get('teaching'), 'both');
  fireEvent.click(button(rootNode, '[data-city="osaka"]'));
  assert.equal(document.activeElement?.id, 'cityDetailTitle');
  assert.match(rootNode.querySelector('#cityDetails')?.textContent ?? '', /Стоимость выбранной программы уточни/);
  const programme = rootNode.querySelector('.om-programme'); assert.ok(programme);
  assert.doesNotMatch(programme.closest('article')?.textContent ?? '', /¥/);
  assert.equal(rootNode.querySelector('.om-detail-cta a')?.getAttribute('href'), '/personal-route.html?mapCity=osaka&mapPath=language-university&mapTeaching=both');
  fireEvent.click(button(rootNode, '.om-back'));
  assert.equal(document.activeElement?.id, 'city-osaka');
  assert.equal(errors.length, 0);
  await act(async () => root!.unmount()); root = undefined; rootNode.remove();
  assert.ok(mapInstances.every(item => item.destroyed));
});

test('city details, language/theme, removed chips, same-city pricing and back/forward state remain coherent', async () => {
  w.history.replaceState(null, '', '/map.html?path=language&city=kyoto&region=kanto&japanese=n2');
  const view = render(<MapApp mapFactory={fakeMap} />);
  await waitFor(() => assert.ok(view.container.querySelector('#cityDetailTitle')));
  assert.equal(view.container.querySelector('#cityDetailTitle')?.textContent, 'Киото');
  assert.ok(!w.location.search.includes('region='));
  assert.match(view.container.querySelector('#cityDetails')?.textContent ?? '', /12 месяцев/);
  fireEvent.click(button(view.container, '[data-lang="en"]'));
  assert.equal(view.container.querySelector('#cityDetailTitle')?.textContent, 'Kyoto'); assert.equal(w.localStorage.getItem('siteLanguage'), 'en');
  fireEvent.click(button(view.container, '.theme-toggle')); assert.equal(document.documentElement.dataset.theme, 'dark');
  fireEvent.click(button(view.container, '[data-lang="jp"]')); assert.equal(view.container.querySelector('#cityDetailTitle')?.textContent, '京都');
  fireEvent.click(button(view.container, '#activeFilters button')); assert.equal(document.activeElement?.id, 'resultsTitle');
  w.history.replaceState(null, '', '/map.html?path=college&city=osaka');
  act(() => w.dispatchEvent(new w.PopStateEvent('popstate')));
  assert.equal(view.container.querySelector('#cityDetailTitle')?.textContent, '大阪');
  assert.equal(button(view.container, '[data-path="college"]').getAttribute('aria-pressed'), 'true');
  const ids = Array.from(view.container.querySelectorAll('[id]'), node => node.id); assert.equal(ids.length, new Set(ids).size);
  assert.equal(view.container.querySelectorAll('#photoCredits li').length, 11);
});

test('mobile filters use a modal, Escape restores focus and breakpoint changes release modal state', async () => {
  compact = true; phone = true;
  const view = render(<MapApp mapFactory={fakeMap} />); await ready(view.container);
  const dialog = view.container.querySelector<HTMLDialogElement>('dialog')!;
  assert.equal(dialog.open, false);
  fireEvent.click(button(view.container, '#openFilters')); assert.ok(modals.has(dialog));
  fireEvent.click(button(view.container, '[data-field="business"]'));
  fireEvent(dialog, new w.Event('cancel', { cancelable: true }));
  assert.equal(dialog.open, false); assert.equal(document.activeElement?.id, 'openFilters');
  fireEvent.click(button(view.container, '#openFilters'));
  fireEvent.click(button(view.container, '#applyMobileFilters'));
  assert.equal(dialog.open, false); assert.equal(view.container.querySelector('#workspace')?.getAttribute('data-view'), 'list');
  assert.equal(document.activeElement?.id, 'resultsTitle');
  fireEvent.click(button(view.container, '#openFilters'));
  compact = false; phone = false;
  act(() => media.get('(max-width: 1199px)')?.dispatchEvent(new w.Event('change')));
  assert.equal(dialog.open, true); assert.equal(modals.has(dialog), false);
});

test('map reuses the same header geometry and navigation as home, including the owner alias and mobile menu', async () => {
  const home = new JSDOM(renderToString(<App page="home" />));
  w.history.replaceState(null, '', '/owner/map.html');
  const view = render(<MapApp mapFactory={fakeMap} />); await ready(view.container);
  assert.equal(view.container.querySelectorAll('header').length, 1);
  assert.equal(view.container.querySelector('.om-header'), null);
  for (const selector of ['.header-inner', '.logo', '.nav', '.header-controls', '.lang-buttons', '.theme-toggle']) {
    assert.equal(view.container.querySelector(selector)?.className, home.window.document.querySelector(selector)?.className, selector);
  }
  const links = Array.from(view.container.querySelectorAll('#siteNavigation a'));
  assert.deepEqual(links.map(link => link.textContent), Array.from(home.window.document.querySelectorAll('#siteNavigation a'), link => link.textContent));
  assert.ok(links.every(link => link.getAttribute('href')?.startsWith('/') && !link.getAttribute('href')?.startsWith('/owner/')));
  assert.equal(view.container.querySelector('[aria-current="page"]')?.getAttribute('href'), '/map.html');
  assert.equal(view.container.querySelector('.site-skip-link')?.getAttribute('href'), '#mapMain');
  const menu = button(view.container, '.site-menu-toggle');
  fireEvent.click(menu); assert.equal(menu.getAttribute('aria-expanded'), 'true');
  fireEvent.keyDown(menu, { key: 'Escape' });
  assert.equal(menu.getAttribute('aria-expanded'), 'false'); assert.equal(document.activeElement, menu);
  assert.equal(view.container.querySelector('#resultCount')?.textContent, '17');
  home.window.close();
});

test('catalogue and map failures offer retries without fake zero prices or losing filter answers', async () => {
  let failed = true, mapFailed = true;
  globalThis.fetch = async input => String(input).includes('map-catalog') && failed ? new Response('failure', { status: 500 }) : fetchData(input);
  const factory: MapFactory = async (...args) => { if (mapFailed) throw new Error('Map load failed'); return fakeMap(...args); };
  const view = render(<MapApp mapFactory={factory} />);
  await waitFor(() => assert.match(view.container.querySelector('#resultSummary')?.textContent ?? '', /Не удалось загрузить каталог/));
  assert.equal(view.container.querySelector('#resultCount')?.textContent, '—');
  assert.equal(button(view.container, '[data-path="language"]').disabled, true);
  failed = false; fireEvent.click(button(view.container, '.om-results-heading .om-reset')); await ready(view.container);
  await waitFor(() => assert.equal(view.container.querySelector<HTMLElement>('#mapError')?.hidden, false));
  fireEvent.click(button(view.container, '[data-path="language-university"]')); fireEvent.click(button(view.container, '[data-city="kyoto"]'));
  mapFailed = false; fireEvent.click(button(view.container, '#retryMap'));
  await waitFor(() => assert.ok(mapInstances.length));
  assert.equal(view.container.querySelector('#cityDetailTitle')?.textContent, 'Киото');
  assert.equal(view.container.querySelector<HTMLElement>('#mapError')?.hidden, true);
});

test('revoked session removes the map and data; late catalogue responses cannot resurrect it', async () => {
  let release: (value: Response) => void = () => {};
  globalThis.fetch = async input => String(input).includes('map-access') ? new Response('<h1>Maintenance</h1>', { status: 503 }) : new Promise<Response>(resolve => { release = resolve; });
  const view = render(<MapApp mapFactory={fakeMap} />);
  await waitFor(() => assert.ok(view.container.querySelector('#mapSessionNotice')));
  await act(async () => release(new Response(JSON.stringify(catalog))));
  assert.equal(view.container.querySelector('#opportunityMap'), null);
  assert.equal(view.container.querySelector('#cityList'), null); assert.equal(mapInstances.length, 0);
});

test('offline session probes retain answers, later revocation destroys the mounted map', async () => {
  const view = render(<MapApp mapFactory={fakeMap} />); await ready(view.container);
  await waitFor(() => assert.ok(mapInstances.length));
  fireEvent.click(button(view.container, '[data-city="kyoto"]'));
  globalThis.fetch = async () => { throw new TypeError('Offline'); };
  await act(async () => w.dispatchEvent(new w.Event('pageshow')));
  assert.equal(view.container.querySelector('#cityDetailTitle')?.textContent, 'Киото');
  globalThis.fetch = async () => new Response('expired', { status: 401 });
  await act(async () => w.dispatchEvent(new w.Event('pageshow')));
  assert.ok(view.container.querySelector('#mapSessionNotice'));
  assert.ok(mapInstances.every(item => item.destroyed));
});

test('late map initialization is disposed after unmount rather than leaking a Leaflet instance', async () => {
  let release: (controller: MapController) => void = () => {}, destroyed = false;
  const factory: MapFactory = () => new Promise(resolve => { release = resolve; });
  const view = render(<MapCanvas results={[]} selected={null} language="ru" theme="light" visible enabled select={() => {}} t={mapTranslate('ru')} factory={factory} />);
  view.unmount();
  await act(async () => release({ update() {}, fit() {}, resize() {}, destroy() { destroyed = true; } }));
  assert.equal(destroyed, true);
});

test('real Leaflet renders local polygons, clusters/markers, translated text, keyboard selection and clean remount', async () => {
  Object.defineProperty(w.SVGSVGElement.prototype, 'createSVGRect', { value: () => ({}), configurable: true });
  let disconnected = 0;
  class Observer { observe() {} disconnect() { disconnected++; } unobserve() {} }
  Object.defineProperty(globalThis, 'ResizeObserver', { value: Observer, configurable: true });
  const calls: string[] = [];
  globalThis.fetch = async input => { calls.push(String(input)); return new Response(geo); };
  const { createMap } = await import('../frontend/map/leaflet-map');
  const element = document.createElement('div'); element.id = 'opportunityMap'; document.body.append(element);
  Object.defineProperties(element, { clientWidth: { value: 700 }, clientHeight: { value: 600 } });
  const state: MapState = { results: explore(normalize(), catalog), selected: null, language: 'ru' };
  const choices: string[] = [];
  let controller: MapController | undefined;
  try {
    controller = await createMap(element, state, id => choices.push(id), new AbortController().signal);
    assert.ok(element.querySelector('svg path')); assert.ok(element.querySelector('.om-marker'));
    assert.equal(element.querySelector('.leaflet-control-attribution'), null);
    assert.equal(element.querySelector('img.leaflet-tile'), null);
    assert.deepEqual(calls, ['/map-assets/geography.json']);
    const sapporo = element.querySelector<HTMLElement>('[data-map-city="sapporo"]'); assert.ok(sapporo);
    fireEvent.keyDown(sapporo, { key: ' ' }); assert.deepEqual(choices, ['sapporo']);
    controller.update({ ...state, language: 'en', selected: 'sapporo' });
    assert.match(element.querySelector('[data-map-city="sapporo"]')?.getAttribute('aria-label') ?? '', /Sapporo/);
    assert.ok(element.querySelector('[data-map-city="sapporo"].is-selected'));
    controller.destroy(); controller = undefined;
    assert.equal(element.querySelector('.leaflet-pane'), null); assert.equal(disconnected, 1);
    controller = await createMap(element, state, () => {}, new AbortController().signal);
    assert.ok(element.querySelector('.om-marker')); controller.resize(); controller.fit();
  } finally { controller?.destroy(); element.remove(); Reflect.deleteProperty(globalThis, 'ResizeObserver'); }
});
