import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";

const sources = await Promise.all(["guide-catalog", "housing-data", "housing-guide"].map(name => readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8")));
const renderer = await readFile(new URL('../dist/client/assets/route-languages.js',import.meta.url),'utf8');
function fixture(t, context = {}, now = "2026-09-13T12:00:00Z") {
    const dom = new JSDOM("<main id='housing'></main>", { url: "https://guide.example", runScripts: "outside-only" });
    let controller;
    t.after(() => { try { controller?.retire(); } finally { dom.window.close(); } });
    const w = dom.window, host = w.document.getElementById("housing"), calls = [];
    w.Date.now = () => Date.parse(now);
    w.eval(renderer);
    sources.forEach(source => w.eval(source));
    controller = w.JSGHousingGuide.mount(host, { language: "ru", city: "Kyoto", months: 12, housing: "apartment", rent: 40000, onApply: value => calls.push(value), ...context });
    return { w, host, controller, calls, data: w.JSGHousingData };
}
test("housing statistics keep regions separate and prices never leak into another city or school", t => {
    const {data} = fixture(t);
    assert.equal(data.get("kyoto").statistic.amount,40000);
    assert.equal(data.get("Fukuoka").statistic.amount,29000);
    assert.equal(data.get("Okinawa").statistic,null);
    assert.equal(data.get("Kyoto / Tokyo").examples.length,0);
    assert.equal(data.get("constructor").examples.length,0);
    assert.equal(data.get("Kyoto").examples.find(x=>x.type==="dorm").applicable,false);
    assert.equal(data.get("Kyoto","ISI Japanese Language School").examples.find(x=>x.type==="dorm").applicable,true);
    for(const city of data.cities) for(const example of data.get(city).examples) {
        assert.equal(example.city,city); assert.match(example.url,/^https:\/\//); assert.equal(example.checked,"2026-09-13");
        assert.ok(example.low>0); assert.ok(example.high===null || example.high>=example.low);
    }
});
test("housing calculator includes first month and deposit exactly once and never treats unknown costs as zero", t => {
    const {data} = fixture(t);
    const result=data.calculate({months:12,rent:50000,utilities:8000,management:0,fees:90000,deposit:50000});
    assert.equal(result.monthly,58000); assert.equal(result.total,836000); assert.equal(result.upfront,198000);
    assert.equal(data.calculate({months:12,rent:50000,utilities:8000,management:5000,fees:90000,deposit:50000}).total,896000);
    const partial=data.calculate({months:12,rent:50000,utilities:"",fees:"",deposit:""});
    assert.equal(partial.complete,false); assert.equal(partial.total,null); assert.equal(partial.subtotal,600000); assert.equal(partial.upfront,null);
    assert.equal(data.calculate({months:0}),null); assert.equal(data.calculate({months:1.5}),null); assert.equal(data.calculate({months:73}),null);
    assert.equal(data.money(-1),null); assert.equal(data.money(""),null); assert.equal(data.money("1.2"),null); assert.equal(data.money(0),0);
});
test("rent requires explicit confirmation, never changes other costs, and cancels cleanly", t => {
    const {host,calls,w}=fixture(t);
    assert.equal(calls.length,0);
    host.querySelector("[data-housing-apply]").click(); assert.equal(calls.length,0);
    assert.equal(host.querySelector(".housing-confirm").hidden,false);
    host.querySelectorAll(".housing-confirm button")[1].click(); assert.equal(calls.length,0);
    host.querySelector("[data-housing-apply]").click(); host.querySelector(".housing-confirm button").click();
    assert.equal(calls.length,1); assert.equal(calls[0].rent,68800); assert.equal(calls[0].housing,"apartment");
    assert.equal("utilities" in calls[0],false); assert.equal("setup" in calls[0],false);
    const rent=host.querySelector('[data-housing-input="rent"]'); rent.value="-1"; rent.dispatchEvent(new w.Event("input"));
    host.querySelector("[data-housing-apply]").click(); assert.equal(calls.length,1); assert.equal(host.querySelector(".housing-confirm").hidden,true);
});
test("city and period updates clear old examples and stale drafts, while language copy stays complete", t => {
    for(const language of ["ru","en","jp"]) {
        const {host,controller,w}=fixture(t,{language});
        const rent=host.querySelector('[data-housing-input="rent"]'); rent.value="123"; rent.dispatchEvent(new w.Event("input"));
        controller.update({city:"Fukuoka",months:24});
        assert.equal(host.querySelector('[data-housing-input="rent"]').value,"76500");
        assert.equal(host.querySelector('[data-housing-input="months"]').value,"24");
        assert.doesNotMatch(host.textContent,/NaN|undefined/);
        if(language!=="ru")assert.doesNotMatch(host.textContent,/[А-Яа-яЁё]/);
        for(const a of host.querySelectorAll('a[target="_blank"]'))assert.equal(a.rel,"noopener noreferrer");
    }
});
test("school starting rates are not silently used for another school; travel is separate", t => {
    const {host,calls}=fixture(t,{housing:"dorm",school:{name:"Kyoto Minsai",url:"https://school.example"}});
    assert.equal(host.querySelector('[data-housing-input="rent"]').value,"");
    host.querySelector("[data-housing-apply]").click(); assert.equal(calls.length,0);
    const travel=fixture(t,{travel:true}); assert.equal(travel.host.querySelector(".housing-types"),null);
    assert.match(travel.host.querySelector("a").href,/travel.html#tripBudgetCalculator$/);
});
test("saved housing references use catalogue IDs and cannot smuggle URLs or survive city or rent changes", t => {
    const {data}=fixture(t), value={id:"kyoto-apartment",rent:68800,url:"javascript:alert(1)"};
    assert.equal(data.reference(value,{city:"Tokyo",housing:"apartment",rent:68800}),null);
    assert.equal(data.reference(value,{city:"Kyoto",housing:"apartment",rent:1}),null);
    const ref=data.reference(value,{city:"Kyoto",housing:"apartment",rent:68800});
    assert.equal(ref.id,"kyoto-apartment"); assert.equal("url" in ref,false);
});

test("browsing another city cannot apply its rent to an unsupported route city", t => {
    const {host,w,calls}=fixture(t,{city:"Tsukuba"});
    const city=host.querySelector("[data-housing-city]");
    city.value="Kyoto"; city.dispatchEvent(new w.Event("change"));
    assert.ok(host.querySelector(".housing-example"));
    assert.equal(host.querySelector("[data-housing-apply]"),null);
    assert.equal(calls.length,0);
});

test("old snapshots warn and require a manually rechecked rent instead of automatic prefill", t => {
    const {host,calls}=fixture(t,{},"2027-01-01T12:00:00Z");
    assert.match(host.querySelector(".housing-warning").textContent,/90 дней/);
    assert.equal(host.querySelector('[data-housing-input="rent"]').value,"");
    host.querySelector("[data-housing-apply]").click();
    assert.equal(calls.length,0);
    assert.equal(host.querySelector(".housing-confirm").hidden,true);
});

test("apartment planning separates rent, setup and deposit and scales only monthly charges with duration", t => {
    const {data}=fixture(t), plan=data.planning({type:"apartment",rent:60000,city:"Kyoto"});
    assert.deepEqual([plan.costs.utilities.low,plan.costs.utilities.high],[12000,18000]);
    assert.deepEqual([plan.costs.management.low,plan.costs.management.high],[3000,6000]);
    assert.deepEqual([plan.costs.fees.low,plan.costs.fees.high],[231000,326000]);
    assert.deepEqual([plan.costs.deposit.low,plan.costs.deposit.high],[60000,120000]);
    const a=data.planningTotal(plan,12), b=data.planningTotal(plan,24);
    assert.equal(a.monthly.low,75000); assert.equal(a.monthly.high,84000);
    assert.equal(a.upfront.low,366000); assert.equal(a.total.low,1191000);
    assert.equal(b.total.low-a.total.low,12*a.monthly.low);
    assert.equal(b.upfront.low,a.upfront.low);
    assert.equal(data.planningTotal(plan,0),null);
    assert.equal(data.planningTotal(data.planning({type:"apartment",rent:""}),12),null);
    assert.equal(data.planningTotal(data.planning({type:"apartment",rent:-1}),12),null);
    assert.equal(data.planning({type:"travel",rent:60000}),null);
});

test("planning inputs fill only blanks, stay estimates, and never write to a route without confirmation", t => {
    const {host,w,calls}=fixture(t);
    const utilities=host.querySelector('[data-housing-input="utilities"]');
    utilities.value="7777"; utilities.dispatchEvent(new w.Event("input"));
    assert.ok(host.querySelector(".housing-plan-summary"));
    host.querySelector('[data-housing-fill]').click();
    assert.equal(utilities.value,"7777");
    assert.equal(host.querySelector('[data-housing-input="management"]').value,"5160");
    assert.equal(host.querySelector('[data-housing-input="fees"]').value,"303580");
    assert.equal(host.querySelector('[data-housing-input="deposit"]').value,"103200");
    assert.equal(calls.length,0);
    assert.match(host.querySelector('.housing-totals').textContent,/Ориентир|≈/);
    host.querySelector('[data-housing-apply]').click();
    assert.equal(calls.length,0);
    host.querySelector('.housing-confirm button').click();
    assert.equal(calls.length,1); assert.equal('fees' in calls[0],false);
    const rent=host.querySelector('[data-housing-input="rent"]');
    rent.value="50000"; rent.dispatchEvent(new w.Event("input"));
    assert.match(host.querySelector('[data-housing-cost="management"]').textContent,/2\s*500/);
    assert.equal(host.querySelector('[data-housing-input="management"]').value,"5160");
});

test("all planning scenarios translate, shared bundles are not doubled, and other-school dorms still need rent", t => {
    for(const language of ["ru","en","jp"]) for(const housing of ["apartment","share","dorm"]) {
        const {host,calls}=fixture(t,{language,housing,school:{name:"Kyoto Minsai"}});
        assert.equal(host.querySelectorAll('[data-housing-cost]').length,4);
        if(language!=="ru")assert.doesNotMatch(host.textContent,/[А-Яа-яЁё]/);
        assert.doesNotMatch(host.textContent,/undefined|NaN/);
        host.querySelector('[data-housing-fill]').click();
        assert.equal(calls.length,0);
        if(housing==="share") {
            assert.equal(host.querySelector('[data-housing-input="utilities"]').value,"13000");
            assert.equal(host.querySelector('[data-housing-input="management"]').value,"0");
            assert.equal(host.querySelector('[data-housing-input="fees"]').value,"51000");
            assert.equal(host.querySelector('[data-housing-input="deposit"]').value,"0");
        }
        if(housing==="dorm") {
            assert.equal(host.querySelector('[data-housing-input="rent"]').value,"");
            assert.equal(host.querySelector('.housing-plan-summary'),null);
        }
    }
});
