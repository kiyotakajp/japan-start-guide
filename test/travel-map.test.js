import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { JSDOM } from "jsdom";
import { runBrowserScript as runInContext } from "./helpers/browser-fixtures.js";
const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const html = await read("travel.html");
const sources = await Promise.all(["server/owner-map/assets/leaflet.js", "assets/js/script.js", "assets/js/guide-catalog.js", "assets/js/trip-rates.js", "assets/js/trip-budget.js", "assets/js/travel-map.js", "dist/client/assets/travel-view.js", "assets/js/travel.js"].map(read));
const geography = JSON.parse(await read("server/owner-map/assets/geography.json"));
const tick = async () => { for (let i = 0; i < 3; i++) await new Promise(setImmediate); };
async function fixture(t, { fail = false, query = "", setup = () => {} } = {}) {
    const dom = new JSDOM(html, { url: `https://example.test/travel.html${query}`, runScripts: "outside-only", pretendToBeVisual: true });
    const w = dom.window, d = w.document, requests = [], errors = [];
    t.after(() => { w.JSGTravelView?.unmountCustomPlaces(d.getElementById("customPlacesList")); w.JSGTravelView?.unmountTravelCities(d.getElementById("buildTripSection")); w.JSGTravelView?.unmountReadyRoutes(d.getElementById("readyRoutes")); runInContext("japanMap?.remove()", dom.getInternalVMContext()); w.close(); });
    w.matchMedia = () => ({ matches: true, addEventListener() {} });
    w.HTMLElement.prototype.scrollIntoView = function () {};
    w.addEventListener("error", event => errors.push(event.error));
    w.fetch = async url => { requests.push(url); return { ok: !fail, json: async () => geography }; };
    w.localStorage.setItem("japanPlaceStatuses", JSON.stringify({ tokyo: "favorite" }));
    w.localStorage.setItem("customJapanPlaces", JSON.stringify([{ id: "kept-place", name: "My saved place", lat: 35.7, lng: 139.8, status: "want", note: "Keep me" }]));
    setup(w);
    const saved = [w.localStorage.getItem("japanPlaceStatuses"), w.localStorage.getItem("customJapanPlaces")];
    for (let i = 0; i < sources.length; i++) { runInContext(sources[i], dom.getInternalVMContext()); if (i === 0) w.L.Browser.svg = true; }
    await tick();
    assert.deepEqual(errors, []);
    return { w, d, requests, errors, saved, recover: () => { fail = false; } };
}

test("malformed local map records do not break the page or delete existing storage", async t => {
    for (const value of ['{broken', '{}', '[null,{"id":"bad","lat":"not-a-number","lng":139}]']) {
        const { w, d, saved, errors } = await fixture(t, { setup(window) { window.localStorage.setItem('customJapanPlaces', value); window.localStorage.setItem('japanPlaceStatuses', '{broken'); } });
        assert.deepEqual(errors, []); assert.ok(d.querySelector('#japanMap .leaflet-overlay-pane svg path'));
        assert.equal(w.localStorage.getItem('customJapanPlaces'), saved[1]);
        assert.equal(w.localStorage.getItem('japanPlaceStatuses'), saved[0]);
    }
});

test("travel map uses local geometry and Leaflet, never tile images, preserving saved places", async t => {
    const { w, d, requests, saved } = await fixture(t);
    assert.deepEqual(requests, ["/map-assets/geography.json"]);
    assert.ok(d.querySelector('#japanMap .leaflet-overlay-pane svg path'));
    assert.equal(d.querySelectorAll('.leaflet-tile').length, 0);
    assert.equal(d.querySelectorAll('[data-tm-route]').length, 14);
    assert.equal(d.querySelectorAll('[data-tm-city]').length, 10);
    assert.equal(d.querySelectorAll('.tm-photo img').length, 10);
    assert.equal(d.querySelectorAll('#japanMap img').length, 0);
    assert.equal(d.querySelector('#japanMap .leaflet-control-attribution'), null);
    assert.equal(d.querySelector('.tm-map-sources').open, false);
    assert.ok(d.querySelector('.tm-map-sources a[href="https://www.naturalearthdata.com/about/terms-of-use/"]'));
    assert.ok(d.querySelector('.tm-map-sources a[href="/map-assets/LEAFLET-LICENSE.txt"]'));
    assert.ok(d.getElementById('travelMapStatus').hidden);
    assert.deepEqual([w.localStorage.getItem("japanPlaceStatuses"), w.localStorage.getItem("customJapanPlaces")], saved);
    for (const img of d.querySelectorAll('.tm-photo img')) assert.ok((await readFile(new URL(`../${img.getAttribute('src')}`, import.meta.url))).length);
    assert.doesNotMatch(html, /unpkg\.com\/leaflet/);
    assert.doesNotMatch(sources.at(-1), /tileLayer|tile\.openstreetmap/);
});

test("route selection synchronizes numbered stops, budget and city focus without resetting itinerary", async t => {
    const { w, d, errors, saved } = await fixture(t);
    d.querySelector('[data-travel-target="readyRoutes"]').click(); // Open the visible map before its guarded portal controls.
    d.querySelector('[data-tm-route="golden-10"]').click();
    assert.equal(w.eval('activeRouteId'), 'golden-10');
    assert.equal(d.getElementById('tripRouteSelect').value, 'golden-10');
    assert.deepEqual([...d.querySelectorAll('[data-tm-city]')].map(b => b.dataset.tmCity), ['tokyo', 'hakone', 'kyoto', 'nara', 'osaka']);
    assert.equal(d.querySelectorAll('.route-map-number-marker').length, 5);
    d.querySelector('[data-tm-places="kyoto"]').click();
    assert.equal(d.querySelector('[data-tm-stop="kyoto"] details').open, true);
    assert.ok(d.querySelectorAll('[data-tm-stop="kyoto"] details li').length > 0);
    assert.equal(w.eval('activeRouteId'), 'golden-10');
    d.querySelector('[data-tm-city="kyoto"]').click();
    assert.equal(w.eval('activeRouteId'), 'golden-10');
    assert.equal(w.eval('japanMap.getCenter().lat'), 35.0116);
    assert.equal(d.querySelector('[data-tm-stop="kyoto"]').classList.contains('is-focused'), true);
    d.getElementById('tripRouteSelect').value = 'first-time-7';
    d.querySelector('[data-tm-action="budget"]').click();
    assert.equal(d.getElementById('tripBudgetDetails').open, true);
    assert.equal(d.getElementById('tripRouteSelect').value, 'golden-10');
    d.querySelector('[data-tm-filter="nature"]').click();
    assert.equal(w.eval('currentRouteFilter'), 'nature');
    assert.equal(d.querySelector('[data-route-filter="nature"]').getAttribute('aria-pressed'), 'true');
    assert.equal(w.eval('activeRouteId'), 'golden-10');
    assert.ok(d.querySelectorAll('[data-tm-route]').length < 14);
    d.querySelector('[data-tm-action="details"]').click();
    assert.equal(d.querySelector('[data-route-card="golden-10"] .route-side-back').hidden, false);
    d.querySelector('[data-tm-action="all"]').click();
    assert.equal(w.eval('activeRouteId'), '');
    assert.equal(w.eval('currentRouteFilter'), 'all');
    assert.equal(d.querySelectorAll('.route-map-number-marker').length, 0);
    assert.deepEqual([w.localStorage.getItem("japanPlaceStatuses"), w.localStorage.getItem("customJapanPlaces")], saved);
    assert.deepEqual(errors, []);
});

test("travel map supports route deep links, all languages and changing themes", async t => {
    const { w, d, errors } = await fixture(t, { query: '?route=first-time-7' });
    assert.equal(d.querySelector('[data-tm-route="first-time-7"]').getAttribute('aria-pressed'), 'true');
    assert.equal(d.getElementById('travelMapSection').classList.contains('hidden-content'), false);
    const path = d.querySelector('#japanMap .leaflet-overlay-pane path[fill="#fdfdff"]');
    assert.ok(path);
    d.documentElement.dataset.theme = 'dark';
    await tick();
    assert.equal(path.getAttribute('fill'), '#384761');
    for (const language of ['en', 'jp', 'ru']) {
        w.appI18n.changeLanguage(language);
        assert.equal(d.querySelectorAll('[data-tm-city]').length, 3);
        if (language !== 'ru') assert.doesNotMatch(d.querySelector('.travel-map-workspace').textContent, /[А-Яа-яЁё]/);
        assert.doesNotMatch(d.querySelector('.travel-map-workspace').textContent, /undefined|NaN/);
    }
    assert.deepEqual(errors, []);
});

test("geography failure has a manual retry; routes still work, no external fallback", async t => {
    const { d, requests, recover } = await fixture(t, { fail: true });
    d.querySelector('[data-travel-target="readyRoutes"]').click(); // Open the visible map before its guarded portal controls.
    assert.equal(d.getElementById('travelMapStatus').hidden, false);
    assert.equal(requests.length, 1);
    d.querySelector('[data-tm-route="hokkaido-sapporo-snow"]').click();
    assert.equal(d.querySelectorAll('[data-tm-city]').length, 1);
    recover();
    d.querySelector('#travelMapStatus button').click();
    await tick();
    assert.equal(d.getElementById('travelMapStatus').hidden, true);
    assert.deepEqual(requests, ['/map-assets/geography.json', '/map-assets/geography.json']);
});

test('React city controls preserve all ten cities, place lists, seasonal selection and saved map records in three languages', async t => {
    const { w, d, saved, errors } = await fixture(t);
    d.querySelector('[data-travel-target="buildTripSection"]').click();
    const catalogue = JSON.parse(w.eval('JSON.stringify(cities.map(city => ({id:city.id, name:city.name, seasons:city.seasons, places:(cityPlaces[city.id] || []).length})))'));
    assert.equal(catalogue.length, 10);
    const picker = d.getElementById('citySelect');
    for (const language of ['ru', 'en', 'jp']) {
        w.appI18n.changeLanguage(language);
        for (const season of ['all', 'spring', 'summer', 'autumn', 'winter']) {
            d.querySelector(`[data-season="${season}"]`).click();
            assert.equal(d.querySelectorAll('.city-card').length, catalogue.filter(city => season === 'all' || city.seasons.includes(season)).length);
            assert.equal(picker.options.length, 11);
            assert.equal(d.querySelector(`[data-season="${season}"]`).getAttribute('aria-pressed'), 'true');
        }
        d.querySelector('[data-season="all"]').click();
        for (const city of catalogue) {
            d.querySelector(`.city-card[data-city-id="${city.id}"] button`).click();
            assert.equal(picker.value, city.id); assert.equal(w.eval('selectedCityId'), city.id);
            assert.equal(d.getElementById('cityPlacesSection').classList.contains('hidden-content'), false);
            assert.equal(d.querySelectorAll('#cityPlacesGrid .city-place-card').length, city.places || 1);
            assert.ok(d.getElementById('cityPlacesTitle').textContent.startsWith(city.name));
        }
        assert.equal(d.getElementById('citySelect'), picker);
        d.getElementById('backToCitiesBtn').click(); assert.equal(picker.value, ''); assert.equal(d.activeElement, picker);
        assert.equal(d.querySelectorAll('#cityPlacesGrid > *').length, 0);
    }
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], saved);
    assert.deepEqual(errors, []);
});

test('a delayed city-place focus cannot return the map to an old city after selection, clear or React retirement', async t => {
    const { w, d, saved, errors } = await fixture(t);
    const pause = () => new Promise(resolve => setTimeout(resolve, 560));
    w.selectCity('tokyo'); d.querySelector('#cityPlacesGrid [data-place-index="0"]').click();
    w.selectCity('kyoto'); await pause();
    assert.equal(w.eval('selectedCityId'), 'kyoto'); assert.equal(w.eval('japanMap.getZoom()'), 11);
    d.querySelector('#cityPlacesGrid [data-place-index="0"]').click(); d.getElementById('backToCitiesBtn').click(); await pause();
    assert.equal(w.eval('selectedCityId'), ''); assert.equal(w.eval('japanMap.getZoom()'), 11);
    w.selectCity('tokyo'); d.querySelector('#cityPlacesGrid [data-place-index="0"]').click(); await pause();
    assert.equal(w.eval('japanMap.getZoom()'), 15);
    w.selectCity('kyoto'); d.querySelector('#cityPlacesGrid [data-place-index="0"]').click();
    w.JSGTravelView.unmountTravelCities(d.getElementById('buildTripSection')); await pause();
    assert.equal(w.eval('japanMap.getZoom()'), 11);
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], saved);
    assert.deepEqual(errors, []);
});

test('React custom-place editor retains its draft across languages and saves exactly once through the existing account adapter', async t => {
    const writes = [], { w, d, saved, errors } = await fixture(t, { setup(window) { window.JapanStartAccount = { saveItem: item => writes.push(JSON.parse(JSON.stringify(item))) }; } });
    d.querySelector('[data-travel-target="buildTripSection"]').click();
    d.getElementById('addMarkerBtn').click(); w.eval('japanMap.fire("click", {latlng:{lat:35.5,lng:139.5}})');
    const name = d.getElementById('customPlaceNameInput'), note = d.getElementById('customPlaceNoteInput'), status = d.getElementById('customPlaceStatusInput');
    name.value = '  <img src=x>  '; note.value = '  A note\nSecond line  '; status.value = 'favorite'; name.focus();
    for (const language of ['jp', 'ru', 'en']) {
        w.appI18n.changeLanguage(language); assert.equal(d.getElementById('customPlaceNameInput'), name);
        assert.equal(name.value, '  <img src=x>  '); assert.equal(status.value, 'favorite'); assert.equal(d.activeElement, name);
        assert.equal(w.localStorage.getItem('customJapanPlaces'), saved[1]); assert.equal(writes.length, 0);
    }
    const button = d.querySelector('[data-travel-action="save-custom-place"]'); button.click(); button.click();
    const places = JSON.parse(w.localStorage.getItem('customJapanPlaces'));
    assert.equal(places.length, 2); assert.deepEqual(places[0], JSON.parse(saved[1])[0]);
    assert.equal(places[1].name, '<img src=x>'); assert.equal(places[1].note, 'A note\nSecond line');
    assert.equal(places[1].status, 'favorite'); assert.equal(places[1].lat, 35.5); assert.equal(places[1].lng, 139.5);
    assert.equal(writes.length, 1); assert.equal(writes[0].itemKey, places[1].id);
    assert.equal(writes[0].title, '<img src=x>'); assert.deepEqual(writes[0].metadata, { note: 'A note\nSecond line', status: 'favorite', lat: 35.5, lng: 139.5 });
    assert.equal(d.querySelector('#customPlacesList img'), null); assert.equal(d.getElementById('customPlaceNameInput'), null);
    assert.equal(d.getElementById('addMarkerBtn').disabled, false); assert.equal(w.eval('isAddingCustomMarker'), false);
    assert.deepEqual(errors, []);
});

test('React custom popups update in place, localize defaults, and delete only the explicit chosen saved record', async t => {
    const writes = [], removes = [], { w, d, saved, errors } = await fixture(t, { setup(window) {
        window.JapanStartAccount = { saveItem: item => writes.push(JSON.parse(JSON.stringify(item))), removeItem: (...args) => removes.push(args) };
    } });
    d.querySelector('[data-travel-target="buildTripSection"]').click();
    w.eval('customMarkers["kept-place"].openPopup()');
    const popup = w.eval('customMarkers["kept-place"].getPopup().getContent()');
    const button = popup.querySelector('[data-status="visited"]'); button.click();
    assert.equal(writes.length, 1); assert.equal(JSON.parse(w.localStorage.getItem('customJapanPlaces'))[0].status, 'visited');
    assert.equal(w.eval('customMarkers["kept-place"].getPopup().getContent()'), popup); assert.equal(popup.querySelector('[data-status="visited"]'), button);
    w.appI18n.changeLanguage('jp'); assert.doesNotMatch(popup.textContent, /[А-Яа-яЁё]/);
    assert.equal(w.eval('customMarkers["kept-place"].getPopup().getContent()'), popup); assert.equal(writes.length, 1);
    d.getElementById('addMarkerBtn').click(); w.eval('japanMap.fire("click", {latlng:{lat:35,lng:139}})');
    d.querySelector('[data-travel-action="save-custom-place"]').click();
    const places = JSON.parse(w.localStorage.getItem('customJapanPlaces')); assert.equal(places[1].name, '__custom_default__');
    w.appI18n.changeLanguage('ru'); assert.match(d.getElementById('customPlacesList').textContent, /Мо[её] место/);
    const deleteButton = [...d.querySelectorAll('#customPlacesList [data-travel-action="delete-custom-place"]')].find(b => b.dataset.placeId === places[1].id);
    deleteButton.click(); deleteButton.click(); assert.deepEqual(removes, [['place', places[1].id]]);
    assert.deepEqual(JSON.parse(w.localStorage.getItem('customJapanPlaces')), [{ ...JSON.parse(saved[1])[0], status: 'visited' }]);
    assert.equal(writes.length, 2); assert.equal(w.localStorage.getItem('japanPlaceStatuses'), saved[0]); assert.deepEqual(errors, []);
});

test('two custom places created in the same millisecond get distinct compatible IDs; cancel and invalid coordinates never save', async t => {
    const { w, d, saved, errors } = await fixture(t); d.querySelector('[data-travel-target="buildTripSection"]').click();
    w.Date.now = () => 123456;
    for (let i = 0; i < 2; i++) { d.getElementById('addMarkerBtn').click(); w.eval(`japanMap.fire("click", {latlng:{lat:35,lng:${139+i}}})`);
        d.getElementById('customPlaceNameInput').value = `Place ${i}`; d.querySelector('[data-travel-action="save-custom-place"]').click(); }
    const places = JSON.parse(w.localStorage.getItem('customJapanPlaces')); assert.equal(places.length, 3);
    assert.deepEqual(places.slice(1).map(p => p.id), ['custom_123456', 'custom_123456_']);
    const before = w.localStorage.getItem('customJapanPlaces');
    d.getElementById('addMarkerBtn').click(); w.eval('japanMap.fire("click", {latlng:{lat:NaN,lng:139}})');
    assert.equal(d.getElementById('customPlaceNameInput'), null); assert.equal(w.saveCustomPlace(NaN, 139), false);
    w.eval('japanMap.fire("click", {latlng:{lat:35,lng:139}})'); d.getElementById('customPlaceNameInput').value = 'Cancelled';
    const oldButton = d.querySelector('[data-travel-action="save-custom-place"]'); d.getElementById('cancelAddMarkerBtn').click(); oldButton.click();
    assert.equal(d.getElementById('customPlaceNameInput'), null); assert.equal(w.localStorage.getItem('customJapanPlaces'), before);
    assert.deepEqual(places[0], JSON.parse(saved[1])[0]); assert.deepEqual(errors, []);
});

test('delayed custom-place focus and retired compatibility callbacks cannot act after delete, city change or unmount', async t => {
    const { w, d, saved, errors } = await fixture(t), pause = () => new Promise(resolve => setTimeout(resolve, 560));
    d.querySelector('[data-travel-target="buildTripSection"]').click();
    d.querySelector('[data-travel-action="focus-custom-place"]').click(); w.selectCity('kyoto'); await pause();
    assert.equal(w.eval('japanMap.getZoom()'), 11); assert.ok(Math.abs(w.eval('japanMap.getCenter().lat') - 35.0116) < 0.01);
    d.querySelector('[data-travel-action="focus-custom-place"]').click();
    w.JSGTravelView.unmountCustomPlaces(d.getElementById('customPlacesList')); await pause();
    w.deleteCustomPlace('kept-place'); w.setCustomPlaceStatus('kept-place', 'visited'); w.focusCustomPlace('kept-place');
    assert.equal(w.eval('japanMap.getZoom()'), 11); assert.equal(w.saveCustomPlace(35, 139), false);
    assert.equal(w.localStorage.getItem('customJapanPlaces'), saved[1]); assert.deepEqual(errors, []);
});

test('React map retry keeps its hosts and translations while one in-flight request rejects repeated clicks', async t => {
    const { w, d, requests, saved, errors } = await fixture(t, { fail: true });
    d.querySelector('[data-travel-target="buildTripSection"]').click();
    const status = d.getElementById('travelMapStatus'), fit = d.getElementById('travelMapFit'), licence = d.getElementById('travelMapLicence');
    const button = status.querySelector('button'); assert.ok(button); const retries = [];
    let release; const pending = new Promise(resolve => { release = resolve; });
    w.fetch = async url => { retries.push(url); return pending; };
    button.click(); button.click(); assert.equal(retries.length, 1); assert.equal(requests.length, 1);
    assert.equal(status.querySelector('button'), null); assert.equal(status.hidden, false);
    w.appI18n.changeLanguage('jp'); assert.match(status.textContent, /地図を読み込み中/);
    assert.equal(d.getElementById('travelMapStatus'), status); assert.equal(d.getElementById('travelMapFit'), fit);
    assert.equal(licence.textContent, 'Leaflet のライセンス'); assert.equal(licence.getAttribute('href'), '/map-assets/LEAFLET-LICENSE.txt');
    release({ ok: true, json: async () => geography }); await tick(); assert.equal(status.hidden, true); assert.equal(status.children.length, 0);
    assert.ok(d.querySelector('#japanMap .leaflet-overlay-pane svg path'));
    button.click(); assert.equal(retries.length, 1);
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], saved); assert.deepEqual(errors, []);
});

test('map feedback keeps bfcache requests but aborts full navigation and ignores late geography responses', async t => {
    let release, signal; const pending = new Promise(resolve => { release = resolve; });
    const { w, d, saved, errors } = await fixture(t, { setup(window) {
        window.fetch = async (_url, options) => { signal = options.signal; return pending; };
    } });
    const status = d.getElementById('travelMapStatus');
    assert.equal(signal.aborted, false); assert.match(d.getElementById('travelMapStatus').textContent, /Загружаем карту/);
    w.dispatchEvent(new w.PageTransitionEvent('pagehide', { persisted: true })); assert.equal(signal.aborted, false);
    w.dispatchEvent(new w.PageTransitionEvent('pagehide', { persisted: false })); assert.equal(signal.aborted, true);
    release({ ok: true, json: async () => geography }); await tick(); w.eval('travelMapExplorer.render()');
    assert.equal(d.querySelector('#japanMap .leaflet-overlay-pane svg path'), null);
    assert.equal(status.hidden, true); assert.equal(status.children.length, 0);
    assert.equal(status.isConnected, false); assert.equal(d.getElementById('travelMapStatus'), null); assert.equal(w.eval('japanMap'), null);
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], saved); assert.deepEqual(errors, []);
});

test('the original All Japan button has one guarded fit action and map retirement cannot move a live custom-place cohort', async t => {
    const { w, d, saved, errors } = await fixture(t); d.querySelector('[data-travel-target="buildTripSection"]').click();
    d.querySelector('[data-tm-city="kyoto"]').click(); assert.equal(w.eval('japanMap.getZoom()'), 8);
    w.eval('window.feedbackFits = 0; const originalFit = japanMap.fitBounds.bind(japanMap); japanMap.fitBounds = function(...args) { window.feedbackFits++; window.feedbackBounds = JSON.parse(JSON.stringify(args[0])); window.feedbackOptions = JSON.parse(JSON.stringify(args[1])); return originalFit(...args); };');
    const fit = d.getElementById('travelMapFit'), section = fit.closest('.map-section');
    fit.disabled = true; fit.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); fit.disabled = false;
    section.setAttribute('inert', ''); fit.click(); section.removeAttribute('inert');
    section.classList.add('hidden-content'); fit.click(); section.classList.remove('hidden-content');
    assert.equal(w.feedbackFits, 0); fit.click(); assert.equal(w.feedbackFits, 1);
    // jsdom has no viewport pixels; verify Leaflet receives the exact Japan bounds/options instead.
    assert.deepEqual(JSON.parse(JSON.stringify(w.feedbackBounds)), [[25.8, 127], [45.5, 146]]);
    assert.deepEqual(JSON.parse(JSON.stringify(w.feedbackOptions)), { padding: [24, 34], animate: false });
    w.eval('travelMapExplorer.destroy()'); fit.click(); assert.equal(w.feedbackFits, 1);
    assert.equal(w.eval('customPlacesView.active()'), true); assert.equal(d.querySelectorAll('#customPlacesList .custom-place-item').length, 1);
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], saved); assert.deepEqual(errors, []);
});

test('React map panels retain every catalogue route, ordered stop and place across filters and languages without saving places', async t => {
    const { w, d, saved, errors } = await fixture(t); d.querySelector('[data-travel-target="readyRoutes"]').click();
    const routes = JSON.parse(w.eval('JSON.stringify(readyRoutes.map(route => ({id:route.id, cityIds:route.cityIds})))'));
    for (const language of ['en', 'jp', 'ru']) {
        w.appI18n.changeLanguage(language);
        d.querySelector('[data-tm-filter="all"]').click();
        for (const route of routes) {
            d.querySelector(`[data-tm-route="${route.id}"]`).click();
            assert.equal(w.eval('activeRouteId'), route.id);
            assert.deepEqual([...d.querySelectorAll('[data-tm-city]')].map(node => node.dataset.tmCity), route.cityIds);
            assert.equal(d.querySelectorAll('.tm-photo b').length, route.cityIds.length);
        }
        for (const filter of ['all', 'classic', 'culture', 'food', 'shopping', 'nature']) {
            d.querySelector(`[data-tm-filter="${filter}"]`).click(); assert.equal(w.eval('currentRouteFilter'), filter);
            assert.equal(d.querySelector(`[data-tm-filter="${filter}"]`).getAttribute('aria-pressed'), 'true');
        }
        d.querySelector('[data-tm-action="all"]').click(); assert.equal(w.eval('activeRouteId'), '');
        assert.equal(d.querySelectorAll('[data-tm-city]').length, 10);
    }
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], saved); assert.deepEqual(errors, []);
});

test('city marker React popups keep native targets, save a status exactly once and retain translations without rebuilding Leaflet content', async t => {
    const { w, d, saved, errors } = await fixture(t); d.querySelector('[data-travel-target="buildTripSection"]').click();
    const saves = [], writes = [], original = w.localStorage.setItem.bind(w.localStorage);
    w.Storage.prototype.setItem = function (key, value) { writes.push(key); original(key, value); };
    w.JapanStartAccount = { saveItem(value) { saves.push(value); } };
    w.eval('mapMarkers.tokyo.openPopup()'); const popup = w.eval('mapMarkers.tokyo.getPopup().getContent()');
    assert.equal(popup.nodeType, 1); const button = popup.querySelector('[data-status="visited"]'); button.focus(); button.click();
    assert.equal(w.eval('mapMarkers.tokyo.getPopup().getContent()'), popup); assert.equal(popup.querySelector('[data-status="visited"]'), button);
    assert.deepEqual(writes, ['japanPlaceStatuses']); assert.equal(saves.length, 1); assert.equal(saves[0].itemType, 'city'); assert.equal(saves[0].itemKey, 'tokyo');
    assert.equal(JSON.parse(w.localStorage.getItem('japanPlaceStatuses')).tokyo, 'visited');
    w.appI18n.changeLanguage('jp'); assert.equal(w.eval('mapMarkers.tokyo.getPopup().getContent()'), popup); assert.match(popup.textContent, /行った/);
    assert.equal(writes.filter(key => key === 'japanPlaceStatuses').length, 1); assert.equal(saves.length, 1);
    assert.equal(writes.includes('customJapanPlaces'), false); assert.equal(w.localStorage.getItem('customJapanPlaces'), saved[1]); assert.deepEqual(errors, []);
});

test('route-marker selection and attraction popups use React portals with original numbering, descriptions, ratings and tags', async t => {
    const { w, d, saved, errors } = await fixture(t, { query: '?route=golden-10' });
    const popup = w.eval('routeMapLayer.getLayers().find(layer => layer.getPopup?.()).getPopup().getContent()');
    assert.match(popup.querySelector('h3').textContent, /^1\. Tokyo$/); w.eval('routeMapLayer.getLayers().find(layer => layer.getPopup?.()).openPopup()');
    popup.querySelector('button').click(); assert.equal(w.eval('selectedCityId'), 'tokyo'); assert.equal(w.eval('currentTravelMode'), 'build');
    const places = JSON.parse(w.eval('JSON.stringify(cityPlaces.tokyo)'));
    const contents = w.eval('cityPlaceLayer.getLayers().map(layer => layer.getPopup().getContent())'); assert.equal(contents.length, places.length);
    for (const [index, content] of contents.entries()) {
        assert.equal(content.nodeType, 1); assert.equal(content.querySelector('h3').textContent, places[index].name);
        assert.equal(content.querySelector('p').textContent, places[index].description.ru);
        assert.equal(content.querySelector('.rating').textContent, '★'.repeat(places[index].rating) + '☆'.repeat(5 - places[index].rating));
        assert.deepEqual([...content.querySelectorAll('.place-tags span')].map(node => node.textContent), places[index].tags.ru);
    }
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], saved); assert.deepEqual(errors, []);
});

test('React map toolbar keeps canonical adding mode and raw editor draft across translations, then cancels without saving', async t => {
    const { w, d, saved, errors } = await fixture(t); d.querySelector('[data-travel-target="buildTripSection"]').click();
    const add = d.getElementById('addMarkerBtn'), cancel = d.getElementById('cancelAddMarkerBtn');
    add.click(); assert.equal(w.eval('isAddingCustomMarker'), true); assert.equal(add.disabled, true); assert.equal(cancel.classList.contains('show'), true);
    w.eval('japanMap.fire("click", {latlng:{lat:35,lng:139}})');
    const field = d.getElementById('customPlaceNameInput'); field.value = 'Keep unfinished draft';
    for (const language of ['jp', 'en', 'ru']) {
        w.appI18n.changeLanguage(language); assert.equal(d.getElementById('addMarkerBtn'), add); assert.equal(d.getElementById('cancelAddMarkerBtn'), cancel);
        assert.equal(add.disabled, true); assert.equal(w.eval('isAddingCustomMarker'), true); assert.equal(d.getElementById('customPlaceNameInput'), field); assert.equal(field.value, 'Keep unfinished draft');
    }
    const oldSave = d.querySelector('[data-travel-action="save-custom-place"]'); cancel.click(); oldSave.click();
    assert.equal(w.eval('isAddingCustomMarker'), false); assert.equal(add.disabled, false); assert.equal(cancel.classList.contains('show'), false); assert.equal(d.getElementById('customPlaceNameInput'), null);
    w.eval('travelMapExplorer.destroy()'); add.click(); assert.equal(w.eval('isAddingCustomMarker'), false);
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], saved); assert.deepEqual(errors, []);
});

test('React map controls, route summary and calculator remain usable if the Leaflet library fails to load', async t => {
    const dom = new JSDOM(html, { url: 'https://example.test/travel.html?route=golden-10', runScripts: 'outside-only', pretendToBeVisual: true });
    const w = dom.window, d = w.document, errors = [], requests = [];
    t.after(() => { w.JSGTravelView?.unmountCustomPlaces(d.getElementById('customPlacesList')); w.JSGTravelView?.unmountTravelCities(d.getElementById('buildTripSection')); w.JSGTravelView?.unmountReadyRoutes(d.getElementById('readyRoutes')); w.close(); });
    w.matchMedia = () => ({ matches: true, addEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
    w.addEventListener('error', event => errors.push(event.error)); w.fetch = async url => { requests.push(url); throw Error('No geography request without a map engine'); };
    w.localStorage.setItem('customJapanPlaces', '[{"id":"kept","name":"Keep","lat":35,"lng":139,"status":"want","note":"Saved"}]');
    const saved = w.localStorage.getItem('customJapanPlaces');
    for (const source of sources.slice(1)) runInContext(source, dom.getInternalVMContext()); await tick();
    assert.equal(typeof w.L, 'undefined'); assert.equal(w.eval('activeRouteId'), 'golden-10'); assert.ok(d.getElementById('activeRouteMapTitle').textContent);
    assert.equal(d.querySelectorAll('[data-tm-city]').length, 5); assert.equal(d.querySelector('[data-tm-route="golden-10"]').getAttribute('aria-pressed'), 'true');
    assert.ok(w.JSGTravelCalculator.snapshot()); d.getElementById('clearRouteMapBtn').click(); assert.equal(w.eval('activeRouteId'), '');
    d.querySelector('[data-travel-target="buildTripSection"]').click(); d.getElementById('addMarkerBtn').click(); assert.equal(d.getElementById('addMarkerBtn').disabled, true);
    w.appI18n.changeLanguage('jp'); assert.equal(d.getElementById('addMarkerBtn').disabled, true); d.getElementById('cancelAddMarkerBtn').click(); assert.equal(d.getElementById('addMarkerBtn').disabled, false);
    assert.equal(w.localStorage.getItem('customJapanPlaces'), saved); assert.deepEqual(requests, []); assert.deepEqual(errors, []);
});

test('typed place records are the single canonical store and reject writes after full navigation, not bfcache', async t => {
    const { w, d, errors } = await fixture(t), saves = [];
    assert.equal(typeof w.JSGTravelMap.createRecords, 'function');
    assert.equal(w.eval('travelPlaceRecords.places === customPlaces'), true);
    assert.equal(w.eval('travelPlaceRecords.statuses === savedPlaceStatuses'), true);
    w.JapanStartAccount = { saveItem: item => saves.push(JSON.parse(JSON.stringify(item))) };
    w.dispatchEvent(new w.PageTransitionEvent('pagehide', { persisted: true }));
    assert.equal(w.setPlaceStatus('tokyo', 'visited'), true); assert.equal(saves.length, 1);
    const local = [w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')];
    assert.equal(w.setPlaceStatus('__proto__', 'favorite'), false); assert.equal(w.setPlaceStatus('tokyo', 'none'), false);
    assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], local);
    for (const language of ['jp', 'ru', 'en']) w.appI18n.changeLanguage(language);
    assert.equal(saves.length, 1);
    w.dispatchEvent(new w.PageTransitionEvent('pagehide', { persisted: false }));
    assert.equal(w.setPlaceStatus('tokyo', 'favorite'), false);
    assert.equal(w.eval('travelPlaceRecords.setCustomStatus("kept-place", "visited")'), false);
    assert.equal(w.eval('travelPlaceRecords.remove("kept-place")'), false);
    assert.equal(w.eval('travelPlaceRecords.create({lat:35,lng:139},{name:"No write",note:"",status:"want"})'), null);
    assert.equal(saves.length, 1); assert.deepEqual([w.localStorage.getItem('japanPlaceStatuses'), w.localStorage.getItem('customJapanPlaces')], local);
    assert.equal(d.querySelectorAll('#customPlacesList .custom-place-item').length, 0); assert.deepEqual(errors, []);
});

test('blocked local place writes preserve stored bytes while React and the current account adapter receive the explicit edit', async t => {
    const saves = [], { w, d, saved, errors } = await fixture(t, { setup(window) {
        const write = window.Storage.prototype.setItem;
        window.Storage.prototype.setItem = function (key, value) {
            if (key === 'customJapanPlaces' || key === 'japanPlaceStatuses') throw new Error('Storage quota');
            return write.call(this, key, value);
        };
        window.JapanStartAccount = { saveItem: item => saves.push(JSON.parse(JSON.stringify(item))) };
    } });
    d.querySelector('[data-travel-target="buildTripSection"]').click();
    d.getElementById('addMarkerBtn').click(); w.eval('japanMap.fire("click", {latlng:{lat:35.5,lng:139.5}})');
    d.getElementById('customPlaceNameInput').value = 'In memory';
    d.querySelector('[data-travel-action="save-custom-place"]').click();
    assert.equal(w.eval('travelPlaceRecords.places.length'), 2); assert.equal(d.querySelectorAll('#customPlacesList .custom-place-item').length, 2);
    assert.equal(w.eval('Object.keys(customMarkers).length'), 2); assert.equal(saves.length, 1); assert.equal(saves[0].title, 'In memory');
    assert.equal(w.localStorage.getItem('customJapanPlaces'), saved[1]);
    assert.equal(w.setPlaceStatus('tokyo', 'visited'), true); assert.equal(saves.length, 2);
    assert.equal(w.eval('travelPlaceRecords.statuses.tokyo'), 'visited'); assert.equal(w.localStorage.getItem('japanPlaceStatuses'), saved[0]);
    assert.deepEqual(errors, []);
});
