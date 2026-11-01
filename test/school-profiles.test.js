import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { createContext, runInContext } from "node:vm";
const context = createContext();
for (const file of ["school-profiles", "study-plan", "school-compare"]) runInContext(await readFile(new URL(`../assets/js/${file}.js`, import.meta.url), "utf8"), context);
const profiles = context.JSGSchoolProfiles;
const name = "Kyoto Minsai Japanese Language School";

test("Kyoto profiles have localized campus-specific evidence, not generic group assertions", () => {
    for (const school of [name, "ISI Japanese Language School", "ARC Tokyo Japanese Language School"]) {
        const profile = profiles.get(school, "Kyoto");
        for (const key of ["summary", "requirements", "deadline", "housing"]) {
            assert.match(profile[key].source, /^https:\/\//);
            assert.equal(profile[key].checked, "2026-09-06");
            for (const language of ["ru", "en", "jp"]) assert.ok(profile[key].text[language].length > 10);
            for (const language of ["en", "jp"]) assert.doesNotMatch(profile[key].text[language], /[А-Яа-яЁё]/);
        }
        assert.equal(profiles.get(school, "Tokyo"), null);
    }
    assert.equal(profiles.get("Unknown School", "Kyoto"), null);
});

test("Minsai uses 2025 course totals, excludes NHI from tuition and never claims a current tariff", () => {
    for (const [months, start, total] of [[24,"2027-04",1779000],[21,"2027-07",1577850],[18,"2027-10",1377000],[15,"2028-01",1174350],[12,"2027-04",961500]]) {
        const quote = profiles.quote(name, { city: "Kyoto", months, start, feeOption: months === 12 ? "minsai-reference-advanced" : "minsai-reference-academic" });
        assert.equal(quote.status, "reference"); assert.equal(quote.total, total);
        assert.equal(quote.publishedTotal - quote.healthInsurance, total);
        assert.equal(quote.option.source.edition, "2025");
        assert.equal(quote.option.source.from, undefined); // do not invent applicability dates
    }
    assert.equal(profiles.quote(name, { city:"Tokyo", months:24, start:"2027-04", feeOption:"minsai-reference-academic" }).status, "unsupported");
    assert.equal(profiles.quote(name, { city:"Kyoto", months:12, start:"2027-01", feeOption:"minsai-reference-advanced" }).status, "schedule");
    assert.equal(profiles.quote(name, { city:"Kyoto", months:36, start:"2027-04", feeOption:"minsai-reference-academic" }).status, "schedule");
    assert.equal(profiles.quote(name, { city:"Kyoto", months:24, start:"bad", feeOption:"minsai-reference-academic" }).status, "date");
});

test("comparison budget is whole-stay, never counts unknown tuition as zero, and validates all assumptions", () => {
    const state = { city:"Kyoto", months:24, start:"2027-04" };
    const amounts = { rent:41000, living:64000, flight:100000, setup:150000, reserve:15 };
    const calculate = context.JSGSchoolCompare.estimate;
    assert.equal(calculate(state, amounts, { status:"available", total:1890000 }).budget.total, 5359000);
    assert.equal(calculate(state, amounts, { status:"reference", total:1779000 }).budget.total, 5231350);
    assert.equal(calculate(state, amounts, { status:"unsupported" }).budget, null);
    for (const [key, value] of [["flight",""],["rent",-1],["reserve",101],["setup",1.5],["living",100000001]]) {
        const result = calculate(state, { ...amounts, [key]:value }, { status:"available", total:1890000 });
        assert.equal(result.budget, null); assert.ok(result.missing.includes(key));
    }
    const zero = calculate(state, { rent:0,living:0,flight:0,setup:0,reserve:0 }, { status:"available",total:1890000 });
    assert.equal(zero.budget.total, 1890000);
});
