import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { createContext, runInContext } from "node:vm";
const root = createContext();
for (const name of ["guide-catalog", "institution-data", "college-data", "school-fees", "school-profiles", "tuition-estimate", "study-plan", "route-budget"]) runInContext(await readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8"), root);
const model = root.JSGRouteBudget;
const school = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s => s.id === "language-0");
const state = { school: school.id, city: "Tokyo", tuition: 1600000, feeMode: "manual", months: 24, start: "2028-01", rent: 57000, living: 64000, flight: 100000, setup: 200000, reserve: 15, funds: 1500000, budgetOptions: { startupMonths: 3 } };

test("language budgets do not calculate an unsupported 3–6 year language stage", () => {
    for (const months of [36,48,60,72]) assert.equal(model.calculate({ ...state, months }, school), null);
    assert.ok(model.calculate(state, school));
});

test("startup is a subset, tuition and one-off costs are charged once", () => {
    const budget = model.calculate(state, school);
    assert.equal(budget.total, 5524600);
    assert.equal(budget.startup, 2602450);
    assert.equal(budget.startupMonths, 3);
    assert.ok(budget.startup < budget.total);
    assert.equal(budget.complete, true);
    const six = model.calculate({ ...state, budgetOptions: { startupMonths: 6 } }, school);
    assert.equal(six.total, budget.total);
    assert.equal(six.startup - budget.startup, 417450);
});

test("missing funds do not make known costs incomplete; unknown costs never display as zero", () => {
    const budget = model.calculate({ ...state, funds: null }, school);
    assert.equal(budget.complete, true); assert.equal(budget.gap, null);
    const partial = model.calculate({ ...state, rent: null, flight: null, setup: null }, school);
    assert.equal(partial.complete, false); assert.equal(partial.monthly, null); assert.equal(partial.gap, null);
    assert.equal(partial.lines.find(row => row.key === "rent").high, null);
    assert.deepEqual(Array.from(partial.missing), ["rent", "flight", "setup"]);
    assert.equal(model.calculate({ ...state, rent: 0, flight: 0, setup: 0 }, school).complete, true);
});

test("monthly categories replace the aggregate; zero and unknown survive normalization", () => {
    const parts = { ...model.defaults, transport: 0 };
    const budget = model.calculate({ ...state, living: 99999, budgetOptions: { livingParts: parts } }, school);
    assert.equal(budget.monthly, 117000);
    assert.equal(budget.lines.some(line => line.key === "living"), false);
    const partial = model.calculate({ ...state, budgetOptions: { livingParts: { ...parts, health: "" } } }, school);
    assert.equal(partial.complete, false); assert.equal(partial.monthly, null);
    assert.equal(model.normalize({ livingParts: parts }).livingParts.transport, 0);
    assert.equal(Object.values(model.defaults).reduce((sum, n) => sum + n), 64000);
});

test("reference prices remain estimates and unknown extra fees keep the total partial", () => {
    const budget = model.calculate({ ...state, tuition: null, feeMode: "official", months: 12 }, school);
    assert.equal(budget.tuition.status, "reference");
    assert.ok(budget.totalLow < budget.total);
    assert.equal(budget.complete, false);
    assert.ok(budget.missing.includes("extras"));
    const confirmedExtras = model.calculate({ ...state, tuition: null, feeMode: "official", months: 12, budgetOptions: { extras: 0 } }, school);
    assert.equal(confirmedExtras.complete, true);
    assert.equal(confirmedExtras.tuition.status, "reference");
});

test("first-year college fees are never expanded into a multi-year price", () => {
    const college = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s => s.name === "Kyoto Computer Gakuin — KCG");
    assert.ok(college);
    const budget = model.calculate({ ...state, tuition: null, city: "Kyoto", feeMode: "official", school: college.id }, college);
    assert.equal(budget.tuition.status, "unknown"); assert.ok(budget.missing.includes("tuition"));
});

test("Minsai national health insurance is not counted twice", () => {
    const minsai = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s => s.name === "Kyoto Minsai Japanese Language School");
    const budget = model.calculate({ ...state, city: "Kyoto", tuition: null, feeMode: "official", months: 12 }, minsai);
    assert.equal(budget.tuition.high, 969000);
    assert.equal(budget.tuition.insurance, true);
    assert.equal(budget.monthly, 121000);
});

test("normalization round-trips custom settings and rejects invalid values", () => {
    const input = { version: 1, startupMonths: 6, extras: 0, livingParts: { ...model.defaults, food: 41000 } };
    const normalized = model.normalize(JSON.parse(JSON.stringify(input)));
    assert.equal(normalized.extras, 0); assert.equal(normalized.startupMonths, 6); assert.equal(normalized.livingParts.food, 41000);
    assert.equal(model.normalize({ extras: -3, startupMonths: 900 }).extras, null);
    assert.equal(model.normalize({ startupMonths: 900 }).startupMonths, 3);
    assert.equal(model.calculate({ ...state, months: 13 }, school), null);
});
