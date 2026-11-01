import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { createContext, runInContext } from "node:vm";

const context = createContext();
for (const file of ["guide-catalog", "route-matcher", "study-plan"]) {
    runInContext(await readFile(new URL(`../assets/js/${file}.js`, import.meta.url), "utf8"), context);
}
const model = context.JSGStudyPlan;
const answers = { goal: "study", city: "tokyo", japanese: "n3", budget: 1500000, targetDate: "2028-01" };
const base = { school: "language-0", city: "Tokyo", months: 24, start: "2028-01", housing: "dorm", tuition: 1600000, rent: 57000, living: 64000, flight: 100000, setup: 200000, funds: 1500000, reserve: 15 };
const now = new Date(2027, 0, 15);

test("full-course tuition is charged once; rent and living multiply by months without double counting", () => {
    const result = model.calculate(base, now);
    assert.equal(result.complete, true);
    assert.equal(result.monthly, 121000);
    assert.equal(result.rentTotal, 1368000);
    assert.equal(result.livingTotal, 1536000);
    assert.equal(result.subtotal, 4804000);
    assert.equal(result.contingency, 720600);
    assert.equal(result.total, 5524600);
    assert.equal(result.gap, 4024600);
    assert.equal(result.monthlySavings, 335384);
    assert.equal(result.end, "2030-01");
});

test("an undated plan calculates costs without inventing a finish or savings deadline", () => {
    const undated = model.calculate({ ...base, start: "" }, now);
    assert.equal(undated.total, model.calculate(base, now).total);
    assert.equal(undated.dateKnown, false);
    for (const key of ["end", "monthsLeft", "monthlySavings"]) assert.equal(undated[key], null);
    assert.equal(model.normalize({ ...base, start: "" }, answers, context.JSGGuideCatalog).start, "");
    assert.equal(model.normalize(null, { ...answers, targetDate: "" }, context.JSGGuideCatalog).start, "");
    assert.equal(model.normalize(null, answers, context.JSGGuideCatalog).start, answers.targetDate);
});

test("unknown quotes are never treated as a complete zero-cost plan", () => {
    const result = model.calculate({ ...base, tuition: null, flight: null, setup: null }, now);
    assert.equal(result.complete, false);
    assert.deepEqual(Array.from(result.missing), ["tuition", "flight", "setup"]);
    assert.equal(model.calculate({ ...base, tuition: 0, flight: 0, setup: 0 }, now).complete, true);
    for (const bad of [-1, Infinity, NaN, 100000001, 1.5, "<script>"]) {
        assert.equal(model.calculate({ ...base, tuition: bad }, now).complete, false);
    }
});

test("longer stays affect living costs, not a previously entered full-course quote", () => {
    const first = model.calculate({ ...base, months: 12, reserve: 0 }, now);
    const second = model.calculate({ ...base, reserve: 0 }, now);
    assert.equal(second.total - first.total, 121000 * 12);
    assert.equal(model.calculate({ ...base, school: "university-0", months: 72 }, now).end, "2034-01");
    assert.equal(model.calculate({ ...base, months: 72 }, now), null);
});

test("invalid dates, durations and contingency cannot produce misleading totals", () => {
    for (const change of [{ months: 0 }, { months: -1 }, { months: 13 }, { start: "2028-13" }, { start: "oops" }, { reserve: -1 }, { reserve: 101 }, { reserve: null }]) {
        assert.equal(model.calculate({ ...base, ...change }, now), null);
    }
    assert.equal(model.calculate({ ...base, start: "2026-01" }, now).monthlySavings, null);
    assert.equal(model.calculate({ ...base, funds: 10000000 }, now).gap, 0);
});

test("normalization resolves source-controlled schools and cities and does not reuse a stale quote", () => {
    const initial = model.normalize(null, answers, context.JSGGuideCatalog);
    assert.equal(initial.tuition, null);
    assert.equal(initial.living, 64000);
    assert.equal(initial.funds, answers.budget);
    const forged = model.normalize({ ...base, school: "invalid", city: "<img src=x>", tuition: 100 }, answers, context.JSGGuideCatalog);
    assert.notEqual(forged.city, "<img src=x>");
    assert.equal(forged.tuition, null);
    const restored = model.normalize(base, answers, context.JSGGuideCatalog);
    assert.equal(restored.tuition, base.tuition);
    assert.equal(restored.months, 24);
    assert.equal(restored.city, "Tokyo");
    assert.deepEqual(Array.from(model.cities({ city: "Tokyo / Shinjuku / Online" })), ["Tokyo"]);
});

test("language stages are capped at 24 months without silently rewriting older plans", () => {
    assert.deepEqual(Array.from(model.durationOptions({ type: 'language' })), [6,12,15,18,21,24]);
    for (const months of [36,48,60,72]) {
        const restored = model.normalize({ ...base, months }, answers, context.JSGGuideCatalog);
        assert.equal(restored.months, months);
        assert.equal(model.validDuration(restored), false);
        assert.equal(model.calculate(restored, now), null);
        for (const type of ['college','university']) {
            assert.equal(model.validDuration({ ...restored, school: `${type}-0` }), true);
            assert.ok(model.calculate({ ...restored, school: `${type}-0` }, now));
        }
    }
    assert.equal(model.validDuration(base), true);
});
