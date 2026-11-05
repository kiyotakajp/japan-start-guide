import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { createContext, runInContext } from "node:vm";
import { JSDOM } from "jsdom";
import {browserFixtures} from './helpers/browser-fixtures.js';
const pages=browserFixtures(),languageSource=await readFile(new URL('../dist/client/assets/route-languages.js',import.meta.url),'utf8');
const names = ["guide-catalog", "institution-data", "college-data", "school-fees", "school-profiles", "tuition-estimate", "housing-data", "study-plan", "route-budget", "study-continuation", "route-affordability"];
const scripts = await Promise.all(names.map(name => readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8")));
const root = createContext(); scripts.forEach(source => runInContext(source, root));
const model = root.JSGRouteAffordability.model;
const schools = root.JSGStudyPlan.schools(root.JSGGuideCatalog);
const school = schools.find(s => s.name === "ISI Japanese Language School");
const state = { school: school.id, confirmed: true, city: "Tokyo", months: 12, start: "2028-04", housing: "apartment", tuition: 2000000, feeMode: "manual", rent: 100000, living: 64000, flight: 100000, setup: 200000, funds: 1000000, reserve: 15, budgetOptions: { extras: 0, startupMonths: 3 } };
const now = new Date(2026, 8, 24);
test("undated budgets never offer a fabricated later departure or monthly savings pace", () => {
    const result = model({ ...state, start: "" }, now);
    assert.ok(result);
    assert.ok(result.candidates.every(item => item.kind !== "later" && item.next.start === ""));
});

test("suggestions do not mutate the plan and keep its institution type, duration, funds and reserve", () => {
    const before = JSON.stringify(state), result = model(state, now);
    assert.equal(JSON.stringify(state), before);
    assert.deepEqual(Array.from(result.candidates, item => item.kind), ["same", "city", "later"]);
    for (const item of result.candidates) {
        assert.equal(item.next.months, state.months);
        assert.equal(item.next.funds, state.funds);
        assert.equal(item.next.reserve, state.reserve);
        assert.equal(item.next.living, state.living);
        assert.equal(schools.find(s => s.id === item.next.school).type, "language");
        assert.ok(root.JSGStudyPlan.cities(schools.find(s => s.id === item.next.school)).includes(item.next.city));
        assert.ok(item.low > 0 && item.high >= item.low);
        assert.equal(item.low, item.before.low - item.after.high);
    }
});
test("city comparison names regional rent and clears tied quotes rather than manufacturing free costs", () => {
    const second = { enabled: true, school: "university-0", transition: 90000 };
    const source = { ...state, continuation: second };
    const item = model(source, now).candidates.find(item => item.kind === "city");
    assert.ok(item.statistic.url.startsWith("https://www.studyinjapan.go.jp/"));
    assert.equal(item.statistic.year, 2023);
    assert.equal(item.next.rent, item.statistic.amount);
    assert.equal(item.next.housing, "other");
    assert.equal(item.next.setup, null); assert.equal(item.next.flight, null); assert.equal(item.next.budgetOptions.extras, null);
    assert.equal(item.next.continuation.transition, null); assert.equal(second.transition, 90000);
    const budget = root.JSGRouteBudget.calculate(item.next, schools.find(s => s.id === item.next.school), now);
    assert.equal(budget.complete, false); assert.ok(budget.missing.includes("flight"));
    assert.equal(model(source, now).candidates.some(item => item.kind === "later"), false);
});
test("missing fees or rent do not become zero savings and later departure requires a complete budget", () => {
    for (const edit of [{ funds: null }, { flight: null }, { funds: 99999999 }, { start: "2025-01" }]) assert.equal(model({ ...state, ...edit }, now).candidates.some(x => x.kind === "later"), false);
    const unknownRent = model({ ...state, rent: null }, now);
    assert.equal(unknownRent.candidates.some(x => x.kind === "city" || x.metric === "rent"), false);
    const unknownFees = model({ ...state, months: 36, tuition: null, feeMode: "official" }, now);
    assert.equal(unknownFees.candidates.some(x => x.metric === "tuition" || x.metric === "combined"), false);
    assert.equal(model({ ...state, confirmed: false }, now).ready, false);
    assert.equal(model({ ...state, school: "missing" }, now).ready, false);
    assert.equal(model(null, now).ready, false);
});
test("later departure lowers saving pace, not the budget, and keeps the intake month", () => {
    const item = model(state, now).candidates.find(x => x.kind === "later");
    const budget = root.JSGRouteBudget.calculate(state, school, now);
    assert.equal(item.next.start, "2029-04");
    assert.equal(item.after.high, Math.ceil(budget.gap / (budget.monthsLeft + 12)));
    assert.equal(item.next.setup, state.setup); assert.equal(item.next.rent, state.rent);
    assert.equal(item.next.budgetOptions.extras, null);
});
test("changing school does not inherit another school's dorm price; housing uses upper-bound applicable examples", () => {
    const schoolChoice = model({ ...state, housing: "dorm", rent: 1000 }, now).candidates.find(x => x.kind === "same");
    assert.equal(schoolChoice.change, "school"); assert.equal(schoolChoice.next.rent, null);
    const housing = model({ ...state, tuition: 1, rent: 150000 }, now).candidates.find(x => x.kind === "same");
    assert.equal(housing.change, "housing"); assert.equal(housing.next.rent, housing.housingExample.high);
    assert.ok(housing.next.housingReference); assert.equal(housing.next.setup, null);
    assert.ok(housing.housingExample.applicable);
});
test("review is explicit, cancellable, localized, stale-safe, and preserves the original on open", t => {
    for (const language of ["ru", "en", "jp"]) {
        const dom = pages.track(new JSDOM('<body></body>', { runScripts: "outside-only" })); t.after(() => dom.window.close());
        const w = dom.window, d = w.document; w.HTMLElement.prototype.scrollIntoView = () => {};
        runInContext(languageSource,dom.getInternalVMContext());scripts.forEach(source => runInContext(source, dom.getInternalVMContext()));
        let current = structuredClone(state), writes = 0;
        const mounted = w.JSGRouteAffordability.mount(() => current, language, next => { writes++; current = next; }); d.body.append(mounted.section);
        mounted.update(); assert.equal(d.querySelector('.afford-panel').hidden, true);
        const original = JSON.stringify(current);
        d.querySelector('.afford-toggle').click(); assert.equal(writes, 0); assert.equal(JSON.stringify(current), original);
        if (language !== "ru") assert.doesNotMatch(mounted.section.textContent, /[А-Яа-яЁё]/);
        const button = d.querySelector('.afford-review'); button.click(); assert.ok(d.querySelector('.afford-confirm')); assert.equal(writes, 0);
        d.querySelector('.afford-confirm').dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape',bubbles:true}));
        assert.equal(d.querySelector('.afford-confirm'), null); assert.equal(d.activeElement, button);
        button.click(); current.rent = 0; d.querySelector('.afford-confirm .btn-primary').click(); assert.equal(writes, 0);
        current = structuredClone(state); mounted.update(); d.querySelector('.afford-review').click(); d.querySelector('.afford-confirm .btn-primary').click(); assert.equal(writes, 1);
    }
});
