import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { runInContext } from "node:vm";

const files = ["guide-catalog", "institution-data", "school-fees", "school-profiles", "tuition-estimate", "route-matcher"];
const sources = await Promise.all(files.map(name => readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8")));
function fixture(t) {
    const dom = new JSDOM("<main></main>", { runScripts: "outside-only", url: "https://guide.example" });
    t.after(() => dom.window.close());
    for (const source of sources) runInContext(source, dom.getInternalVMContext());
    return dom.window;
}

test("all 17 language schools and 16 universities have trilingual sourced fee profiles; colleges unchanged", t => {
    const w = fixture(t), data = w.JSGInstitutionData;
    assert.equal(Object.keys(data.records).length, 33);
    for (const type of ["language", "university"]) for (const [index, school] of w.JSGGuideCatalog.study[type].institutions.entries()) {
        const record = data.get(school.name);
        assert.equal(record.id, `${type}-${index}`);
        assert.equal(record.source.checked, "2026-09-08");
        assert.match(record.source.url, /^https:\/\//);
        assert.ok(record.source.edition);
        assert.equal(data.get(school.name, "Made-up city"), null);
        for (const key of ["summary", "fees", "requirements", "deadline", "housing"]) {
            const field = record[key];
            if (!field) continue;
            assert.match(field.source, /^https:\/\//);
            for (const lang of ["ru", "en", "jp"]) {
                assert.ok(field.text[lang]?.length > 10, `${record.id} ${key} ${lang}`);
                if (lang !== "ru") assert.doesNotMatch(field.text[lang], /[А-Яа-яЁё]/);
            }
        }
        for (const row of record.prices) {
            assert.ok(Number.isSafeInteger(row.low) && row.low > 0 && row.high >= row.low);
            for (const lang of ["ru", "en", "jp"]) assert.ok(row.label[lang]);
        }
    }
    for (const school of w.JSGGuideCatalog.study.college.institutions) assert.equal(data.get(school.name), null);
});

test("reference course totals use documented durations, not weekly prices or other campuses", t => {
    const w = fixture(t), estimate = w.JSGTuitionEstimate.get;
    const school = index => w.JSGGuideCatalog.study.language.institutions[index].name;
    assert.equal(estimate(school(3), "Tokyo", 12).high, 1195000);
    assert.equal(estimate(school(4), "Tokyo", 24).high, 1565000);
    assert.equal(estimate(school(6), "Tokyo", 15).high, 1120000);
    assert.equal(estimate(school(7), "Tokyo", 18).high, 1203000);
    assert.equal(estimate(school(11), "Tokyo", 12).high, 990000);
    assert.equal(estimate(school(14), "Kyoto", 24).high, 2072600);
    assert.equal(estimate(school(15), "Kobe", 12).low, 1053100);
    assert.equal(estimate(school(15), "Kobe", 12).high, 1065100);
    assert.equal(estimate(school(16), "Okazaki", 24).high, 1895920);
    for (const index of [2, 8, 9, 12, 16]) {
        const city = w.JSGGuideCatalog.schoolCities(w.JSGGuideCatalog.study.language.institutions[index])[0];
        assert.equal(estimate(school(index), city, 12).status, "unknown");
    }
    assert.equal(estimate(school(3), "Kyoto", 12).status, "unknown");
    assert.equal(estimate(school(3), "Tokyo", 15).status, "unknown");
    assert.equal(estimate(school(0), "Kyoto", 12).high, 1015000);
    assert.equal(w.JSGSchoolFees.quote(school(3), { city: "Tokyo", months: 12, start: "2027-01" }).status, "unsupported");
});

test("university prices are first-year examples and never extrapolate degrees or cross-campus faculties", t => {
    const w = fixture(t);
    for (const [index, amount] of [[0,817800],[1,924960],[3,1182000],[7,890800],[8,1693000],[15,1655000]]) {
        const school = w.JSGGuideCatalog.study.university.institutions[index];
        const city = w.JSGGuideCatalog.schoolCities(school)[0];
        const quote = w.JSGTuitionEstimate.get(school.name, city, 12);
        assert.equal(quote.high, amount); assert.equal(quote.firstYear, true);
        assert.equal(w.JSGTuitionEstimate.get(school.name, city, 24).status, "unknown");
    }
    for (const index of [9,11,13]) {
        const school = w.JSGGuideCatalog.study.university.institutions[index];
        for (const city of w.JSGGuideCatalog.schoolCities(school)) assert.equal(w.JSGTuitionEstimate.get(school.name, city, 12).status, "unknown");
        assert.match(w.JSGInstitutionData.get(school.name).fees.text.en, /¥/);
    }
});

test("every profile renders compact, translated source details; missing annual fees stay unknown", t => {
    const w = fixture(t), host = w.document.querySelector("main");
    for (const lang of ["ru", "en", "jp"]) for (const type of ["language", "university"]) for (const school of w.JSGGuideCatalog.study[type].institutions) {
        const city = w.JSGGuideCatalog.schoolCities(school)[0];
        w.JSGTuitionEstimate.receipt(host, school, city, 12, lang);
        assert.ok(host.querySelector(".institution-facts"));
        assert.equal(host.querySelector(".institution-facts").open, false);
        assert.doesNotMatch(host.textContent, /undefined|NaN/);
        if (lang !== "ru") assert.doesNotMatch(host.textContent, /[А-Яа-яЁё]/);
        for (const link of host.querySelectorAll("a")) {
            assert.match(link.href, /^https:\/\//);
            assert.match(link.rel, /noopener/);
        }
    }
    const kcp = w.JSGGuideCatalog.study.language.institutions[12];
    w.JSGTuitionEstimate.receipt(host, kcp, "Tokyo", 12, "en");
    assert.equal(host.querySelector(".tuition-amount"), null);
    assert.match(host.textContent, /\$3,000/);
    assert.equal(host.querySelector("a").href, "https://www.kcpinternational.com/costs/");
});

test("expanded Kyoto profiles preserve campus-specific requirements and housing", t => {
    const w = fixture(t), name = "ISI Japanese Language School";
    assert.equal(w.JSGSchoolProfiles.get(name, "Kyoto").housing.checked, "2026-09-06");
    assert.equal(w.JSGSchoolProfiles.get(name, "Kyoto").fees.checked, "2026-09-08");
    assert.equal(w.JSGSchoolProfiles.get(name, "Tokyo").housing, undefined);
    assert.equal(w.JSGSchoolProfiles.get(name, "Made-up city"), null);
});
