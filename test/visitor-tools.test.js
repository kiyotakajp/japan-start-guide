import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { createExchangeService, validateExchangeRows } from "../server/exchange-rates.js";
import { createApp } from "../server/app.js";
import request from "supertest";
import { measureFrontend } from "../scripts/frontend-budget.js";
const source = await readFile(new URL("../assets/js/visitor-tools.js", import.meta.url), "utf8");
const converterRuntime = await readFile(new URL('../dist/client/assets/route-languages.js', import.meta.url), 'utf8');
const time = Date.parse("2026-09-24T12:00:00Z");
const rows = [{ base: "JPY", quote: "RUB", rate: 0.5, date: "2026-09-23" }, { base: "JPY", quote: "USD", rate: 0.006, date: "2026-09-23" }];
const tick = () => new Promise(resolve => setTimeout(resolve, 20));
function fixture(t, fetcher) {
    const dom = new JSDOM('<html lang="ru"><body><main><p id="term">特定技能 и 専門学校</p><strong id="price">≈ ¥65,000–120,000</strong><strong id="dollars">100 USD</strong><select><option value="college">専門学校</option></select><textarea>特定技能</textarea><p class="planner-saved-note">特定技能</p></main></body></html>', { url: "https://guide.example/move.html", runScripts: "outside-only", pretendToBeVisual: true });
    const w = dom.window; w.fetch = fetcher || (async () => ({ ok: true, json: async () => ({ base: "JPY", rates: { RUB: rows[0], USD: rows[1] }, stale: false }) }));
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event("close")); };
    w.eval(converterRuntime); w.eval(source); t.after(() => { w.dispatchEvent(new w.PageTransitionEvent('pagehide', {persisted:false})); w.close(); }); return { w, d: w.document };
}
test("reference rates validate pair, date and finite positive values", () => {
    assert.equal(validateExchangeRows(rows, time).RUB.rate, 0.5);
    for (const edit of [{rate:0},{rate:Infinity},{rate:"0.5"},{date:"2026-02-31"},{date:"2020-01-01"},{date:"2027-01-01"},{base:"USD"},{quote:"BAD"}]) assert.throws(() => validateExchangeRows([{...rows[0],...edit}], time));
});
test("reference rates coalesce/cache requests, label stale fallback and back off failures", async () => {
    let now = time, calls = 0, fail = false;
    const get = createExchangeService({ now: () => now, fetcher: async (url, options) => { calls++; assert.match(url,/^https:\/\/api.frankfurter.dev\/v2\/rates\?base=JPY&quotes=/); assert.equal(options.redirect,"error"); if (fail) throw new Error(); return {ok:true,text:async()=>JSON.stringify(rows)}; } });
    const results = await Promise.all([get(),get(),get()]); assert.equal(calls,1); assert.equal(results[0].stale,false);
    now += 7*60*60_000; fail=true; assert.equal((await get()).stale,true); await get(); assert.equal(calls,2);
    now += 8*86_400_000; await assert.rejects(get());
    const unavailable=createExchangeService({now:()=>time,fetcher:async()=>{throw new Error();}}); await assert.rejects(unavailable());
});
test("yen parser never treats percentages, decimals, foreign money or bare numbers as yen", t => {
    const {w}=fixture(t); const parse=text=>JSON.stringify(w.JSGVisitorTools.parseYen(text));
    for (const [text, expected] of [["1 000 000 ¥",[1000000]],["¥65,000–120,000",[65000,120000]],["≈ ￥100,000 – ￥200,000",[100000,200000]],["0 JPY",[0]],["100,000円",[100000]]]) assert.equal(parse(text),JSON.stringify(expected));
    for(const text of ["100 USD","1234","5%","1,5 JPY","12万 円","¥100–50","-100 JPY","¥1e6","¥Infinity","¥100 rent","¥100 / month"]) assert.equal(parse(text),"null",text);
});
test("converter opens from a range, uses chosen currency, manual rates and preserves base money", async t => {
    const {w,d}=fixture(t); d.querySelector(".visitor-price").click(); await tick();
    assert.equal(d.querySelector('[name=yen]').value,"120000"); assert.equal(d.querySelector('.visitor-note').hidden,false);
    assert.match(d.querySelector('.visitor-result').textContent,/60/); assert.match(d.querySelector('#price').textContent,/¥65,000–120,000/);
    const select=d.querySelector('[name=currency]'); select.value="USD"; select.dispatchEvent(new w.Event("change")); assert.match(d.querySelector('.visitor-result').textContent,/720/);
    const manual=d.querySelector('.visitor-manual input'); manual.checked=true; manual.dispatchEvent(new w.Event("change"));
    const rate=d.querySelector('[name=rate]'); rate.value="0.01"; rate.dispatchEvent(new w.Event("input")); assert.match(d.querySelector('.visitor-result').textContent,/1.*200/);
    rate.value="0"; rate.dispatchEvent(new w.Event("input")); assert.equal(d.querySelector('.visitor-result').textContent,"—");
    assert.equal(d.querySelector('#dollars .visitor-price'),null);
});
test("unavailable rates never fabricate amounts and remain manually usable", async t => {
    const {w,d}=fixture(t,async()=>{throw new Error("offline");}); d.querySelector('.visitor-price').click(); await tick();
    assert.equal(d.querySelector('.visitor-result').textContent,"—"); assert.match(d.querySelector('.visitor-rate-status').textContent,/недоступен/);
    const check=d.querySelector('.visitor-manual input'); check.checked=true; check.dispatchEvent(new w.Event("change")); const rate=d.querySelector('[name=rate]'); rate.value="0.5"; rate.dispatchEvent(new w.Event("input")); assert.match(d.querySelector('.visitor-result').textContent,/60/);
});

test('explicit housing converter only accepts live enabled buttons within its owned root', async t => {
    const {w,d}=fixture(t),host=d.createElement('section'),button=d.createElement('button');
    host.dataset.housingCurrencyRoot='';host.append(button);d.querySelector('main').append(host);
    const open=text=>w.dispatchEvent(new w.CustomEvent('jsg:convert-yen',{detail:{text,trigger:button}}));
    open('145000 JPY');assert.equal(d.querySelector('#currencyConverter').open,true);assert.equal(d.querySelector('[name=yen]').value,'145000');
    d.querySelector('.visitor-close').click();button.disabled=true;open('200 JPY');assert.equal(d.querySelector('#currencyConverter').open,false);
    button.disabled=false;open('200 USD');assert.equal(d.querySelector('#currencyConverter').open,false);
    host.removeAttribute('data-housing-currency-root');open('200 JPY');assert.equal(d.querySelector('#currencyConverter').open,false);
    host.dataset.housingCurrencyRoot='';host.remove();open('200 JPY');assert.equal(d.querySelector('#currencyConverter').open,false);
    await tick();
});
test("pages have no utility banner while price conversion and readings remain available", async t => {
    const {w,d}=fixture(t);
    for(const language of ['ru','en','ja']) {
        d.documentElement.lang=language; w.dispatchEvent(new w.Event('languageChanged')); await tick();
        assert.equal(d.querySelector('.visitor-tools,.visitor-convert,.visitor-reading'),null);
        assert.equal(d.querySelector('main').firstElementChild.id,'term');
        const action=d.querySelector('.visitor-price'); action.click(); await tick();
        assert.equal(d.querySelector('.visitor-currency').open,true);
        d.querySelector('.visitor-close').click(); assert.equal(d.activeElement,action);
    }
});
test("formatted range markup receives one converter and updates without duplicate controls", async t => {
    const {d}=fixture(t); const price=d.querySelector('#price'); price.innerHTML='<span class="yen-range"><span class="yen-amount">¥100,000</span><span class="yen-separator">–</span><span class="yen-amount">¥200,000</span></span>'; await tick();
    assert.equal(price.querySelectorAll('.visitor-price').length,1); price.querySelector('.visitor-price').click(); assert.equal(d.querySelector('[name=yen]').value,'200000');
    d.querySelector('.visitor-close').click(); price.querySelectorAll('.yen-amount')[1].textContent='¥300,000'; await tick(); assert.equal(price.querySelectorAll('.visitor-price').length,1); assert.equal(price.querySelector('.visitor-price').dataset.amount,'300000');
});
test("romaji handles dynamic terms, language switches and excludes editable/private notes", async t => {
    const {w,d}=fixture(t); assert.match(d.querySelector('#term').textContent,/特定技能 \(tokutei ginō\)/); assert.match(d.querySelector('option').textContent,/senmon gakkō/); assert.equal(d.querySelector('option').value,"college");
    assert.equal(d.querySelector('textarea').value,"特定技能"); assert.equal(d.querySelector('.planner-saved-note').textContent,"特定技能");
    d.querySelector('#term').textContent="アルバイト"; await tick(); assert.equal(d.querySelector('#term').textContent,"アルバイト (arubaito)");
    d.documentElement.lang="ja"; w.dispatchEvent(new w.Event("languageChanged")); await tick(); assert.equal(d.querySelector('#term').textContent,"アルバイト");
    d.documentElement.lang="en"; w.dispatchEvent(new w.Event("languageChanged")); await tick(); assert.equal(d.querySelector('#term').textContent,"アルバイト (arubaito)");
    d.querySelector('#price').textContent="100000 ¥"; await tick(); assert.equal(d.querySelectorAll('#price .visitor-price').length,1); assert.equal(d.querySelector('#price .visitor-price').dataset.amount,"100000");
});
test("reading wrappers preserve text, keep short words intact and unwrap cleanly in Japanese", async t => {
    const {w,d}=fixture(t);
    const p=d.querySelector('#term');
    assert.equal(p.querySelectorAll('.visitor-term').length,2);
    assert.deepEqual([...p.querySelectorAll('.visitor-term-original')].map(e=>e.textContent),['特定技能','専門学校']);
    assert.equal(d.querySelector('option').children.length,0);
    for(const language of ['ja','en','ja','ru']) {
        d.documentElement.lang=language; w.dispatchEvent(new w.Event('languageChanged')); await tick();
        assert.equal(p.querySelectorAll('.visitor-term').length,language==='ja'?0:2);
        assert.equal(p.textContent,language==='ja'?'特定技能 и 専門学校':'特定技能 (tokutei ginō) и 専門学校 (senmon gakkō)');
    }
    p.textContent='国民健康保険'; await tick(); assert.equal(p.querySelectorAll('.visitor-term').length,1); assert.equal(p.textContent,'国民健康保険 (kokumin kenkō hoken)');
});
test("public guide navigation serves HTML directly without auth/DB or loading redirects", async () => {
    const database={query:()=>{throw new Error("Public pages must not need DB");}};
    const app=createApp({database,config:{isProduction:false,trustProxy:0},exchangeRates:async()=>({base:"JPY",rates:{RUB:rows[0]}})});
    for(const page of ["index","move","travel"]) {
        const response=await request(app).get(`/${page}.html`);
        assert.equal(response.status,200);
        assert.match(response.headers['content-type'],/text\/html/);
        assert.equal(response.headers.location,undefined);
        // The React homepage has no yen amounts/kanji requiring DOM enhancement;
        // it must not load the legacy MutationObserver alongside React.
        if(page === "index") {
            assert.match(response.text,/id="react-root"/);
            assert.match(response.text,/Подобрать личный маршрут/);
            assert.doesNotMatch(response.text,/visitor-tools.js/);
        } else if(page === "travel") {
            assert.match(response.text,/id="travelReactEntry"/);
            const {pages}=await measureFrontend();
            const code=(await Promise.all(pages.travel.files.map(file=>readFile(new URL('../dist/client/'+file,import.meta.url),'utf8')))).join('\n');
            assert.match(code,/JSGVisitorTools/); assert.match(code,/jsg:convert-yen/);
            assert.doesNotMatch(response.text,/src="[^\"]*visitor-tools\.js/);
        } else assert.match(response.text,/visitor-tools.js/);
        assert.doesNotMatch(response.text,/Please wait while we wake|Your service is starting/i);
    }
    const rate=await request(app).get('/api/exchange-rates'); assert.equal(rate.status,200); assert.equal(rate.body.rates.RUB.rate,0.5); assert.match(rate.headers['cache-control'],/no-store/);
    const failed=createApp({database,config:{isProduction:false,trustProxy:0},exchangeRates:async()=>{throw new Error("private upstream details");}}); const error=await request(failed).get('/api/exchange-rates'); assert.equal(error.status,503); assert.equal(error.body.error.code,"RATES_UNAVAILABLE"); assert.doesNotMatch(error.text,/private upstream/);
});
