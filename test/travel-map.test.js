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
    t.after(() => { w.JSGTravelView?.unmountTravelCities(d.getElementById("buildTripSection")); w.JSGTravelView?.unmountReadyRoutes(d.getElementById("readyRoutes")); runInContext("japanMap?.remove()", dom.getInternalVMContext()); w.close(); });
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
