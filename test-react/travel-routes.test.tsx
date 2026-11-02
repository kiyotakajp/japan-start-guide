import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { mountReadyRoutes, unmountReadyRoutes } from '../frontend/travel/ready-routes-binding';
import { readReadyRoutes, routeCopyKeys, routeDuration, routeFilters, routeYenShortcut } from '../frontend/travel/ready-routes';
import type { ReadyRoute, ReadyRoutesView } from '../frontend/travel/ready-routes';

const item = (id: string, category: ReadyRoute['category']): ReadyRoute => ({ id, category, icon: '🌸', categoryLabel: category,
  title: `Title ${id}`, summary: 'Route description', days: 7, cover: `assets/images/travel/ready-routes/portrait-v2/${id}.webp`,
  cities: ['Tokyo', 'Kyoto'], budget: { amount: '¥10,000–20,000', note: 'Estimate only' },
  plan: [{ day: 'Day 1', text: 'Walk in Kyoto' }], transport: 'Train', places: ['Garden'], advice: ['Book ahead'] });
function packet(): ReadyRoutesView {
  return { language: 'en', filter: 'all', activeRouteId: null, copy: Object.fromEntries(routeCopyKeys.map(key => [key, key])) as ReadyRoutesView['copy'],
    filters: routeFilters.map(id => ({ id, label: id })), items: [item('first-time-7', 'classic'), item('food-night', 'food')] };
}
function fixture(t: TestContext, motion = true) {
  const dom = new JSDOM('<section id="readyRoutes"><div class="route-filter-buttons"></div><div id="readyRoutesGrid"></div></section>', { url: 'https://example.test', pretendToBeVisual: true });
  const w = dom.window, d = w.document, root = d.getElementById('readyRoutes')!;
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) {
    Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  }
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  w.matchMedia = () => ({ matches: motion } as unknown as MediaQueryList);
  w.HTMLElement.prototype.scrollIntoView = () => {};
  const actions: string[] = [], conversions: unknown[] = [], errors: unknown[] = [];
  w.addEventListener('error', event => errors.push(event.error));
  w.addEventListener('jsg:convert-yen', event => conversions.push((event as CustomEvent).detail));
  let view = packet(), binding!: NonNullable<ReturnType<typeof mountReadyRoutes>>;
  const ports = {
    selectFilter(id: ReadyRoutesView['filter']) { actions.push(`filter:${id}`); update({ ...view, filter: id }); },
    selectMap(id: string) { actions.push(`map:${id}`); update({ ...view, activeRouteId: view.activeRouteId === id ? null : id }); },
    openBudget(id: string) { actions.push(`budget:${id}`); },
  };
  function update(next: ReadyRoutesView) { view = next; return binding.refresh(view); }
  act(() => { binding = mountReadyRoutes(root, view, ports)!; });
  t.after(() => { act(() => unmountReadyRoutes(root)); assert.deepEqual(errors, []); w.close(); });
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => { const node = root.querySelector<T>(selector); assert.ok(node, selector); return node; };
  const click = (selector: string) => act(() => find<HTMLButtonElement>(selector).click());
  const refresh = (next: ReadyRoutesView) => act(() => { assert.equal(update(next), true); });
  return { w, d, root, binding, actions, conversions, find, click, refresh, ports, view: () => view };
}

test('route projection copies bounded records without sharing catalogue or nested arrays', () => {
  const raw = packet(), before = structuredClone(raw), view = readReadyRoutes(raw)!;
  assert.deepEqual(view, before); view.items[0]!.plan[0]!.text = 'Changed'; view.filters[0]!.label = 'Changed';
  assert.deepEqual(raw, before);
  assert.equal(routeDuration(1, 'en'), '1 day'); assert.equal(routeDuration(3, 'en'), '3 days');
  assert.equal(routeDuration(1, 'ru'), '1 день'); assert.equal(routeDuration(3, 'ru'), '3 дня');
  assert.equal(routeDuration(11, 'ru'), '11 дней'); assert.equal(routeDuration(12, 'jp'), '12日間');
});

test('malformed, duplicate, oversized or remote route records are rejected atomically', () => {
  const cases: unknown[] = [null, [], {}, { ...packet(), language: 'ja' }, { ...packet(), filter: '__proto__' }, { ...packet(), activeRouteId: 'missing' }];
  for (const patch of [{ id: 'x"]<img>' }, { days: NaN }, { days: 0 }, { days: 61 }, { days: '7' }, { cover: 'https://example.test/pixel' }, { summary: 'x'.repeat(12001) }, { category: 'all' }, { plan: [null] }, { advice: {} }]) {
    const raw = packet(); Object.assign(raw.items[0]!, patch); cases.push(raw);
  }
  const duplicate = packet(); duplicate.items.push(duplicate.items[0]!); cases.push(duplicate);
  const filters = packet(); filters.filters.reverse(); cases.push(filters);
  for (const raw of cases) assert.equal(readReadyRoutes(raw), null);
});

test('yen shortcut accepts only explicit safe ordered yen amounts, not arbitrary numbers', () => {
  assert.deepEqual(routeYenShortcut('¥10,000–20,000'), [10000, 20000]); assert.deepEqual(routeYenShortcut('¥0'), [0]);
  for (const raw of ['100', '$100', '<img>', '¥20–10', '¥Infinity', '¥1,000,000,000,001', '¥10+', '¥0.1']) assert.equal(routeYenShortcut(raw), null);
});

test('cards retain both faces, local photos, itinerary, accessible actions and one currency button', t => {
  const f = fixture(t), card = f.find('[data-route-card="first-time-7"]');
  assert.equal(f.root.querySelectorAll('[data-route-card]').length, 2);
  assert.equal(f.root.querySelectorAll('[data-route-filter]').length, 6);
  assert.equal(card.querySelector<HTMLImageElement>('img')!.getAttribute('src'), packet().items[0]!.cover);
  assert.equal(card.querySelector<HTMLImageElement>('img')!.getAttribute('loading'), 'lazy');
  assert.equal(card.querySelectorAll('.visitor-price').length, 1);
  assert.equal(card.querySelector<HTMLDetailsElement>('[data-route-plan]')!.open, true);
  for (const control of card.querySelectorAll('[aria-controls]')) assert.ok(f.d.getElementById(control.getAttribute('aria-controls')!));
  f.click('[data-route-details="first-time-7"]');
  assert.equal(card.dataset.routeSide, 'back'); assert.equal(f.find('.route-side-front').hidden, true);
  assert.equal(f.d.activeElement, f.find('[data-route-return="first-time-7"]'));
  assert.equal(card.getAttribute('aria-labelledby'), 'route-back-title-first-time-7');
  act(() => card.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  assert.equal(card.dataset.routeSide, 'front'); assert.equal(f.d.activeElement, f.find('[data-route-details="first-time-7"]'));
});

test('native disclosure changes survive immediate locale and map refresh without losing focus or node identity', t => {
  const f = fixture(t); f.click('[data-route-details="first-time-7"]');
  const card = f.find('[data-route-card="first-time-7"]'), plan = f.find<HTMLDetailsElement>('[data-route-plan="first-time-7"]');
  const focused = f.find<HTMLButtonElement>('[data-route-return="first-time-7"]'); focused.focus();
  plan.open = false; // deliberately do not wait for the browser toggle event
  for (const language of ['jp', 'ru', 'en'] as const) {
    f.refresh({ ...f.view(), language });
    assert.equal(f.find('[data-route-card="first-time-7"]'), card); assert.equal(plan.open, false);
    assert.equal(f.d.activeElement, focused); assert.equal(card.dataset.routeSide, 'back');
  }
  f.click('[data-route-map="first-time-7"]'); assert.equal(plan.open, false);
  assert.equal(card.classList.contains('is-map-active'), true); f.click('[data-route-map="first-time-7"]');
  assert.equal(card.classList.contains('is-map-active'), false);
});

test('tips reopen closed plan/advice even when the previous React props were already open', t => {
  const f = fixture(t); f.click('[data-route-tips="first-time-7"]');
  const plan = f.find<HTMLDetailsElement>('[data-route-plan="first-time-7"]');
  const advice = f.find<HTMLDetailsElement>('[data-route-section="first-time-7:advice"]');
  plan.open = false; advice.open = false; f.click('[data-route-tips="first-time-7"]');
  assert.equal(plan.open, true); assert.equal(advice.open, true);
});

test('filters retain hidden card state and use the existing map/calculator effects exactly once', t => {
  const f = fixture(t); f.click('[data-route-tips="first-time-7"]');
  const button = f.find('[data-route-filter="all"]'); f.click('[data-route-filter="food"]');
  assert.equal(f.root.querySelectorAll('[data-route-card]').length, 1);
  f.click('[data-route-filter="all"]'); assert.equal(f.find('[data-route-filter="all"]'), button);
  assert.equal(f.find('[data-route-card="first-time-7"]').dataset.routeSide, 'back');
  assert.equal(f.find<HTMLDetailsElement>('[data-route-section="first-time-7:advice"]').open, true);
  f.click('[data-route-budget="first-time-7"]');
  assert.deepEqual(f.actions, ['filter:food', 'filter:all', 'budget:first-time-7']);
});

test('currency commands preserve original yen text and reference the live React-owned opener', t => {
  const f = fixture(t), button = f.find<HTMLButtonElement>('.visitor-price');
  f.click('.visitor-price'); assert.equal(f.conversions.length, 1);
  assert.deepEqual(f.conversions[0], { text: '¥10,000–20,000', trigger: button });
  assert.equal(button.dataset.amount, '20000'); assert.equal(button.dataset.low, '10000');
  f.refresh({ ...f.view(), language: 'jp' }); assert.equal(f.find('.visitor-price'), button); assert.equal(button.textContent, '別の通貨で見る');
});

test('invalid refreshes do not clear the current view, and markup stays text rather than executable HTML', t => {
  const f = fixture(t), before = f.root.innerHTML;
  assert.equal(f.binding.refresh({}), false); assert.equal(f.root.innerHTML, before);
  const next = packet(); next.items[0]!.title = '<img src=x onerror=alert(1)>'; next.items[0]!.advice = ['<script>unsafe</script>'];
  f.refresh(next); assert.equal(f.find('h3').textContent, next.items[0]!.title);
  assert.equal(f.root.querySelector('script,img[src="x"]'), null);
});

test('disabled, inert, hidden and detached controls cannot issue effects or revive a retired root', t => {
  const f = fixture(t), source = f.find<HTMLButtonElement>('[data-route-budget="first-time-7"]');
  source.disabled = true; act(() => source.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true }))); source.disabled = false;
  f.root.setAttribute('inert', ''); f.click('[data-route-budget="first-time-7"]'); f.root.removeAttribute('inert');
  source.hidden = true; f.click('[data-route-budget="first-time-7"]'); source.hidden = false;
  f.click('[data-route-filter="food"]'); act(() => source.click());
  assert.deepEqual(f.actions, ['filter:food']);
  act(() => f.binding.retire()); assert.equal(f.binding.active(), false);
  assert.equal(f.binding.refresh(packet()), false); assert.equal(f.binding.show('food-night', true), false);
  assert.equal(mountReadyRoutes(f.root, packet(), f.ports), null); assert.equal(f.root.querySelector('[data-ready-routes-root]'), null);
});

test('bfcache pagehide retains state; full navigation disposes handlers and portals', t => {
  const f = fixture(t); f.click('[data-route-tips="food-night"]');
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: true })));
  assert.equal(f.binding.active(), true); assert.equal(f.find('[data-route-card="food-night"]').dataset.routeSide, 'back');
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: false })));
  assert.equal(f.binding.active(), false); assert.equal(f.root.querySelectorAll('[data-route-card]').length, 0);
});

test('external details command validates route identity, honours reduced motion and supports empty filters', t => {
  const f = fixture(t); assert.equal(f.binding.show('unknown', true), false);
  act(() => { assert.equal(f.binding.show('food-night', true), true); });
  assert.equal(f.find('[data-route-card="food-night"]').dataset.routeSide, 'back');
  f.click('[data-route-filter="nature"]'); assert.ok(f.find('.route-empty-state'));
  assert.equal(f.binding.show('food-night', true), false);
});

test('invalid/incomplete scaffolds are rejected before native nodes are touched', () => {
  const dom = new JSDOM('<section><div id="readyRoutesGrid">Keep</div></section>'), root = dom.window.document.querySelector('section')!;
  const before = root.innerHTML;
  try { assert.equal(mountReadyRoutes(root, packet(), { selectFilter() {}, selectMap() {}, openBudget() {} }), null); assert.equal(root.innerHTML, before); }
  finally { dom.window.close(); }
});
