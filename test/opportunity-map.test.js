import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
const read = path => readFile(new URL(`../${path}`,import.meta.url),"utf8");
const sources = await Promise.all(["assets/js/guide-catalog.js","assets/js/institution-data.js","assets/js/college-data.js","assets/js/school-fees.js","assets/js/school-profiles.js","assets/js/tuition-estimate.js","assets/js/english-programs.js","server/owner-map/assets/photos.js","server/owner-map/assets/model.js","server/owner-map/assets/copy.js"].map(read));
const html = await read("server/owner-map/map.html"), ui = await read("server/owner-map/assets/map.js");
function fixture(t, query = "", language = "ru") {
    const dom = new JSDOM(html,{url:`https://example.test/map.html${query}`,runScripts:"outside-only",pretendToBeVisual:true});
    t.after(()=>dom.window.close());
    const w = dom.window;
    w.localStorage.setItem("siteLanguage",language);
    w.matchMedia = ()=>({matches:false,addEventListener(){}});
    w.HTMLDialogElement.prototype.show = function(){this.open=true;};
    w.HTMLDialogElement.prototype.showModal = function(){this.open=true;};
    w.HTMLDialogElement.prototype.close = function(){this.open=false;};
    w.fetch = async ()=>({ok:true,status:200,json:async()=>({available:true})});
    for (const source of sources) w.eval(source);
    return {w,d:w.document,M:w.JSGOpportunityMap,start:()=>w.eval(ui)};
}
const ids = rows => Array.from(rows.filter(row=>row.matches),row=>row.city.id);

test("map uses all 68 stable catalogue identities without inventing city-level campuses", t=>{
    const {M} = fixture(t);
    assert.equal(M.schools().length,68);
    assert.equal(new Set(M.schools().map(s=>s.id)).size,68);
    assert.equal(M.cities.length,20);
    assert.ok(!M.cities.some(c=>["kanagawa","shiga","oita","aichi"].includes(c.id)));
    const y = M.explore({}).find(r=>r.city.id==="yokohama");
    assert.ok(!y.available.some(item=>["university-9","university-13"].includes(item.id)));
    assert.equal(M.explore({}).find(r=>r.city.id==="nara").failures[0],"no-data");
    assert.ok(M.cities.every(c=>c.lat>24&&c.lat<46&&c.lng>126&&c.lng<146));
});
test("chains require both stages in the same catalogue city; today's Japanese is context only", t=>{
    const {M} = fixture(t);
    const rows = M.explore({path:"language-university"});
    assert.ok(ids(rows).includes("kyoto"));
    assert.ok(!ids(rows).includes("beppu"));
    assert.ok(ids(rows).includes("sendai"));
    for (const row of rows.filter(r=>r.matches)) assert.ok(row.stageItems.every(stage=>stage.length));
    assert.deepEqual(ids(M.explore({path:"language-university",japanese:"none"})),ids(rows));
    const colleges = ids(M.explore({path:"language-college"}));
    assert.ok(colleges.includes("osaka")); assert.ok(colleges.includes("sapporo"));
});
test("English + fields + city match one programme, without excluding Japanese preparation", t=>{
    const {M} = fixture(t);
    const rows = M.explore({path:"language-university",teaching:"english",fields:["it"]});
    assert.ok(ids(rows).includes("osaka")); assert.ok(ids(rows).includes("kyoto"));
    assert.deepEqual(Array.from(rows.find(r=>r.city.id==="kyoto").stageItems[1].flatMap(s=>s.english.map(p=>p.id))),["kuas-engineering"]);
    const osaka = rows.find(r=>r.city.id==="osaka");
    assert.ok(osaka.stageItems[0].length);
    assert.deepEqual(Array.from(osaka.stageItems[1].flatMap(s=>s.english.map(p=>p.id))),["ritsu-isse"]);
    const kyoto = M.explore({path:"language-university",teaching:"english",fields:["business"]}).find(r=>r.city.id==="kyoto");
    assert.deepEqual(Array.from(kyoto.stageItems[1].flatMap(s=>s.english.map(p=>p.id))),["doshisha-ila"]);
    assert.equal(ids(M.explore({path:"language-college",teaching:"english"})).length,0);
});
test("OR within interests, AND across region and stages, with safe unknown inputs", t=>{
    const {M} = fixture(t);
    const rows = M.explore({path:"language-university",region:"kansai",fields:["it","business"],teaching:"english"});
    assert.deepEqual(ids(rows).sort(),["kyoto","osaka"]);
    const n = M.normalize({path:"__proto__",region:"tokyo",teaching:"<script>",fields:["__proto__","it","it"],japanese:"N1"});
    assert.equal(n.path,"all"); assert.deepEqual(Array.from(n.fields),["it"]); assert.equal(n.region,"any");
});

test("teaching buttons use OR, keep English campus/field evidence and exclude unknown Japanese tracks", t=>{
    const {M} = fixture(t);
    const rowIds = state => Array.from(M.explore(state).filter(r=>r.matches).flatMap(r=>r.stageItems.flat().map(s=>`${r.city.id}:${s.id}`))).sort();
    for (const path of ["all","language-university","college"]) {
        for (const fields of [[],["it"],["business","science"]]) {
            const japanese = rowIds({path,fields,teaching:"japanese"});
            const english = rowIds({path,fields,teaching:"english"});
            assert.deepEqual(rowIds({path,fields,teaching:"both"}),[...new Set([...japanese,...english])].sort());
        }
    }
    assert.ok(!rowIds({teaching:"japanese"}).some(id=>id.endsWith(":university-17")));
    assert.ok(rowIds({teaching:"english"}).some(id=>id.endsWith(":university-17")));
    assert.ok(!rowIds({teaching:"both"}).some(id=>id.endsWith(":university-18")));
    const osaka = M.explore({teaching:"both",fields:["it"]}).find(r=>r.city.id==="osaka");
    const ritsu = osaka.stageItems.flat().find(s=>s.id==="university-11");
    assert.deepEqual(Array.from(ritsu.english,p=>p.id),["ritsu-isse"]);
    assert.equal(M.fee(ritsu,osaka.city),null);
});

test("visible teaching toggles support both, independent removal, focus, URL restore and reset", t=>{
    const {w,d,start} = fixture(t,"?region=south&japanese=none"); start();
    const button = value => d.querySelector(`[data-teaching="${value}"]`);
    assert.equal(d.querySelectorAll('#mapForm select, .om-more').length,0);
    assert.equal(d.querySelectorAll('[data-teaching]').length,2);
    assert.equal(d.querySelector("#resultCount").textContent,"17");
    assert.equal(w.location.search,"");
    button("japanese").focus(); button("japanese").click();
    assert.equal(d.activeElement,button("japanese"));
    assert.equal(button("japanese").getAttribute("aria-pressed"),"true");
    button("english").click();
    assert.equal(new URL(w.location.href).searchParams.get("teaching"),"both");
    assert.equal(d.querySelectorAll('[data-teaching][aria-pressed="true"]').length,2);
    const restored = fixture(t,w.location.search); restored.start();
    assert.equal(restored.d.querySelectorAll('[data-teaching][aria-pressed="true"]').length,2);
    d.querySelector('[data-remove="teaching"][data-value="japanese"]').click();
    assert.equal(button("japanese").getAttribute("aria-pressed"),"false");
    assert.equal(button("english").getAttribute("aria-pressed"),"true");
    assert.equal(new URL(w.location.href).searchParams.get("teaching"),"english");
    button("english").click();
    assert.equal(w.location.search,"");
    button("english").click(); button("japanese").click();
    d.querySelector('#mapForm button[type="reset"]').click();
    assert.equal(d.querySelectorAll('[data-teaching][aria-pressed="true"]').length,0);
    assert.equal(d.querySelector("#resultCount").textContent,"17");
});

test("map corner credit is disabled but sources remain; selected squares have no check glyph", async()=>{
    assert.match(ui,/attributionControl:false/);
    assert.doesNotMatch(ui,/attributionControl\.addAttribution/);
    assert.match(html,/href="https:\/\/leafletjs.com"/);
    assert.match(html,/href="https:\/\/www.naturalearthdata.com\/about\/terms-of-use\/"/);
    const css = await read("server/owner-map/assets/map.css");
    assert.doesNotMatch(css,/[✓✔☑]/);
    assert.match(css,/\.om-chip\[aria-pressed="true"\]::before \{ background: var\(--ui-accent\)/);
});
test("work is an educational chain, never a vacancy or employment guarantee", t=>{
    const {M} = fixture(t);
    for(const row of M.explore({path:"study-work"}).filter(r=>r.matches)) {
        assert.ok(row.stageItems[0].every(item=>item.type==="language"));
        assert.ok(row.stageItems[1].every(item=>["university","college"].includes(item.type)));
        assert.equal(row.jobs,undefined);
    }
});
test("English fees stay unknown and ordinary estimates remain campus-scoped with official sources", t=>{
    const {M} = fixture(t);
    const english = M.explore({path:"university",teaching:"english"}).find(r=>r.city.id==="kyoto");
    assert.equal(M.fee(english.stageItems[0][0],english.city),null);
    const osaka = M.explore({path:"college"}).find(r=>r.city.id==="osaka");
    const ohara = osaka.stageItems[0].find(item=>item.id==="college-16");
    assert.equal(M.fee(ohara,osaka.city).low,1310000);
    assert.equal(M.fee(ohara,M.cities.find(c=>c.id==="yokohama")),null);
    const kyoto = M.explore({path:"language"}).find(r=>r.city.id==="kyoto");
    for (const item of kyoto.stageItems[0].filter(item=>item.school.name!=="GenkiJACS")) assert.ok(M.fee(item,kyoto.city)?.low > 0, item.school.name);
    assert.equal(M.fee(kyoto.stageItems[0].find(item=>item.school.name==="GenkiJACS"),kyoto.city),null);
    const minsai = kyoto.stageItems[0].find(item=>item.school.name.startsWith("Kyoto Minsai"));
    assert.equal(M.fee(minsai,kyoto.city).insurance,true);
    assert.equal(M.fee(minsai,M.cities.find(c=>c.id==="tokyo")),null);
});
test("map stays usable without the map library: filters, city details, reset and official links", t=>{
    const {d,start} = fixture(t); start();
    assert.equal(d.querySelector("#mapError").hidden,false);
    assert.equal(d.querySelectorAll(".om-city-row").length,17);
    d.querySelector('[data-path="language-university"]').click();
    d.querySelector('[data-city="kyoto"]').click();
    assert.equal(d.querySelector("#cityDetails").hidden,false);
    assert.match(d.querySelector("#cityDetailTitle").textContent,/Киото/);
    assert.equal(d.querySelectorAll(".om-stage").length,2);
    assert.match(d.querySelector(".om-detail-cta a").href,/mapCity=kyoto&mapPath=language-university/);
    assert.ok(d.querySelectorAll('.om-school a[href*="school="]').length>2);
    d.querySelector("[data-back]").click();
    assert.equal(d.querySelector("#cityList").hidden,false);
    d.querySelector("#mapForm").dispatchEvent(new d.defaultView.Event("reset",{cancelable:true}));
    assert.equal(d.querySelectorAll(".om-city-row").length,17);
});
test("active conditions can be removed and impossible English-college combinations recover", t=>{
    const {w,d,start} = fixture(t,"?path=language-college&teaching=english"); start();
    assert.equal(d.querySelector("#resultCount").textContent,"0");
    assert.ok(d.querySelector(".om-empty [data-reset]"));
    d.querySelector('[data-remove="teaching"]').click();
    assert.ok(Number(d.querySelector("#resultCount").textContent)>0);
    assert.equal(new URL(w.location.href).searchParams.has("teaching"),false);
});
test("all three interface languages and malicious URL values render as safe text", t=>{
    for(const language of ["ru","en","jp"]) {
        const {d,start} = fixture(t,"?city=kyoto&field=%3Cimg%20src=x%20onerror=alert(1)%3E",language); start();
        assert.doesNotMatch(d.querySelector("#mapMain").textContent,/undefined|NaN/);
        assert.equal(d.querySelectorAll("img[onerror],script:not([src])").length,0);
        assert.equal(d.documentElement.lang,language==="jp"?"ja":language);
        if(language!=="ru") assert.doesNotMatch(d.querySelector("#resultsTitle").textContent,/[А-Яа-я]/);
    }
});
test("maintenance clears an already loaded map on return to the tab", async t=>{
    const {w,d,start} = fixture(t); start();
    w.fetch = async()=>({ok:false,status:503,json:async()=>({error:{code:"SITE_PRIVATE"}})});
    w.dispatchEvent(new w.Event("pageshow"));
    await new Promise(setImmediate);
    assert.equal(d.querySelector("#mapMain").hidden,true);
    assert.equal(d.querySelector("#mapSessionNotice").hidden,false);
});
test("map sources are local and presentation respects reduced motion and mobile layout", async()=>{
    const geography = JSON.parse(await read("server/owner-map/assets/geography.json"));
    assert.equal(geography.features.length,6);
    assert.ok(geography.features.some(f=>f.properties.name==="Japan"));
    assert.doesNotMatch(html,/<script[^>]+https?:|\bonclick=/);
    assert.doesNotMatch(html,/\/owner\/map-assets|Черновик · только для тебя/);
    assert.match(html,/name="description"/);
    const css = await read("server/owner-map/assets/map.css");
    assert.match(css,/prefers-reduced-motion/); assert.match(css,/max-width: 720px/);
    assert.doesNotMatch(ui,/\.geolocation|tileLayer|\.innerHTML\s*=\s*location/);
});

test("public map does not require owner capability or sign-in, and retains filters after access check", async t=>{
    const {w,d,start} = fixture(t,"?teaching=both&field=it");
    const requests = [];
    w.fetch = async path=>{ requests.push(path); return {ok:true,status:200,json:async()=>({available:true})}; };
    start(); w.dispatchEvent(new w.Event("pageshow"));
    await new Promise(setImmediate);
    assert.ok(requests.includes("/api/map-access"));
    assert.ok(!requests.includes("/api/owner-tools"));
    assert.equal(d.querySelector("#mapMain").hidden,false);
    assert.equal(d.querySelectorAll('[data-teaching][aria-pressed="true"]').length,2);
    assert.equal(d.querySelector('#mapSessionNotice').hidden,true);
});

test("all mapped cities have local photos; new photographs retain their source, author and licence", async t=>{
    const {w,d,M,start} = fixture(t); start();
    assert.equal(d.querySelectorAll(".om-city-row img").length,17);
    assert.equal(d.querySelectorAll(".om-city-illustration").length,0);
    assert.equal(d.querySelectorAll("#photoCredits li").length,11);
    for (const city of M.cities) {
        const photo = w.JSGMapPhotos[city.id];
        const file = photo ? `server/owner-map/assets/cities/${city.id}.jpg` : `assets/images/travel/${city.id}-card.webp`;
        const bytes = await readFile(new URL(`../${file}`,import.meta.url));
        assert.ok(bytes.length>1000,city.id);
        if (photo) {
            assert.match(photo.source,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
            assert.match(photo.licenseUrl,/^https:\/\/creativecommons\.org\//);
            assert.ok(photo.author.length>0); assert.equal(bytes[0],255); assert.equal(bytes[1],216);
        }
    }
    d.querySelector('[data-city="nagano"]').click();
    assert.match(d.querySelector(".om-city-photo img").src,/cities\/nagano\.jpg$/);
    assert.match(d.querySelector(".om-photo-credit").textContent,/CC BY-SA/);
    assert.ok(d.querySelector('.om-photo-credit a[href^="https://commons.wikimedia.org/"]'));
});

test("fixed results action reflects filters, focuses results and keeps native form reset working", t=>{
    const {d,start} = fixture(t); start();
    assert.equal(d.querySelector("#filterResultCount").textContent,"17");
    d.querySelector('[data-path="language-university"]').click();
    assert.equal(d.querySelector("#filterResultCount").textContent,"8");
    d.querySelector("#applyMobileFilters").click();
    assert.equal(d.activeElement.id,"resultsTitle");
    d.querySelector('#mapForm button[type="reset"]').click();
    assert.equal(d.querySelector("#filterResultCount").textContent,"17");
    assert.equal(d.querySelector("#filtersPanel").open,true);
});
