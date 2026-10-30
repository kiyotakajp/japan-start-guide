import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { runInContext } from "node:vm";

const files = ["guide-catalog", "institution-data", "college-data", "school-fees", "school-profiles", "tuition-estimate", "route-matcher"];
const sources = await Promise.all(files.map(name => readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8")));
const receiptReact = await readFile(new URL('../dist/client/assets/route-languages.js', import.meta.url), 'utf8');
function fixture(t) {
    const dom = new JSDOM("<main></main>", { runScripts: "outside-only", url: "https://guide.example" });
    t.after(() => dom.window.close());
    for (const source of [receiptReact, ...sources]) runInContext(source, dom.getInternalVMContext());
    return dom.window;
}

test("all 24 language schools, 22 universities and 22 colleges have trilingual sourced fee profiles", t => {
    const w = fixture(t), data = w.JSGInstitutionData;
    assert.equal(Object.keys(data.records).length, 68);
    assert.deepEqual(["language", "university", "college"].map(type => w.JSGGuideCatalog.study[type].institutions.length), [24,22,22]);
    for (const type of ["language", "university", "college"]) for (const [index, school] of w.JSGGuideCatalog.study[type].institutions.entries()) {
        const record = data.get(school.name);
        assert.equal(record.id, `${type}-${index}`);
        const oldCount = { language:17, university:16, college:17 }[type];
        const octoberStart = { language:21, university:19, college:19 }[type];
        assert.equal(record.source.checked, index >= octoberStart ? "2026-10-01" : index >= oldCount ? "2026-09-25" : type === "college" ? "2026-09-12" : "2026-09-08");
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
});

test("October expansion preserves all 59 existing school identities and links", t => {
    const w = fixture(t);
    const entries = ["language", "university", "college"].map(type => [type,
        Array.from(w.JSGGuideCatalog.study[type].institutions).slice(0, { language:21, university:19, college:19 }[type]).map(({name,city,url}) => ({name,city,url}))]);
    assert.equal(createHash("sha256").update(JSON.stringify(entries)).digest("hex"), "869f525cedd99e7a1683470bca77cd0eac38bb9776f5c7c473e89f319f1c6877");
});

test("September additions use stable IDs, exact cities and documented course totals", t => {
    const w = fixture(t), catalogue = w.JSGGuideCatalog;
    const expected = [
        ["language",17,"Yu Language Academy Sapporo","Sapporo",12,900000],
        ["language",18,"Meros Language School","Tokyo",24,1706000],
        ["language",20,"Yu Language Academy Osaka","Osaka",18,1310000],
        ["university",16,"Kobe University","Kobe",12,817800],
        ["university",17,"Hiroshima University — IGS","Higashihiroshima",12,817800],
        ["university",18,"Kanazawa University","Kanazawa",12,817800],
        ["college",17,"HAL Nagoya","Nagoya",12,1643000],
        ["college",18,"Nagoya Mode Gakuen","Nagoya",12,1449000]
    ];
    for (const [type,index,name,city,months,amount] of expected) {
        const school = catalogue.study[type].institutions[index];
        assert.equal(school.name,name);
        assert.equal(w.JSGTuitionEstimate.get(name,city,months).high,amount);
        assert.equal(w.JSGTuitionEstimate.get(name,"Kyoto",months).status,"unknown");
        if (type !== "language") assert.equal(w.JSGTuitionEstimate.get(name,city,24).status,"unknown");
        for (const lang of ["en","jp"]) for (const value of Object.values(school.i18n[lang])) assert.doesNotMatch(String(value),/[А-Яа-яЁё]/);
    }
    const fflc = catalogue.study.language.institutions[19];
    assert.match(fflc.name,/Fukuoka Foreign/);
    for (const months of [12,15,18,21,24]) assert.equal(w.JSGTuitionEstimate.get(fflc.name,"Fukuoka",months).status,"unknown");
    assert.equal(w.JSGTuitionEstimate.get("Yu Language Academy Sapporo","Sapporo",15).status,"unknown");
    assert.equal(w.JSGTuitionEstimate.get("Hiroshima University — IGS","Hiroshima",12).status,"unknown");
    for (const [city,type] of [["sapporo","language"],["nagoya","college"],["kobe","university"],["kanazawa","university"],["higashihiroshima","university"]]) {
        const matched = w.JSGRouteMatcher.match({goal:"study",studyTarget:type,japanese:"n2",education:"school",city,budget:null},catalogue);
        assert.ok(matched.items.length > 0,city);
        assert.ok(matched.items.every(item => item.type === type && item.campusCity.toLowerCase() === city));
    }
});

test("October additions preserve identity, full-course totals and first-year-only degree prices", t => {
    const w = fixture(t), catalogue = w.JSGGuideCatalog, estimate = w.JSGTuitionEstimate.get;
    const expected = [
        ["language",21,"Sendai International School of Japanese","Sendai",24,1392000,1392000],
        ["language",22,"Hiroshima YMCA College — Japanese Course","Hiroshima",18,1181500,1181500],
        ["language",23,"International Academy IAY — Japanese Course","Sapporo",21,1547500,1547500],
        ["university",19,"Kyoto Seika University","Kyoto",12,1319660,1812660],
        ["university",20,"Kyoto University of Advanced Science — Engineering","Kyoto",12,2294500,2294500],
        ["university",21,"Tokyo International University — E-Track","Tokyo",12,1710000,2010000],
        ["college",19,"Sendai Design & Technology College","Sendai",12,1550000,1550000],
        ["college",21,"Sapporo Manga, Anime & Voice Actor College","Sapporo",12,1310000,1350000]
    ];
    for (const [type,index,name,city,months,low,high] of expected) {
        const school = catalogue.study[type].institutions[index], quote = estimate(name,city,months);
        assert.equal(school.name,name);
        assert.deepEqual(Array.from(catalogue.schoolCities(school)),[city]);
        assert.equal(quote.low,low); assert.equal(quote.high,high);
        assert.equal(quote.firstYear,type !== "language");
        assert.equal(estimate(name,"Other city",months).status,"unknown");
        if (type !== "language") assert.equal(estimate(name,city,24).status,"unknown");
        for (const lang of ["en","jp"]) for (const value of Object.values(school.i18n[lang])) assert.doesNotMatch(String(value),/[А-Яа-яЁё]/);
    }
    const fukuoka = catalogue.study.college.institutions[20];
    assert.equal(fukuoka.name,"Fukuoka College of Design & Technology");
    for (const months of [12,15,18,21,24]) assert.equal(estimate(fukuoka.name,"Fukuoka",months).status,"unknown");
    assert.equal(estimate(expected[0][2],"Sendai",15).status,"unknown","conflicting 15-month source totals are not guessed");
    assert.equal(estimate(expected[2][2],"Sapporo",12).status,"unknown","IAY has no one-year course");
    assert.equal(estimate(expected[1][2],"Higashihiroshima",18).status,"unknown","Hiroshima city is not Higashihiroshima");
    assert.equal(Boolean(estimate(expected[1][2],"Hiroshima",18).insurance),false,"private school insurance is not Minsai's included national health insurance");
    for (const [city,type] of [["sendai","language"],["sendai","college"],["hiroshima","language"],["sapporo","college"],["fukuoka","college"]]) {
        const matched = w.JSGRouteMatcher.match({goal:"study",studyTarget:type,japanese:"n2",education:"school",city,budget:null},catalogue);
        assert.ok(matched.items.length > 0,`${city}:${type}`);
        assert.ok(matched.items.every(item => item.type === type && item.campusCity.toLowerCase() === city));
    }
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
    for (const lang of ["ru", "en", "jp"]) for (const type of ["language", "university", "college"]) for (const school of w.JSGGuideCatalog.study[type].institutions) {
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
    assert.doesNotMatch(host.textContent, /\$3,000/); // A quarterly USD price is not this annual JPY quote.
    assert.equal(host.querySelector("a").href, w.JSGGuideCatalog.campusUrl(kcp, "Tokyo"));
});

test("college reference prices preserve fees, programme examples and city boundaries", t => {
    const w = fixture(t), colleges = w.JSGGuideCatalog.study.college.institutions;
    const quote = (index, city, months = 12) => w.JSGTuitionEstimate.get(colleges[index].name, city, months);
    for (const [index, city, low, high] of [[0,"Kyoto",1530000,1530000], [1,"Tokyo",1703000,1763000], [2,"Osaka",1623000,1683000], [3,"Osaka",1400000,1400000], [4,"Tokyo",1341010,1341010], [5,"Tokyo",1700800,1700800], [6,"Tokyo",1700800,1800800], [7,"Osaka",1565800,1640800], [8,"Tokyo",1440000,1440000], [9,"Tokyo",1251600,1408400], [10,"Tokyo",1650800,1650800], [11,"Osaka",1530000,1590000], [12,"Tokyo",1583000,1583000], [13,"Osaka",1533000,1533000], [14,"Tokyo",1287000,1287000], [15,"Tokyo",1916000,1916000], [16,"Osaka",1310000,1310000]]) {
        const result = quote(index, city);
        assert.equal(result.low, low, colleges[index].name);
        assert.equal(result.high, high, colleges[index].name);
        assert.equal(result.firstYear, true);
        assert.equal(quote(index, city, 24).status, "unknown", "Do not double a first-year amount");
        assert.equal(quote(index, "Made-up city").status, "unknown");
    }
    assert.equal(quote(16, "Tokyo").status, "unknown");
    assert.equal(quote(16, "Yokohama").status, "unknown");
    assert.equal(new URL(colleges[0].url).hostname, "www.kcg.ac.jp");
    assert.equal(new URL(colleges[14].url).hostname, "www.tsb-yyg.ac.jp");
    assert.equal(w.JSGInstitutionData.get(colleges[7].name).source.edition, "2026");
    assert.match(w.JSGInstitutionData.get(colleges[5].name).source.edition, /^2027/);
});

test("expanded Kyoto profiles preserve campus-specific requirements and housing", t => {
    const w = fixture(t), name = "ISI Japanese Language School";
    assert.equal(w.JSGSchoolProfiles.get(name, "Kyoto").housing.checked, "2026-09-06");
    assert.equal(w.JSGSchoolProfiles.get(name, "Kyoto").fees.checked, "2026-09-08");
    assert.equal(w.JSGSchoolProfiles.get(name, "Tokyo").housing, undefined);
    assert.equal(w.JSGSchoolProfiles.get(name, "Made-up city"), null);
});
