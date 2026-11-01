import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { createContext, runInContext } from "node:vm";
const root = createContext();
for (const name of ["guide-catalog", "study-plan", "school-inquiry"]) runInContext(await readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8"), root);
const state = { school: "language-5", confirmed: true, city: "Kyoto", months: 24, start: "2028-01", reserve: 15 };
test("letters use selected campus and desired period without claiming admission or certificate", () => {
    for (const lang of ["ru", "en", "jp"]) {
        const draft = root.JSGSchoolInquiry.build(state, { japanese: "n3", email: "private@example.com", budget: 12345678 }, lang);
        assert.ok(draft); assert.match(draft.body, /Kyoto/); assert.match(draft.body, /24/); assert.match(draft.body, /N3/);
        assert.doesNotMatch(draft.body, /private@example.com|12345678|undefined/); assert.match(draft.website, /^https:\/\//);
    }
    assert.match(root.JSGSchoolInquiry.build(state, { japanese: "n2" }, "en").body, /self-assessed, not a claim of JLPT certification/);
    for (const lang of ["ru", "en", "jp"]) {
        assert.match(root.JSGSchoolInquiry.build(state, { japanese: "n4" }, lang).body, /N4/);
        assert.doesNotMatch(root.JSGSchoolInquiry.build(state, { japanese: "n5" }, lang).body, /N5[–～]N4/);
    }
});
test("an undated enquiry asks for available intakes without invalid or fabricated dates", () => {
    for (const lang of ["ru", "en", "jp"]) {
        const draft = root.JSGSchoolInquiry.build({ ...state, start: "" }, {}, lang);
        assert.ok(draft);
        assert.match(draft.body, /пока не определено|not decided yet|未定/);
        assert.doesNotMatch(draft.body, /NaN|Invalid Date|2028/);
    }
});

test("unconfirmed, mismatched and invalid choices cannot produce a stale enquiry", () => {
    for (const changes of [{ confirmed: false }, { city: "Tokyo" }, { school: "bad" }, { start: "2028-13" }, { months: 13 }]) assert.equal(root.JSGSchoolInquiry.build({ ...state, ...changes }, {}, "en"), null);
    const draft = root.JSGSchoolInquiry.build(state, { japanese: "__proto__" }, "unknown");
    assert.equal(draft.language, "en"); assert.doesNotMatch(draft.body, /object Object/);
});
