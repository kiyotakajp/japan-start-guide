import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { act, useEffect } from 'react';
import type { ReactNode } from 'react';
import { JSDOM } from 'jsdom';
import type { TravelViewOwner } from '../frontend/travel/view-tree';
import { customCopyKeys } from '../frontend/travel/custom-places';
import { routeCopyKeys, routeFilters } from '../frontend/travel/ready-routes';
import { cityCopyKeys, citySeasons } from '../frontend/travel/cities';

// Select the real DOM input event adapter before importing React DOM.
const bootstrap = new JSDOM('<!doctype html><html><body></body></html>');
Object.defineProperty(globalThis, 'window', { value: bootstrap.window, configurable: true });
Object.defineProperty(globalThis, 'document', { value: bootstrap.window.document, configurable: true });
const { createPortal } = await import('react-dom');
const { joinTravelTree } = await import('../frontend/travel/view-tree');
const { mountCustomPlaces } = await import('../frontend/travel/custom-places-binding');
const { mountBudgetCurrency } = await import('../frontend/travel/budget-currency-binding');
const { mountReadyRoutes } = await import('../frontend/travel/ready-routes-binding');
const { mountTravelCities } = await import('../frontend/travel/cities-binding');
bootstrap.window.close();

function fixture(t: TestContext, html = '<section id="one"></section><section id="two"></section>') {
  const dom = new JSDOM(html, { url: 'https://example.test/travel.html', pretendToBeVisual: true }), w = dom.window, d = w.document;
  const changes: { key: string; descriptor: PropertyDescriptor | undefined }[] = [], owners: TravelViewOwner[] = [], errors: unknown[] = [], cleanups: (() => void)[] = [];
  for (const [key, value] of Object.entries({ window: w, document: d, HTMLElement: w.HTMLElement, Node: w.Node, navigator: w.navigator, IS_REACT_ACT_ENVIRONMENT: true })) {
    changes.push({ key, descriptor: Object.getOwnPropertyDescriptor(globalThis, key) });
    Object.defineProperty(globalThis, key, { configurable: true, value });
  }
  w.addEventListener('error', event => errors.push(event.error));
  t.after(() => {
    act(() => { cleanups.forEach(cleanup => cleanup()); owners.forEach(owner => owner.retire()); });
    assert.deepEqual(errors, []); w.close();
    for (const { key, descriptor } of changes.reverse()) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key);
    }
  });
  const scope = (id: string) => { const element = d.getElementById(id); assert.ok(element); return element; };
  const join = (host: HTMLElement, dispose = () => {}) => {
    const owner = joinTravelTree(host, dispose); assert.ok(owner); owners.push(owner); return owner;
  };
  const draw = (owner: TravelViewOwner, host: HTMLElement, view: ReactNode) => act(() => { assert.equal(owner.render(createPortal(view, host)), true); });
  return { w, d, scope, join, draw, cleanup: (cleanup: () => void) => cleanups.push(cleanup) };
}

test('separate travel clients share exactly one hidden React root and retain independent portals', t => {
  const f = fixture(t), a = f.scope('one'), b = f.scope('two'), first = f.join(a), second = f.join(b);
  f.draw(first, a, <button>One</button>); f.draw(second, b, <button>Two</button>);
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length, 1);
  assert.equal(f.d.querySelector<HTMLElement>('[data-travel-react-root]')!.hidden, true);
  assert.equal(joinTravelTree(f.d.querySelector<HTMLElement>('[data-travel-react-root]')!, () => {}), null);
  assert.equal(a.textContent, 'One'); assert.equal(b.textContent, 'Two');
  assert.ok(!a.contains(f.d.querySelector('[data-travel-react-root]')));
});

test('a sibling render reuses its cached subtree without rerendering, resetting draft, focus or disclosure', t => {
  const f = fixture(t), a = f.scope('one'), b = f.scope('two'), first = f.join(a), second = f.join(b);
  let renders = 0, mounts = 0;
  function Draft() { renders++; useEffect(() => { mounts++; }, []); return <><input defaultValue=""/><details><summary>Details</summary>Kept</details></>; }
  f.draw(first, a, <Draft/>);
  const input = a.querySelector('input')!, details = a.querySelector('details')!;
  input.value = 'raw draft 未完'; input.focus(); input.setSelectionRange(2, 7); details.open = true;
  for (const language of ['ru', 'jp', 'en']) f.draw(second, b, <p>{language}</p>);
  assert.equal(renders, 1); assert.equal(mounts, 1); assert.equal(a.querySelector('input'), input);
  assert.equal(input.value, 'raw draft 未完'); assert.equal(f.d.activeElement, input); assert.equal(input.selectionStart, 2); assert.equal(input.selectionEnd, 7);
  assert.equal(details.open, true);
});

test('retiring a client unmounts only its portals, blocks stale renders and leaves siblings live', t => {
  const f = fixture(t), a = f.scope('one'), b = f.scope('two'); let disposed = 0;
  const first = f.join(a, () => { disposed++; }), second = f.join(b);
  f.draw(first, a, <button>One</button>); f.draw(second, b, <button>Two</button>);
  const button = b.querySelector('button'); act(() => { first.retire(); first.retire(); });
  assert.equal(disposed, 1); assert.equal(first.active(), false); assert.equal(first.render(<p>Stale</p>), false);
  assert.equal(a.textContent, ''); assert.equal(b.querySelector('button'), button); assert.equal(second.active(), true);
  assert.equal(joinTravelTree(a, () => {}), null); assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length, 1);
  f.draw(second, b, <button>Updated</button>); assert.equal(b.textContent, 'Updated');
});

test('last-client retirement removes the root and a new scope can start a fresh tree', t => {
  const f = fixture(t), a = f.scope('one'), b = f.scope('two'), first = f.join(a);
  f.draw(first, a, <p>First</p>); const old = f.d.querySelector('[data-travel-react-root]');
  act(() => first.retire()); assert.equal(f.d.querySelector('[data-travel-react-root]'), null);
  const next = f.join(b); f.draw(next, b, <p>New</p>);
  assert.notEqual(f.d.querySelector('[data-travel-react-root]'), old); assert.equal(b.textContent, 'New');
});

test('full navigation retires every owner once and rejects late mounts or callbacks in that document', t => {
  const f = fixture(t), a = f.scope('one'), b = f.scope('two'); let count = 0;
  const first = f.join(a, () => { count++; }), second = f.join(b, () => { count++; });
  f.draw(first, a, <p>A</p>); f.draw(second, b, <p>B</p>);
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: false })));
  assert.equal(count, 2); assert.equal(first.active(), false); assert.equal(second.active(), false);
  assert.equal(f.d.querySelector('[data-travel-react-root]'), null); assert.equal(a.textContent + b.textContent, '');
  const fresh = f.d.createElement('section'); f.d.body.append(fresh); assert.equal(joinTravelTree(fresh, () => {}), null);
  assert.equal(first.render('late'), false);
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: false }))); assert.equal(count, 2);
});

test('bfcache pagehide/pageshow keeps the same root, owners, inputs and drafts', t => {
  const f = fixture(t), a = f.scope('one'), owner = f.join(a); f.draw(owner, a, <input defaultValue=""/>);
  const input = a.querySelector('input')!, root = f.d.querySelector('[data-travel-react-root]'); input.value = 'Keep'; input.focus();
  act(() => { f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: true })); f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow', { persisted: true })); });
  assert.equal(owner.active(), true); assert.equal(f.d.querySelector('[data-travel-react-root]'), root);
  assert.equal(a.querySelector('input'), input); assert.equal(input.value, 'Keep'); assert.equal(f.d.activeElement, input);
});

test('detached scopes cannot update their portals or interfere with a live sibling', t => {
  const f = fixture(t), a = f.scope('one'), b = f.scope('two'), first = f.join(a), second = f.join(b);
  f.draw(first, a, <p>A</p>); f.draw(second, b, <p>B</p>); a.remove();
  assert.equal(first.active(), false); assert.equal(first.render('not rendered'), false); assert.equal(joinTravelTree(a, () => {}), null);
  f.draw(second, b, <p>Live</p>); assert.equal(b.textContent, 'Live');
  act(() => first.retire()); f.d.body.append(a); assert.equal(joinTravelTree(a, () => {}), null);
});

test('a detached shared host cannot spawn a competing root or accept stale updates', t => {
  const f = fixture(t), a = f.scope('one'), owner = f.join(a); f.draw(owner, a, <p>Kept</p>);
  f.d.querySelector('[data-travel-react-root]')!.remove();
  assert.equal(owner.active(), false); assert.equal(owner.render('late'), false); assert.equal(joinTravelTree(f.scope('two'), () => {}), null);
  act(() => owner.retire()); assert.equal(a.textContent, '');
});

test('invalid body/document/disconnected scopes leave scaffold and renderer untouched', t => {
  const f = fixture(t), before = f.d.body.innerHTML;
  for (const scope of [f.d.body, f.d.documentElement, f.d.createElement('section')]) assert.equal(joinTravelTree(scope, () => {}), null);
  assert.equal(f.d.body.innerHTML, before); assert.equal(f.d.querySelector('[data-travel-react-root]'), null);
});

test('unrendered owners reserve their slot and text never becomes executable markup', t => {
  const f = fixture(t), a = f.scope('one'), b = f.scope('two'), first = f.join(a), second = f.join(b);
  act(() => first.retire()); assert.equal(second.active(), true); assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length, 1);
  f.draw(second, b, '<img src=x onerror=alert(1)><script>unsafe</script>');
  assert.equal(b.querySelector('img,script'), null); assert.match(b.textContent!, /<img/);
});

test('cleanup failure cannot strand an owner, its portals or the last React root', t => {
  const f = fixture(t), a = f.scope('one'), b = f.scope('two'), first = f.join(a, () => { throw Error('cleanup'); }), second = f.join(b);
  f.draw(first, a, <p>A</p>); f.draw(second, b, <p>B</p>);
  act(() => assert.throws(() => first.retire(), /cleanup/));
  assert.equal(first.active(), false); assert.equal(a.textContent, ''); assert.equal(b.textContent, 'B');
  act(() => second.retire()); assert.equal(f.d.querySelector('[data-travel-react-root]'), null);
});

test('all four real travel clients share the root while currency updates retain the custom-place editor draft', async t => {
  const f = fixture(t, await readFile('travel.html', 'utf8')), root = f.scope('customPlacesList'), map = f.scope('japanMap');
  let custom!: NonNullable<ReturnType<typeof mountCustomPlaces>>, currency!: NonNullable<ReturnType<typeof mountBudgetCurrency>>,
    ready!: NonNullable<ReturnType<typeof mountReadyRoutes>>, cities!: NonNullable<ReturnType<typeof mountTravelCities>>;
  act(() => {
    custom = mountCustomPlaces(root, { language: 'en', copy: Object.fromEntries(customCopyKeys.map(key => [key, key])), items: [] }, { create() { assert.fail('No place save'); }, focus() {}, status() {}, delete() {} })!;
    ready = mountReadyRoutes(f.scope('readyRoutes'), { language: 'en', filter: 'all', activeRouteId: null, copy: Object.fromEntries(routeCopyKeys.map(key => [key, key])), filters: routeFilters.map(id => ({ id, label: id })), items: [] }, { selectFilter() {}, selectMap() {}, openBudget() {} })!;
    cities = mountTravelCities(f.scope('buildTripSection'), { language: 'en', season: 'all', selectedCityId: '', copy: Object.fromEntries(cityCopyKeys.map(key => [key, key])), seasons: citySeasons.map(id => ({ id, label: id })), cities: [] }, { chooseSeason() {}, chooseCity() {}, clearCity() {}, focusPlace() {} })!;
    currency = mountBudgetCurrency(f.scope('tripBudgetCalculator'), { getRateState() {}, parseYen() {}, requestRates() {} }, () => 'en')!;
  });
  assert.ok(custom && ready && cities && currency); f.cleanup(() => { custom.retire(); ready.retire(); cities.retire(); currency.retire(); });
  const editor = f.d.createElement('div'); map.append(editor);
  act(() => assert.equal(custom.openEditor(editor, { lat: 35, lng: 139 }), true));
  const input = editor.querySelector('input')!, currencyChoice = f.scope('tripCurrencySelect'); input.value = 'Keep 未完'; input.focus();
  const before = f.w.localStorage.getItem('customJapanPlaces');
  act(() => { currency.refresh(); f.w.dispatchEvent(new f.w.Event('jsg:trip-budget-updated')); f.w.dispatchEvent(new f.w.Event('languageChanged')); });
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length, 1); assert.equal(editor.querySelector('input'), input); assert.equal(input.value, 'Keep 未完'); assert.equal(f.d.activeElement, input);
  assert.equal(f.scope('tripCurrencySelect'), currencyChoice); assert.equal(f.w.localStorage.getItem('customJapanPlaces'), before);
  act(() => currency.retire()); assert.equal(custom.active(), true); assert.equal(editor.querySelector('input'), input); assert.equal(input.value, 'Keep 未完');
});

test('separate documents never share a renderer, retirement, portal or navigation tombstone', t => {
  const f = fixture(t), a = f.scope('one'), first = f.join(a), other = new JSDOM('<section id="other"></section>', { url: 'https://example.test/travel.html' });
  const b = other.window.document.getElementById('other')!, second = joinTravelTree(b, () => {}); assert.ok(second);
  f.cleanup(() => { second.retire(); other.window.close(); });
  f.draw(first, a, <p>First document</p>); f.draw(second, b, <p>Second document</p>);
  assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length, 1); assert.equal(other.window.document.querySelectorAll('[data-travel-react-root]').length, 1);
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: false })));
  assert.equal(first.active(), false); assert.equal(second.active(), true); assert.equal(b.textContent, 'Second document');
  f.draw(second, b, <p>Still live</p>); assert.equal(b.textContent, 'Still live');
});
