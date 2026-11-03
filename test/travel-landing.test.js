import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { JSDOM } from "jsdom";
import { runBrowserScript as runInContext } from "./helpers/browser-fixtures.js";
import { seedVideos } from "../server/video-catalog.js";
import { createHash } from "node:crypto";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const html = await read("travel.html");
const css = await read("assets/css/travel-landing.css");
const sources = await Promise.all([
    "server/owner-map/assets/leaflet.js", "assets/js/script.js", "assets/js/guide-catalog.js",
    "assets/js/trip-rates.js", "assets/js/trip-budget.js", "assets/js/trip-plan.js", "assets/js/travel-map.js",
    "dist/client/assets/travel-view.js", "assets/js/travel.js", "assets/js/site-ui.js", "assets/js/visitor-tools.js", "assets/js/travel-landing.js", "assets/js/travel-budget-ui.js", "assets/js/travel-account.js"
].map(read));
const geography = JSON.parse(await read("server/owner-map/assets/geography.json"));
const tick = () => new Promise(resolve => setTimeout(resolve, 25));

async function fixture(t, hash = "", exchange = null, setup = () => {}) {
    const dom = new JSDOM(html, { url: `https://example.test/travel.html${hash}`, runScripts: "outside-only", pretendToBeVisual: true });
    const w = dom.window, d = w.document, errors = [], requests = [];
    t.after(() => { w.JSGTravelView?.unmountCustomPlaces(d.getElementById("customPlacesList")); w.JSGTravelView?.unmountTravelCities(d.getElementById("buildTripSection")); w.JSGTravelView?.unmountReadyRoutes(d.getElementById("readyRoutes")); w.JSGTravelView?.unmountBudgetCurrency(d.getElementById('tripBudgetCalculator')); runInContext("japanMap?.remove()", dom.getInternalVMContext()); w.close(); });
    w.matchMedia = () => ({ matches: true, addEventListener() {} });
    w.HTMLElement.prototype.scrollIntoView = function () {};
    // Interaction-only DOM QA: browser layout and native dialog trapping are not modelled.
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event("close")); };
    w.addEventListener("error", event => errors.push(event.error));
    w.fetch = async (url, options) => {
        requests.push(url);
        if (url === "/map-assets/geography.json") return { ok: true, json: async () => geography };
        assert.equal(url, "/api/exchange-rates");
        if (exchange) return exchange(url, options);
        return { ok: true, json: async () => ({ base: "JPY", stale: false, rates: {
            RUB: { base: "JPY", quote: "RUB", rate: 0.5, date: "2026-10-12" },
            USD: { base: "JPY", quote: "USD", rate: 0.006, date: "2026-10-12" }
        } }) };
    };
    setup(w);
    for (const [i, source] of sources.entries()) {
        runInContext(source, dom.getInternalVMContext());
        if (i === 0) w.L.Browser.svg = true;
    }
    await tick();
    assert.deepEqual(errors, []);
    return { w, d, errors, requests };
}

const draftKey = 'jsg-travel-budget-draft-v1';
function tripAccountMock(w, overrides={}) {
    const writes=[],tasks=[];
    w.JapanStartAccount={ready:Promise.resolve(true),findPersonalRoute:async()=>null,saveConfirmedTrip:async(item,expected)=>{writes.push(JSON.parse(JSON.stringify({item,expected})));return {ok:true};},saveChecklistItems:async items=>{tasks.push(items);return true;},...overrides};
    return {writes,tasks};
}
test('calculator saves exactly its estimate after review and only imports the shared travel task identities', async t=>{
    let mock; const {w,d}=await fixture(t,'',null,w=>{mock=tripAccountMock(w);});
    const change=(id,value)=>{d.getElementById(id).value=value;d.getElementById(id).dispatchEvent(new w.Event('change'));};
    change('tripStartDate','2027-04-05');change('tripEndDate','2027-04-12');change('tripTravelers','3');change('tripRouteSelect','golden-10');
    const trip=w.JSGTravelCalculator.snapshot();
    d.getElementById('tripSaveAccountBtn').click();d.getElementById('tripSaveAccountBtn').click();await tick();
    assert.equal(mock.writes.length,0);assert.equal(d.querySelectorAll('.trip-save-dialog').length,1);
    assert.equal(d.activeElement.textContent,'Отмена');
    d.querySelector('.trip-save-dialog .btn-primary').click();await tick();
    assert.equal(mock.writes.length,1);assert.equal(mock.writes[0].expected,null);
    const item=mock.writes[0].item;
    assert.equal(item.itemKey,'personal:travel');assert.equal(item.metadata.answers.tripPlan.routeId,'golden-10');
    assert.equal(item.title,'Моя поездка · 8 дн. · 3 чел.');
    assert.equal(item.metadata.answers.travelStyle,'any');assert.equal(item.metadata.answers.companions,'unknown');
    assert.equal(item.metadata.answers.budget,null);assert.equal(item.metadata.answers.budgetUnknown,true);
    const saved=w.JSGTripBudget.calculate(item.metadata.answers.tripPlan,item.metadata.answers);
    assert.equal(saved.total,trip.total);assert.equal(saved.totalLow,trip.totalLow);assert.deepEqual(JSON.parse(JSON.stringify(saved.lines)),JSON.parse(JSON.stringify(trip.lines)));
    assert.equal(mock.tasks.length,1);assert.equal(mock.tasks[0].length,5);
    assert.ok(mock.tasks[0].every(item=>item.category==='personal-route'&&item.itemKey.startsWith('personal-route:travel:trip:v1:')));
    assert.match(d.querySelector('.tb-account-save [role=status]').textContent,/сохранены/);
    assert.equal(d.querySelector('.tb-account-save a').getAttribute('href'),'account.html?route=travel#overview');
    change('tripTravelers','2');assert.equal(d.getElementById('tripSaveAccountBtn').disabled,false);
    assert.match(d.querySelector('.tb-account-save [role=status]').textContent,/изменены/);
});
test('existing trip review can be cancelled; replacements use the exact prior record and preserve funding',async t=>{
    const previous={id:'22222222-2222-4222-8222-222222222222',title:'Old <img src=x>',metadata:{goal:'travel',answers:{travelStyle:'food',tripPlan:{funds:123000}}}};
    let mock;const {w,d}=await fixture(t,'',null,w=>{mock=tripAccountMock(w,{findPersonalRoute:async()=>previous});});
    d.getElementById('tripSaveAccountBtn').click();await tick();
    assert.match(d.querySelector('.trip-save-dialog').textContent,/Обновить поездку/);
    assert.equal(d.querySelector('.trip-save-dialog img'),null);
    d.querySelector('.trip-save-dialog .btn-secondary').click();await tick();assert.equal(mock.writes.length,0);
    d.getElementById('tripSaveAccountBtn').click();await tick();
    w.appI18n.changeLanguage('en');await tick();assert.match(d.querySelector('.trip-save-dialog').textContent,/Update the trip/);
    d.querySelector('.trip-save-dialog .btn-primary').click();await tick();
    assert.deepEqual(mock.writes[0].expected,previous);
    assert.equal(mock.writes[0].item.metadata.answers.tripPlan.funds,123000);
    assert.equal(mock.writes[0].item.metadata.answers.travelStyle,'food');
    assert.equal(mock.writes[0].item.metadata.answers.targetUnknown,true);
});
test('guest, unreadable account, conflict and invalid fields cannot produce an account success',async t=>{
    for(const kind of ['guest','read','conflict','invalid']) {
        let mock;const overrides=kind==='guest'?{ready:Promise.resolve(false)}:kind==='read'?{findPersonalRoute:async()=>{throw Error('offline');}}:kind==='conflict'?{saveConfirmedTrip:async()=>({ok:false,code:'SAVED_ROUTE_CONFLICT'})}:{};
        const {w,d}=await fixture(t,'',null,w=>{mock=tripAccountMock(w,overrides);});
        if(kind==='invalid'){d.getElementById('tripTravelers').value='0';d.getElementById('tripTravelers').dispatchEvent(new w.Event('input'));}
        d.getElementById('tripSaveAccountBtn').click();await tick();
        if(kind==='conflict'){d.querySelector('.trip-save-dialog .btn-primary').click();await tick();}
        assert.equal(mock.writes.length,0);assert.equal(mock.tasks.length,0);
        assert.ok(d.querySelector('.tb-account-save [role=status]').textContent);
        if(kind==='guest')assert.equal(d.querySelector('.tb-account-save a').getAttribute('href'),'account.html?continue=trip');
    }
});
test('failed preparation import is retried without overwriting the saved trip again',async t=>{
    let mock,count=0;const {d}=await fixture(t,'',null,w=>{mock=tripAccountMock(w,{saveChecklistItems:async()=>++count>1});});
    d.getElementById('tripSaveAccountBtn').click();await tick();d.querySelector('.trip-save-dialog .btn-primary').click();await tick();
    assert.equal(mock.writes.length,1);assert.match(d.querySelector('.tb-account-save [role=status]').textContent,/Поездка сохранена, но/);
    d.getElementById('tripSaveAccountBtn').click();await tick();
    assert.equal(mock.writes.length,1);assert.equal(count,2);assert.equal(d.querySelector('.trip-save-dialog'),null);
    assert.match(d.querySelector('.tb-account-save [role=status]').textContent,/шаги подготовки сохранены/);
});

test('trip draft restores all settings, dependent cities and yen totals across visits', async t => {
    const {w,d} = await fixture(t);
    const fields = {tripOriginCountry:'korea',tripOriginCity:'busan',tripArrivalCity:'osaka',tripStartDate:'2027-05-04',tripEndDate:'2027-05-12',tripTravelers:'3',tripTravelStyle:'comfort',tripAccommodation:'business',tripTransportMode:'regional',tripRouteSelect:'golden-10',tripReserveSelect:'80000'};
    for (const [id,value] of Object.entries(fields)) { const input=d.getElementById(id); input.value=value; input.dispatchEvent(new w.Event('input')); }
    const saved=w.localStorage.getItem(draftKey), total=d.getElementById('tripTotalRange').textContent;
    assert.deepEqual(JSON.parse(saved),{version:1,fields});
    assert.equal(d.getElementById('tripBudgetForm').dataset.draftStatus,'saved');
    const restored=await fixture(t,'',null,w=>w.localStorage.setItem(draftKey,saved));
    for (const [id,value] of Object.entries(fields)) assert.equal(restored.d.getElementById(id).value,value,id);
    assert.equal(restored.d.getElementById('tripTotalRange').textContent,total);
    assert.equal(restored.d.getElementById('tripBudgetForm').dataset.draftStatus,'restored');
    restored.w.appI18n.changeLanguage('en'); await tick();
    assert.equal(restored.w.localStorage.getItem(draftKey),saved);
    assert.match(restored.d.querySelector('[data-budget-copy="private"]').textContent,/restored/);
    restored.d.querySelector('[data-route-card="food-night"] [data-route-budget]').click();
    assert.equal(JSON.parse(restored.w.localStorage.getItem(draftKey)).fields.tripRouteSelect,'food-night');
    const linked=await fixture(t,'?route=first-time-7',null,w=>w.localStorage.setItem(draftKey,saved));
    assert.equal(linked.d.getElementById('tripRouteSelect').value,'first-time-7');
    assert.equal(linked.d.getElementById('tripOriginCity').value,'busan');
    assert.equal(linked.d.getElementById('tripTravelers').value,'3');
});

test('trip reset removes only its draft, while invalid input remains invalid after restoring', async t => {
    const {w,d}=await fixture(t);
    w.localStorage.setItem('jsg-currency-v1','USD');
    const people=d.getElementById('tripTravelers'); people.value='0'; people.dispatchEvent(new w.Event('input'));
    const saved=w.localStorage.getItem(draftKey);
    const restored=await fixture(t,'',null,w=>w.localStorage.setItem(draftKey,saved));
    assert.equal(restored.d.getElementById('tripTravelers').value,'0');
    assert.equal(restored.d.getElementById('tripTotalRange').textContent,'—');
    d.getElementById('tripResetBtn').click();
    assert.equal(w.localStorage.getItem(draftKey),null);
    assert.equal(w.localStorage.getItem('jsg-currency-v1'),'USD');
    assert.equal(d.getElementById('tripBudgetForm').dataset.draftStatus,'cleared');
    assert.equal(d.getElementById('tripTravelers').value,'1');
    const clean=await fixture(t); assert.equal(clean.d.getElementById('tripTravelers').value,'1');
    assert.equal(clean.w.localStorage.getItem(draftKey),null);
});

test('corrupt drafts and storage failures never disable trip calculations or claim a save', async t => {
    for (const raw of ['{broken',JSON.stringify({version:99,fields:{}}),JSON.stringify({version:1,fields:{tripOriginCountry:'unknown',tripRouteSelect:'<script>'}})]) {
        const {d}=await fixture(t,'',null,w=>w.localStorage.setItem(draftKey,raw));
        assert.equal(d.getElementById('tripBudgetForm').dataset.draftStatus,'invalid');
        assert.notEqual(d.getElementById('tripTotalRange').textContent,'—');
        assert.equal(d.getElementById('tripRouteSelect').value,'custom');
    }
    const {w,d}=await fixture(t,'',null,w=>{
        const original=w.Storage.prototype.getItem;
        w.Storage.prototype.getItem=function(key){if(key===draftKey)throw new Error('blocked'); return original.call(this,key);};
        const set=w.Storage.prototype.setItem;
        w.Storage.prototype.setItem=function(key,value){if(key===draftKey)throw new Error('full'); return set.call(this,key,value);};
    });
    const people=d.getElementById('tripTravelers'); people.value='2';people.dispatchEvent(new w.Event('change'));
    assert.notEqual(d.getElementById('tripTotalRange').textContent,'—');
    assert.equal(d.getElementById('tripBudgetForm').dataset.draftStatus,'unavailable');
    assert.match(d.querySelector('[data-budget-copy="private"]').textContent,/не разрешает сохранять/);
});

test("travel landing keeps existing planner entry points, budget disclosure and return anchors", async t => {
    const { w, d, errors } = await fixture(t, "#buildTripSection");
    assert.equal(d.getElementById("buildTripSection").classList.contains("hidden-content"), false);
    d.querySelector('[data-travel-target="readyRoutes"]').click();
    assert.equal(d.getElementById("readyRoutes").classList.contains("hidden-content"), false);
    d.querySelector('[data-travel-build-link]').click();
    assert.equal(d.getElementById("buildTripSection").classList.contains("hidden-content"), false);
    d.querySelector('.tl-shortcuts a[href="#readyRoutes"]').click();
    assert.equal(d.getElementById("readyRoutes").classList.contains("hidden-content"), false);
    d.querySelector('.tl-hero a[href="#tripBudgetCalculator"]').click();
    await tick();
    assert.equal(d.getElementById("tripBudgetDetails").open, true);
    for (const link of d.querySelectorAll('.tl-hero a[href^="#"],.tl-shortcuts a[href^="#"]')) assert.ok(d.querySelector(link.getAttribute("href")));
    assert.equal(new URL(d.querySelector('.tl-shortcuts a[href*="food-night"]').href).searchParams.get("route"), "food-night");
    assert.equal(d.querySelector('.tl-hero a[href="account.html#saved"]').textContent.trim(), "Мои сохранения");
    assert.equal(w.eval('readyRoutes.some(route=>route.id==="food-night")'), true);
    assert.deepEqual(errors, []);
});

test("all route cards retain photos, cities, estimates and a single localized currency action", async t => {
    const { w, d, requests, errors } = await fixture(t);
    for (const lang of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(lang);
        await tick();
        const cards = [...d.querySelectorAll('[data-route-card]')];
        assert.equal(cards.length, 14);
        for (const card of cards) {
            assert.ok(card.querySelector('.route-cover-media > img').getAttribute('src').startsWith('assets/images/travel/'));
            assert.ok(card.querySelector('.route-cover h3').textContent.trim());
            assert.ok(card.querySelectorAll('.route-city-trail li').length);
            const buttons = card.querySelectorAll('.route-card-price .visitor-price');
            assert.equal(buttons.length, 1);
            assert.ok(Number(buttons[0].dataset.amount) > 0);
            buttons[0].click();
            await tick();
            assert.equal(d.querySelector('.visitor-currency').open, true);
            assert.equal(d.querySelector('[name=yen]').value, buttons[0].dataset.amount);
            assert.notEqual(d.querySelector('.visitor-result').textContent, "—");
            d.querySelector('.visitor-close').click();
            assert.equal(d.activeElement, buttons[0]);
            if (lang !== "ru") assert.doesNotMatch(card.textContent, /[А-Яа-яЁё]/);
        }
        for (const node of d.querySelectorAll('[data-travel-copy],[data-travel-label]')) {
            assert.ok(node.textContent.trim() || node.getAttribute('aria-label'));
            if (lang !== "ru") assert.doesNotMatch(node.textContent, /[А-Яа-яЁё]/);
        }
        d.querySelector('[data-route-filter="nature"]').click();
        await tick();
        assert.ok(d.querySelectorAll('[data-route-card]').length < 14);
        for (const card of d.querySelectorAll('[data-route-card]')) assert.equal(card.querySelectorAll('.visitor-price').length, 1);
        d.querySelector('[data-route-filter="all"]').click();
        await tick();
    }
    assert.ok(requests.includes('/api/exchange-rates'));
    assert.deepEqual(errors, []);
});

test("compact Plan and tips opens full content; map, language and calculator retain the itinerary", async t => {
    const { w, d, errors } = await fixture(t);
    const card = () => d.querySelector('[data-route-card="golden-10"]');
    card().querySelector('[data-route-tips]').click();
    assert.equal(card().querySelector('.route-side-front').hidden, true);
    assert.equal(card().querySelector('.route-side-back').hidden, false);
    for (const key of ['plan','advice']) assert.equal(card().querySelector(`[data-route-section="golden-10:${key}"]`).open, true);
    assert.ok(card().querySelector('.route-back-summary').textContent.length > 20);
    card().querySelector('[data-route-map]').click();
    w.appI18n.changeLanguage('en');
    await tick();
    assert.equal(w.eval('activeRouteId'), 'golden-10');
    assert.equal(card().querySelector('.route-side-back').hidden, false);
    assert.equal(card().querySelector('[data-route-section="golden-10:advice"]').open, true);
    card().querySelector('[data-route-budget]').click();
    assert.equal(d.getElementById('tripRouteSelect').value,'golden-10');
    assert.equal(d.getElementById('tripBudgetDetails').open,true);
    card().dispatchEvent(new w.KeyboardEvent('keydown', { key:'Escape', bubbles:true }));
    assert.equal(card().querySelector('.route-side-back').hidden,true);
    assert.equal(d.activeElement,card().querySelector('[data-route-details]'));
    card().querySelector('[data-route-details]').click();
    assert.equal(card().querySelector('.route-side-back').hidden,false);
    assert.deepEqual(errors, []);
});

test("travel presentation assets are local and CSS remains page-scoped with mobile and accessibility modes", async t => {
    const { d } = await fixture(t);
    for (const img of d.querySelectorAll('.tl-hero img,.travel-mode-card img,.route-cover-media img')) {
        const file = await readFile(new URL(`../${img.getAttribute('src')}`, import.meta.url));
        assert.equal(file.subarray(0,4).toString(),'RIFF');
        assert.ok(Number(img.getAttribute('width')) > 0);
        assert.ok(Number(img.getAttribute('height')) > 0);
    }
    const style = d.createElement('style'); style.textContent = css; d.head.append(style);
    assert.ok(style.sheet.cssRules.length > 80);
    function check(rules) { for (const rule of rules) {
        if (rule.selectorText) for (const selector of rule.selectorText.split(/,(?=html)/)) assert.match(selector,/body[^,{]*\.travel-page/);
        if (rule.cssRules) check(rule.cssRules);
    } }
    check(style.sheet.cssRules);
    assert.doesNotMatch(css, /\.header\b|\.nav\b|\.logo\b|\.lang-btn\b/);
    assert.match(css, /max-width:380px/);
    assert.match(css, /prefers-reduced-motion/);
    assert.match(css, /forced-colors/);
    assert.match(css, /object-fit: cover/);
    const ids = [...d.querySelectorAll('[id]')].map(el=>el.id);
    assert.equal(new Set(ids).size,ids.length);
    for(const el of d.querySelectorAll('[aria-labelledby],[aria-controls],[aria-describedby]')) for (const attribute of ['aria-labelledby','aria-controls','aria-describedby']) {
        if (el.closest('#japanMap')) continue; // Leaflet manages transient/offscreen tooltip IDs.
        for(const id of (el.getAttribute(attribute) || '').split(/\s+/).filter(Boolean)) assert.ok(d.getElementById(id),id);
    }
});

test("compact layout wins the legacy stylesheet cascade without revealing the hidden face", async t => {
    const { w, d } = await fixture(t);
    for (const link of d.querySelectorAll('link[rel="stylesheet"]')) {
        let path = link.getAttribute('href').split('?')[0];
        if (/^https?:/.test(path)) continue;
        path = path.replace(/^\/map-assets\//, 'server/owner-map/assets/');
        const style = d.createElement('style'); style.textContent = await read(path); d.head.append(style);
    }
    const style = selector => w.getComputedStyle(d.querySelector(selector));
    assert.equal(style('.travel-mode-image').position,'relative');
    assert.equal(style('.travel-mode-content').minHeight,'0px');
    assert.equal(style('.route-visual-card').display,'grid');
    assert.equal(style('.ready-routes-grid').alignItems,'stretch');
    assert.equal(style('.route-visual-card').alignSelf,'stretch');
    assert.equal(style('.route-visual-card').gridTemplateRows,'auto 1fr auto');
    assert.equal(style('.route-side-front > .route-card-content').gridTemplateRows,'auto 1fr auto');
    assert.equal(style('.route-side-front').display,'contents');
    assert.equal(style('.route-cover-media').gridRow,'1 / 4');
    assert.equal(style('.route-cover h3').fontSize,'17px');
    assert.equal(style('.route-card-footer').gridColumn,'2');
    assert.equal(style('.route-card-footer').gridRow,'3');
    assert.equal(style('.route-action-primary').gridColumn,'auto');
    assert.equal(style('.route-card-actions').gridTemplateColumns,'repeat(2,minmax(0,1fr))');
    for (const language of ['ru','en','jp']) {
        w.appI18n.changeLanguage(language);
        for (const card of d.querySelectorAll('[data-route-card]')) {
            assert.equal(w.getComputedStyle(card).alignSelf,'stretch');
            for (const button of card.querySelectorAll('[data-route-details],[data-route-map]')) {
                const computed = w.getComputedStyle(button);
                assert.equal(computed.width,'100%');
                assert.equal(computed.minHeight,'48px');
                assert.equal(computed.alignSelf,'stretch');
                assert.equal(computed.justifyContent,'center');
            }
        }
    }
    assert.equal(style('.route-side-back').display,'none');
    d.querySelector('[data-route-details]').click();
    assert.equal(style('.route-side-front').display,'none');
    assert.notEqual(style('.route-side-back').display,'none');
    assert.equal(style('.route-card-footer').gridColumn,'1 / -1');
    const cards = d.querySelectorAll('[data-route-card]');
    assert.equal(w.getComputedStyle(cards[0]).alignSelf,'start');
    assert.equal(w.getComputedStyle(cards[1]).alignSelf,'start');
    assert.equal(w.getComputedStyle(cards[2]).alignSelf,'stretch');
    cards[0].querySelector('[data-route-return]').click();
    cards[1].querySelector('[data-route-details]').click();
    assert.equal(w.getComputedStyle(cards[0]).alignSelf,'start');
    assert.equal(w.getComputedStyle(cards[1]).alignSelf,'start');
    cards[1].querySelector('[data-route-return]').click();
    for (const card of cards) assert.equal(w.getComputedStyle(card).alignSelf,'stretch');
    assert.equal(style('.tl-video-media').aspectRatio,'16 / 9');
    assert.equal(style('.tl-video-cover img').objectFit,'contain');
    assert.equal(style('#travelVideoCaption').position,'static');
});

test("travel video uses the author's actual episode thumbnail and direct episode link", async t => {
    const { w, d } = await fixture(t);
    const episode = seedVideos.find(item => item.id === 'when-to-travel');
    assert.equal(episode.topic,'travel');
    const cover = d.querySelector('.tl-video-cover');
    const poster = cover.querySelector('img');
    const url = new URL(cover.href);
    assert.equal(url.hash,`#${episode.id}`);
    assert.equal(url.searchParams.get('topic'),episode.topic);
    assert.equal(poster.src,`https://i.ytimg.com/vi/${episode.videoId}/maxresdefault.jpg`);
    assert.equal(poster.width,1280); assert.equal(poster.height,720);
    assert.equal(poster.getAttribute('referrerpolicy'),'no-referrer');
    assert.ok(cover.textContent.includes(episode.title));
    assert.equal(cover.querySelector('iframe'),null);
    poster.dispatchEvent(new w.Event('error'));
    assert.equal(poster.src,`https://i.ytimg.com/vi/${episode.videoId}/hqdefault.jpg`);
    poster.dispatchEvent(new w.Event('error'));
    assert.equal(poster.src,`https://i.ytimg.com/vi/${episode.videoId}/hqdefault.jpg`);
    const placeholder = await fixture(t);
    const image = placeholder.d.querySelector('[data-travel-video-poster]');
    Object.defineProperty(image,'naturalWidth',{value:120});
    image.dispatchEvent(new placeholder.w.Event('load'));
    assert.equal(image.src,`https://i.ytimg.com/vi/${episode.videoId}/hqdefault.jpg`);
});

test("every itinerary has a distinct lightweight portrait cover with correct intrinsic dimensions", async t => {
    const { d } = await fixture(t);
    const manifest = JSON.parse(await read('docs/design/travel-covers-v2.json'));
    const paths = new Set(), hashes = new Set();
    let totalBytes = 0;
    for (const card of d.querySelectorAll('[data-route-card]')) {
        const img = card.querySelector('.route-cover-image');
        const path = img.getAttribute('src');
        assert.equal(path,`assets/images/travel/ready-routes/portrait-v2/${card.dataset.routeCard}.webp`);
        const asset = manifest.assets.find(item => item.routeId === card.dataset.routeCard);
        assert.equal(asset.path,path); assert.ok(asset.prompt.length > 100);
        const bytes = await readFile(new URL(`../${path}`,import.meta.url));
        // These opaque, metadata-free WebP covers use the simple VP8 keyframe header.
        assert.equal(bytes.toString('ascii',12,16),'VP8 ');
        assert.equal(bytes.readUInt16LE(26) & 0x3fff,640);
        assert.equal(bytes.readUInt16LE(28) & 0x3fff,960);
        assert.equal(img.width,640); assert.equal(img.height,960);
        assert.ok(bytes.length < 180_000,path);
        paths.add(path); hashes.add(createHash('sha256').update(bytes).digest('hex'));
        totalBytes += bytes.length;
    }
    assert.equal(paths.size,14); assert.equal(hashes.size,14);
    assert.equal(manifest.assets.length,14);
    assert.ok(totalBytes < 2_000_000);
});

test("budget panels group controls, reset defaults, calculate without navigation and keep routes usable", async t => {
    const { w, d, errors } = await fixture(t);
    const $ = id => d.getElementById(id);
    const change = (id, value) => { $(id).value = value; $(id).dispatchEvent(new w.Event('change')); };
    const form = $('tripBudgetForm');
    assert.equal(form.querySelectorAll('fieldset').length, 4);
    assert.equal(form.querySelectorAll('legend').length, 4);
    for (const field of form.querySelectorAll('input,select')) assert.ok(d.querySelector(`label[for="${field.id}"]`));
    change('tripOriginCountry','korea');
    assert.equal($('tripOriginCity').value,'seoul');
    change('tripStartDate','2027-04-05'); change('tripEndDate','2027-04-12');
    change('tripTravelers','2'); change('tripTravelStyle','comfort'); change('tripReserveSelect','80000');
    const total = $('tripTotalRange').textContent;
    form.dispatchEvent(new w.Event('submit', { bubbles:true, cancelable:true }));
    assert.equal(d.activeElement, $('tripResult'));
    assert.equal($('tripTotalRange').textContent,total);
    change('tripEndDate','2027-04-01');
    form.dispatchEvent(new w.Event('submit', { bubbles:true, cancelable:true }));
    assert.equal(d.activeElement, $('tripStartDate'));
    assert.equal($('tripTotalRange').textContent,'—');
    $('tripResetBtn').click();
    const defaults = {tripOriginCountry:'russia',tripOriginCity:'moscow',tripArrivalCity:'tokyo',tripStartDate:'',tripEndDate:'',tripTravelers:'1',tripTravelStyle:'standard',tripAccommodation:'business',tripTransportMode:'regional',tripRouteSelect:'custom',tripReserveSelect:'30000'};
    for (const [id,value] of Object.entries(defaults)) assert.equal($(id).value,value,id);
    assert.notEqual($('tripTotalRange').textContent,'—');
    assert.equal(d.activeElement,$('tripOriginCountry'));
    change('tripRouteSelect','food-night'); $('tripOpenSelectedRouteBtn').click();
    assert.equal(w.eval('activeRouteId'),'food-night');
    $('tripBuildOwnBtn').click();
    assert.equal($('buildTripSection').classList.contains('hidden-content'),false);
    assert.deepEqual(errors,[]);
});

test("one lazy-loaded currency choice converts all ten budget ranges without duplicate buttons or altered yen totals", async t => {
    const { w, d, requests, errors } = await fixture(t);
    const $ = id => d.getElementById(id), budget = $('tripBudgetCalculator');
    assert.equal(requests.filter(url=>url==='/api/exchange-rates').length,0);
    $('tripBudgetDetails').open=true; await tick();
    assert.equal(requests.filter(url=>url==='/api/exchange-rates').length,1);
    assert.equal(budget.querySelectorAll('.visitor-price').length,0);
    assert.equal(budget.querySelectorAll('[data-trip-converted]').length,10);
    const original=$('tripTotalRange').textContent;
    for(const code of ['USD','RUB']) {
        $('tripCurrencySelect').value=code; $('tripCurrencySelect').dispatchEvent(new w.Event('change')); await tick();
        const factor=code==='USD'?0.006:0.5;
        const fmt=value=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:code,maximumFractionDigits:0}).format(value);
        for(const out of budget.querySelectorAll('[data-trip-converted]')) {
            const values=w.JSGVisitorTools.parseYen($(out.dataset.tripConverted).textContent);
            assert.ok(out.textContent.includes(fmt(values[0]*factor)),out.dataset.tripConverted);
        }
        assert.equal($('tripTotalRange').textContent,original);
    }
    const snapshot=w.JSGVisitorTools.getRateState(); snapshot.rates.USD.rate=999;
    assert.equal(w.JSGVisitorTools.getRateState().rates.USD.rate,0.006);
    for(const lang of ['en','jp','ru']) {
        w.appI18n.changeLanguage(lang); await tick();
        for(const node of budget.querySelectorAll('[data-budget-copy]')) {
            assert.ok(node.textContent.trim()); if(lang!=='ru')assert.doesNotMatch(node.textContent,/[А-Яа-яЁё]/);
        }
        assert.equal(budget.querySelectorAll('[data-trip-converted]').length,10);
        assert.equal(budget.querySelectorAll('.visitor-price').length,0);
    }
    $('tripCurrencySelect').value='JPY'; $('tripCurrencySelect').dispatchEvent(new w.Event('change'));
    for(const node of budget.querySelectorAll('[data-trip-converted]')) assert.equal(node.hidden,true);
    assert.equal($('tripManualRate').hidden,true);
    assert.equal(requests.filter(url=>url==='/api/exchange-rates').length,1);
    assert.deepEqual(errors,[]);
});

test("offline, missing, stale and manual rates never invent conversions or retain results after invalid trip input", async t => {
    let online=false;
    const {w,d}=await fixture(t,'#tripBudgetCalculator',async (url,options)=>{
        assert.equal(options.credentials,'same-origin'); assert.equal(url,'/api/exchange-rates');
        if(!online) throw new Error('offline');
        return {ok:true,json:async()=>({base:'JPY',stale:true,rates:{USD:{rate:0.006,date:'2026-10-13'},EUR:{rate:-1,date:'2026-10-13'}}})};
    });
    const $=id=>d.getElementById(id),converted=()=>d.querySelector('[data-trip-converted="tripTotalRange"]').textContent;
    assert.equal(converted(),'—'); assert.match($('tripCurrencyStatus').textContent,/недоступен/);
    const yen=$('tripTotalRange').textContent; assert.notEqual(yen,'—');
    $('tripManualRateInput').value='0.01'; $('tripManualRateInput').dispatchEvent(new w.Event('input'));
    assert.match(converted(),/≈/); assert.match($('tripCurrencyStatus').textContent,/По твоему курсу/);
    for(const value of ['0','-1','1000001']) {
        $('tripManualRateInput').value=value; $('tripManualRateInput').dispatchEvent(new w.Event('input'));
        assert.equal(converted(),'—'); assert.equal($('tripManualRateInput').getAttribute('aria-invalid'),'true');
    }
    $('tripManualRateInput').value=''; $('tripManualRateInput').dispatchEvent(new w.Event('input'));
    online=true; $('tripCurrencyRetry').click(); await tick();
    assert.match(converted(),/≈/); assert.match($('tripCurrencyStatus').textContent,/Сохранённый курс/);
    assert.equal($('tripTotalRange').textContent,yen);
    $('tripCurrencySelect').value='EUR'; $('tripCurrencySelect').dispatchEvent(new w.Event('change'));
    assert.equal(converted(),'—');
    $('tripCurrencySelect').value='USD'; $('tripCurrencySelect').dispatchEvent(new w.Event('change'));
    $('tripTravelers').value='0'; $('tripTravelers').dispatchEvent(new w.Event('input'));
    assert.equal(converted(),'—'); assert.equal($('tripTotalRange').textContent,'—');
    $('tripResetBtn').click(); assert.match(converted(),/≈/);
});

test("budget layout wins legacy rules, stays locally scoped and includes narrow-screen and forced-color layouts", async t => {
    const {w,d}=await fixture(t);
    for(const link of d.querySelectorAll('link[rel="stylesheet"]')) {
        const path=link.getAttribute('href').split('?')[0].replace(/^\/map-assets\//,'server/owner-map/assets/');
        const style=d.createElement('style'); style.textContent=await read(path);d.head.append(style);
    }
    const style=selector=>w.getComputedStyle(d.querySelector(selector));
    assert.equal(style('.tb-layout').gridTemplateColumns,'minmax(0,1.05fr) minmax(0,1fr)');
    assert.equal(style('.tb-layout').alignItems,'stretch');
    assert.equal(style('.tb-group .trip-budget-form').gridTemplateColumns,'repeat(2,minmax(0,1fr))');
    assert.equal(style('.trip-summary-lines > div').display,'grid');
    assert.equal(style('.trip-summary-lines > div').paddingTop,'12px');
    assert.equal(style('.trip-budget-tips > div').borderRadius,'12px');
    assert.equal(style('.trip-budget-actions .btn').minHeight,'56px');
    const sheet=await read('assets/css/travel-budget.css');
    assert.doesNotMatch(sheet,/\.header\b|\.nav\b|\.logo\b/);
    assert.match(sheet,/max-width: 900px/);assert.match(sheet,/max-width: 560px/);assert.match(sheet,/forced-colors/);
    const styles=[...d.styleSheets].at(-1);
    function check(rules){for(const rule of rules){if(rule.selectorText)assert.ok(rule.selectorText.includes('#tripBudgetCalculator'));if(rule.cssRules)check(rule.cssRules);}}
    check(styles.cssRules);
});
