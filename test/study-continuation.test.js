import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { createContext, runInContext } from "node:vm";
const root = createContext();
for (const name of ["guide-catalog", "institution-data", "college-data", "school-fees", "school-profiles", "tuition-estimate", "study-plan", "route-budget", "study-continuation"]) runInContext(await readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8"), root);
const model = root.JSGStudyContinuation;
const next = { enabled: true, type: "college", city: "Kyoto", school: "college-0", months: 24, start: "2029-04", fullTuition: 2600000, laterAnnual: null, rent: 41000, living: 64000, transition: 100000 };
const first = { confirmed: true, school: "language-5", city: "Kyoto", months: 12, start: "2028-04", feeMode: "manual", tuition: 800000, rent: 41000, living: 64000, flight: 80000, setup: 100000, reserve: 15, funds: 500000, continuation: next };
test("whole path adds two separate periods and charges the initial flight only once", () => {
    const budget = model.calculate(first);
    assert.equal(budget.status, "ready"); assert.equal(budget.complete, true);
    assert.equal(budget.gapMonths, 0); assert.equal(budget.gapCost, 0); assert.equal(budget.end, "2031-04");
    assert.equal(budget.firstBudget.total, 2576000);
    assert.equal(budget.second, 6003000);
    assert.equal(budget.total, 8579000); assert.equal(budget.gap, 8079000);
});
test("undated first stages keep their estimate without inventing a continuation gap", () => {
    const budget = model.calculate({ ...first, start: "" });
    assert.equal(budget.status, "dates");
    assert.equal(budget.complete, false);
    assert.equal(budget.total, null);
    assert.equal(budget.firstBudget.total, model.calculate(first).firstBudget.total);
    assert.equal(budget.firstBudget.end, null);
    assert.equal(budget.gapMonths, undefined);
    assert.equal(model.suggestedStart({ ...first, start: "" }), "");
});

test("January finish to April adds exactly three months of living costs and reserve", () => {
    const budget = model.calculate({ ...first, start: "2028-01" });
    assert.equal(budget.gapMonths, 3); assert.equal(budget.gapCost, 362250);
    assert.equal(budget.total, 8941250);
    assert.equal(model.suggestedStart({ ...first, start: "2028-05" }), "2030-04");
});
test("overlap and incomplete second selections cannot produce a full total", () => {
    const overlap = model.calculate({ ...first, continuation: { ...next, start: "2029-01" } });
    assert.equal(overlap.status, "overlap"); assert.equal(overlap.total, null); assert.equal(overlap.complete, false);
    assert.equal(model.calculate({ ...first, continuation: { ...next, school: "" } }).status, "choose");
    assert.equal(model.calculate({ ...first, continuation: { ...next, enabled: false } }), null);
    assert.equal(model.calculate({ ...first, confirmed: false }), null);
});
test("reference first-year fees are not silently multiplied, and explicit later-year budgets are labelled hypothetical", () => {
    const partial = model.calculate({ ...first, continuation: { ...next, fullTuition: null } });
    assert.equal(partial.tuitionHigh, 1530000); assert.equal(partial.complete, false); assert.ok(partial.missing.includes("later"));
    const scenario = model.calculate({ ...first, continuation: { ...next, fullTuition: null, laterAnnual: 1200000 } });
    assert.equal(scenario.tuitionHigh, 2730000); assert.equal(scenario.complete, true); assert.equal(scenario.hypothetical, true);
    const manual = model.calculate({ ...first, continuation: { ...next, laterAnnual: 99000000 } });
    assert.equal(manual.tuitionHigh, 2600000); assert.equal(manual.hypothetical, false);
});
test("unknown costs remain missing, valid zero costs work, and saved totals are ignored", () => {
    const partial = model.calculate({ ...first, rent: null, continuation: { ...next, transition: null, total: 1 } });
    assert.equal(partial.complete, false); assert.equal(partial.gap, null); assert.notEqual(partial.total, 1);
    assert.ok(partial.missing.includes("transition"));
    assert.equal(model.calculate({ ...first, continuation: { ...next, transition: 0 } }).complete, true);
    const unknownGap = model.calculate({ ...first, start: "2028-01", rent: null });
    assert.equal(unknownGap.gapCost, null); assert.equal(unknownGap.complete, false);
});
test("normalization validates city/type identity and clears stale tuition while retaining explicit dates", () => {
    const stale = model.normalize({ ...next, city: "Tokyo" }, first);
    assert.equal(stale.school, ""); assert.equal(stale.fullTuition, null); assert.equal(stale.start, next.start);
    const initial = model.normalize(null, first, "university");
    assert.equal(initial.type, "university"); assert.equal(initial.months, 48); assert.equal(initial.rent, 41000);
    const json = JSON.parse(JSON.stringify(model.normalize(next, first)));
    assert.equal(json.fullTuition, next.fullTuition);
    assert.equal(model.calculate({ ...first, continuation: { ...next, start: "2099-04", months: 72 } }).status, "invalid");
});
