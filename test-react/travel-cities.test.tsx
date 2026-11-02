import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { cityCopyKeys, citySeasons, cityStars, readTravelCities } from '../frontend/travel/cities';
import type { TravelCitiesView } from '../frontend/travel/cities';
import { mountTravelCities, unmountTravelCities } from '../frontend/travel/cities-binding';

function packet(): TravelCitiesView {
  return { language: 'en', season: 'all', selectedCityId: '', copy: Object.fromEntries(cityCopyKeys.map(key => [key, key])) as TravelCitiesView['copy'],
    seasons: citySeasons.map(id => ({ id, label: id })), cities: [
      { id: 'tokyo', name: 'Tokyo', image: 'assets/images/travel/tokyo-card.webp', description: 'Explore Tokyo', crowd: 'high', rating: 5,
        seasons: ['spring', 'autumn', 'winter'], tags: ['City', 'Food'], places: [{ index: 0, name: 'Shibuya', description: 'Crossing', rating: 4, tags: ['Night'] }] },
      { id: 'nara', name: 'Nara', image: null, description: 'Explore Nara', crowd: 'medium', rating: 4, seasons: ['spring', 'autumn'], tags: ['Deer'], places: [] },
    ] };
}
function fixture(t: TestContext, raw = packet()) {
  const dom = new JSDOM('<section id="buildTripSection"><div class="container">Scaffold</div></section>', { url: 'https://example.test', pretendToBeVisual: true });
  const w = dom.window, d = w.document, root = d.getElementById('buildTripSection')!, errors: unknown[] = [], actions: string[] = [];
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const)
    Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  w.addEventListener('error', event => errors.push(event.error));
  w.localStorage.setItem('japanPlaceStatuses', '{saved'); w.localStorage.setItem('customJapanPlaces', '[saved');
  let view = raw, binding!: NonNullable<ReturnType<typeof mountTravelCities>>;
  const ports = {
    chooseSeason(season: TravelCitiesView['season']) { actions.push(`season:${season}`); update({ ...view, season }); },
    chooseCity(id: string) { actions.push(`city:${id}`); update({ ...view, selectedCityId: id }); },
    clearCity(back: boolean) { actions.push(`clear:${back}`); update({ ...view, selectedCityId: '' }); },
    focusPlace(id: string, index: number) { actions.push(`place:${id}:${index}`); },
  };
  function update(next: TravelCitiesView) { view = next; return binding.refresh(next); }
  act(() => { binding = mountTravelCities(root, view, ports)!; });
  t.after(() => { act(() => unmountTravelCities(root)); assert.deepEqual(errors, []);
    assert.equal(w.localStorage.getItem('japanPlaceStatuses'), '{saved'); assert.equal(w.localStorage.getItem('customJapanPlaces'), '[saved'); w.close(); });
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => { const node = root.querySelector<T>(selector); assert.ok(node, selector); return node; };
  const click = (selector: string) => act(() => find<HTMLButtonElement>(selector).click());
  return { w, d, root, binding, ports, actions, find, click, view: () => view,
    refresh(next: TravelCitiesView) { act(() => { assert.equal(update(next), true); }); },
    select(id: string) { act(() => { const select = find<HTMLSelectElement>('#citySelect'); select.value = id; select.dispatchEvent(new w.Event('change', { bubbles: true })); }); },
  };
}

test('city projection copies nested catalogue data and preserves all ratings', () => {
  const raw = packet(), before = structuredClone(raw), view = readTravelCities(raw)!;
  assert.deepEqual(view, before); view.cities[0]!.places[0]!.tags.push('Changed'); view.seasons[0]!.label = 'Changed';
  assert.deepEqual(raw, before); for (let value = 0; value <= 5; value++) assert.equal(cityStars(value), '★'.repeat(value) + '☆'.repeat(5 - value));
});

test('unsafe, duplicate and malformed city projections are rejected without coercion', () => {
  const cases: unknown[] = [null, [], {}, { ...packet(), language: 'ja' }, { ...packet(), selectedCityId: 'missing' }, { ...packet(), season: '__proto__' }];
  for (const change of [{ id: '<img>' }, { image: 'https://example.test/pixel' }, { rating: '5' }, { rating: 6 }, { rating: NaN },
    { crowd: { toString() { return 'high'; } } }, { description: 'x'.repeat(12001) }, { seasons: ['spring', 'spring'] }, { seasons: ['all'] },
    { places: [null] }, { places: [{ ...packet().cities[0]!.places[0], index: 2 }] }, { tags: {} }]) {
    const raw = packet(); Object.assign(raw.cities[0]!, change); cases.push(raw);
  }
  const duplicate = packet(); duplicate.cities.push(duplicate.cities[0]!); cases.push(duplicate);
  const seasons = packet(); seasons.seasons.reverse(); cases.push(seasons);
  for (const raw of cases) assert.equal(readTravelCities(raw), null);
});

test('the city surface keeps local photos, crowd dots, stars, tags and accessible season controls', t => {
  const f = fixture(t);
  assert.equal(f.root.querySelectorAll('.city-card').length, 2); assert.equal(f.root.querySelectorAll('.season-btn').length, 5);
  const city = f.find('[data-city-id="tokyo"]'); assert.equal(city.querySelectorAll('.crowd-person').length, 3);
  assert.equal(city.querySelector('.rating')!.textContent, '★★★★★'); assert.equal(city.querySelector<HTMLImageElement>('img')!.alt, 'Tokyo');
  assert.equal(f.find('.city-select-box label').getAttribute('for'), 'citySelect');
  assert.equal(f.find('[data-season="all"]').getAttribute('aria-pressed'), 'true');
  assert.equal(f.find('#cityPlacesSection').classList.contains('hidden-content'), true);
});

test('a season filters cards but never the complete dropdown or the chosen city places', t => {
  const f = fixture(t); f.select('nara'); f.click('[data-season="winter"]');
  assert.equal(f.root.querySelectorAll('.city-card').length, 1);
  assert.equal(f.find<HTMLSelectElement>('#citySelect').options.length, 3);
  assert.equal(f.find<HTMLSelectElement>('#citySelect').value, 'nara');
  assert.match(f.find('#cityPlacesTitle').textContent!, /^Nara/); assert.equal(f.find('#cityPlacesSection').classList.contains('hidden-content'), false);
  assert.equal(f.find('#cityPlacesGrid .rating').textContent, '★★★★☆');
});

test('card, inner button and keyboard each select exactly once, while repeated or nested keys do not double dispatch', t => {
  const f = fixture(t), card = f.find('[data-city-id="tokyo"]');
  f.click('[data-city-id="tokyo"] button'); f.click('[data-city-id="tokyo"]');
  act(() => card.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  act(() => card.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: ' ', bubbles: true })));
  act(() => card.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, repeat: true })));
  act(() => card.querySelector('button')!.dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  assert.deepEqual(f.actions, ['city:tokyo', 'city:tokyo', 'city:tokyo', 'city:tokyo']);
  f.click('[data-travel-action="focus-city-place"]'); assert.equal(f.actions.at(-1), 'place:tokyo:0');
});

test('city and native select identities, chosen place and keyboard focus survive all locale refreshes', t => {
  const f = fixture(t); f.select('tokyo');
  const select = f.find<HTMLSelectElement>('#citySelect'), label = f.find('.city-select-box label'), card = f.find('.city-card'); select.focus();
  const place = f.find('[data-travel-action="focus-city-place"]');
  for (const language of ['jp', 'ru', 'en'] as const) {
    const next = structuredClone(f.view()); next.language = language; next.copy.selectLabel = `Label ${language}`; f.refresh(next);
    assert.equal(f.find('#citySelect'), select); assert.equal(f.find('.city-select-box label'), label); assert.equal(f.find('.city-card'), card);
    assert.equal(f.find('[data-travel-action="focus-city-place"]'), place); assert.equal(select.value, 'tokyo'); assert.equal(f.d.activeElement, select);
  }
});

test('back clears only city selection, retains the season and returns focus to the visible picker', t => {
  const f = fixture(t); f.click('[data-season="winter"]'); f.select('tokyo'); f.click('#backToCitiesBtn');
  assert.equal(f.find<HTMLSelectElement>('#citySelect').value, ''); assert.equal(f.d.activeElement, f.find('#citySelect'));
  assert.equal(f.find('[data-season="winter"]').getAttribute('aria-pressed'), 'true'); assert.equal(f.root.querySelectorAll('#cityPlacesGrid > *').length, 0);
  f.select('tokyo'); f.select(''); assert.deepEqual(f.actions.slice(-2), ['city:tokyo', 'clear:false']);
});

test('invalid refresh is atomic; catalogue text cannot create markup or executable attributes', t => {
  const f = fixture(t), before = f.root.innerHTML;
  assert.equal(f.binding.refresh({}), false); assert.equal(f.root.innerHTML, before);
  const next = packet(); next.cities[0]!.name = '<img src=x onerror=alert(1)>'; next.cities[0]!.description = '<script>unsafe</script>'; f.refresh(next);
  assert.equal(f.find('.city-card h3').textContent, next.cities[0]!.name); assert.equal(f.root.querySelector('script,img[src="x"]'), null);
});

test('disabled, inert, hidden and detached city controls cannot invoke map actions', t => {
  const f = fixture(t), button = f.find<HTMLButtonElement>('.city-card button');
  button.disabled = true; act(() => button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true }))); button.disabled = false;
  f.root.setAttribute('inert', ''); f.click('.city-card'); f.root.removeAttribute('inert');
  f.root.classList.add('hidden-content'); f.click('.city-card'); f.root.classList.remove('hidden-content');
  f.click('[data-season="summer"]'); act(() => button.click());
  assert.deepEqual(f.actions, ['season:summer']);
  f.root.remove(); assert.equal(f.binding.active(), false); assert.equal(f.binding.refresh(packet()), false);
});

test('bfcache retains the view; full navigation retires roots and rejects remounts and stale events', t => {
  const f = fixture(t); f.select('tokyo'); const button = f.find<HTMLButtonElement>('[data-travel-action="focus-city-place"]');
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: true }))); assert.equal(f.binding.active(), true);
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: false }))); assert.equal(f.binding.active(), false);
  act(() => button.click()); assert.deepEqual(f.actions, ['city:tokyo']); assert.equal(f.binding.refresh(packet()), false);
  assert.equal(mountTravelCities(f.root, packet(), f.ports), null); assert.equal(f.root.querySelector('.city-card'), null);
});

test('mount is idempotent and missing scaffolds or callbacks never erase existing native content', t => {
  const f = fixture(t), card = f.find('.city-card');
  act(() => { assert.equal(mountTravelCities(f.root, f.view(), f.ports), f.binding); }); assert.equal(f.find('.city-card'), card);
  const root = f.d.createElement('section'); root.textContent = 'Keep'; f.d.body.append(root);
  assert.equal(mountTravelCities(root, packet(), f.ports), null); assert.equal(root.textContent, 'Keep');
});
