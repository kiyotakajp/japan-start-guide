import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createContext, runInContext } from "node:vm";

const context = createContext();
for (const file of ["guide-catalog", "route-matcher", "route-path"]) {
    runInContext(await readFile(new URL(`../assets/js/${file}.js`, import.meta.url), "utf8"), context);
}
const m = context.JSGRouteMatcher, calendar = context.JSGRoutePath.calendar;
test("city display is localized without changing saved identifiers or unknown names", () => {
    const label=context.JSGGuideCatalog.cityLabel;
    assert.equal(label("kyoto","ru"),"Киото");
    assert.equal(label("Kyoto","en"),"Kyoto");
    assert.equal(label("Tokyo","jp"),"東京");
    assert.equal(label("any","ru"),"Город ещё не выбран");
    assert.equal(label("__proto__","en"),"__proto__");
    assert.equal(label(null,"ru"),"");
    assert.equal(label("Custom City","en"),"Custom City");
});
test("language is recommended through N3 and work/move school preparation requires opting in", () => {
    for (const goal of ["study", "work", "move"]) for (const japanese of ["none", "n5", "n3", "n2"]) {
        const a = { goal, japanese, city: "kyoto", education: "bachelor", budget: 1500000 };
        assert.equal(m.needsLanguage(a), japanese !== "n2");
        if (goal !== "study") assert.equal(m.match(a, context.JSGGuideCatalog).items.length, 0);
        const selected = m.match({ ...a, languagePath: "school" }, context.JSGGuideCatalog);
        assert.ok(selected.items.length);
        assert.ok(selected.items.every(item => item.type === "language" && item.campusCity === "Kyoto"));
        assert.equal(m.languagePath({ ...a, languagePath: "skip" }), false);
    }
    assert.equal(m.languagePath({ goal: "travel", japanese: "none", languagePath: "school" }), false);
});
test("explicit future study target wins over previous education, including after skipping school", () => {
    assert.equal(m.studyType({ goal: "study", japanese: "none", education: "bachelor", studyTarget: "college", languagePath: "skip" }), "college");
    assert.equal(m.studyType({ goal: "study", japanese: "n2", education: "school", studyTarget: "university" }), "university");
    assert.equal(m.studyType({ goal: "study", japanese: "n2", studyTarget: "language" }), "language");
});
test("January plus 24 months warns about an April gap, suggesting 15 months without mutating answers", () => {
    const a = { goal: "study", studyTarget: "university" }, s = { school: "language-0", start: "2028-01", months: 24 };
    const v = calendar(a, s);
    assert.equal(v.end, "2030-01"); assert.equal(v.april, "2030-04"); assert.equal(v.gap, 3); assert.equal(v.shorter, 15);
    assert.equal(s.months, 24);
    assert.equal(calendar(a, { ...s, months: 15 }).gap, 0);
    for (const [start, months] of [["2027-04",24],["2027-07",21],["2027-10",18],["2028-01",15]]) {
        assert.equal(calendar(a, { ...s, start, months }).end, "2029-04");
    }
    assert.equal(calendar(a, { ...s, start: "2028-05", months: 12 }).gap, 11);
    for (const goal of ["work", "move", "travel"]) assert.equal(calendar({ ...a, goal }, s), null);
    assert.equal(calendar({ ...a, studyTarget: "language" }, s), null);
    assert.equal(calendar(a, { ...s, school: "university-0" }), null);
    assert.equal(calendar(a, { ...s, start: "garbage" }), null);
    assert.equal(calendar(a, { ...s, months: 0 }), null);
});
