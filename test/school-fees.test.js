import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createContext, runInContext } from "node:vm";
const context = createContext();
runInContext(await readFile(new URL("../assets/js/school-fees.js", import.meta.url), "utf8"), context);
const fees = context.JSGSchoolFees;
const isi = "ISI Japanese Language School";
const arc = "ARC Tokyo Japanese Language School";

test("ISI uses campus rates and charges admissions once for a full course", () => {
    const state = { city: "Kyoto", feeOption: "isi-kyoto", start: "2027-04", months: 24 };
    const twoYears = fees.quote(isi, state);
    assert.equal(twoYears.status, "available");
    assert.equal(twoYears.total, 1890000);
    assert.equal(twoYears.parts[0][1], 40000);
    assert.equal(twoYears.parts[1][1], 100000);
    assert.equal(twoYears.derived, true);
    assert.equal(fees.quote(isi, { ...state, start: "2027-10", months: 18 }).total, 1452500);
    assert.equal(fees.quote(isi, { ...state, start: "2027-07", months: 21 }).total, 1671250);
    assert.equal(fees.quote(isi, { ...state, start: "2028-01", months: 15 }).total, 1233750);
    assert.equal(fees.quote(isi, { city: "Tokyo", feeOption: "isi-prime", start: "2027-04", months: 24 }).total, 2090000);
    assert.equal(fees.quote(isi, { city: "Tokyo", feeOption: "isi-shibuya-career", start: "2027-04", months: 12 }).total, 1055000);
});

test("ARC uses campus-specific book examples and a conservative upper bound", () => {
    const shinjuku = fees.quote(arc, { city: "Tokyo", feeOption: "arc-shinjuku", start: "2027-04", months: 24 });
    assert.equal(shinjuku.total, 1785515);
    assert.equal(shinjuku.low, 1775010);
    assert.equal(shinjuku.estimatedMaterials, true);
    const tokyo = fees.quote(arc, { city: "Tokyo", feeOption: "arc-tokyo", start: "2027-04", months: 24 });
    assert.equal(tokyo.total, 1771215);
    const kyoto = fees.quote(arc, { city: "Kyoto", feeOption: "arc-kyoto", start: "2027-10", months: 18 });
    assert.equal(kyoto.total, 1365030);
    const culture = fees.quote(arc, { city: "Kyoto", feeOption: "arc-kyoto-culture", start: "2028-01", months: 12 });
    assert.equal(culture.total, 947340);
    assert.equal(culture.parts.find(x => x[0] === "activities")[1], 10000);
});

test("Genki uses whole packages including registration, not weekly extrapolation", () => {
    assert.equal(fees.quote("GenkiJACS", { city: "Fukuoka", feeOption: "genki-fukuoka", start: "2026-10", months: 12 }).total, 1380000);
    assert.equal(fees.quote("GenkiJACS", { city: "Nagoya", feeOption: "genki-nagoya", start: "2026-10", months: 18 }).total, 1980000);
    assert.equal(fees.quote("GenkiJACS", { city: "Fukuoka", feeOption: "genki-fukuoka", start: "2027-04", months: 12 }).status, "date");
});

test("unsupported campus, course length, intake and fee coverage never generate a price", () => {
    for (const [school, state, status] of [
        [isi, { city: "Kyoto", feeOption: "isi-main", start: "2027-04", months: 24 }, "unsupported"],
        [isi, { city: "Kyoto", feeOption: "isi-kyoto", start: "2027-04", months: 12 }, "schedule"],
        [isi, { city: "Kyoto", feeOption: "isi-kyoto", start: "2028-04", months: 24 }, "date"],
        [isi, { city: "Kyoto", feeOption: "isi-kyoto", start: "2026-04", months: 24 }, "date"],
        [isi, { city: "Osaka", feeOption: "isi-osaka", start: "2028-01", months: 15 }, "schedule"],
        [arc, { city: "Kyoto", feeOption: "arc-kyoto", start: "2027-07", months: 21 }, "schedule"],
        [arc, { city: "Tokyo", feeOption: "arc-tokyo", start: "2028-04", months: 24 }, "date"],
        ["GenkiJACS", { city: "Fukuoka", feeOption: "genki-fukuoka", start: "2026-07", months: 12 }, "schedule"],
        ["GenkiJACS", { city: "Kyoto", feeOption: "genki-fukuoka", start: "2026-10", months: 12 }, "unsupported"],
        ["unknown", { city: "Tokyo", feeOption: "arc-tokyo", start: "2027-04", months: 24 }, "unsupported"]
    ]) {
        const result = fees.quote(school, state);
        assert.equal(result.status, status);
        assert.equal(result.total, undefined);
    }
});

test("each supported option has reproducible positive parts and a dated official source", () => {
    for (const school of [isi, arc, "GenkiJACS"]) for (const option of fees.list(school)) {
        for (const [months, starts] of Object.entries(option.schedules)) for (const month of starts) {
            const start = `${option.group === "genki" ? "2026" : month === 1 ? "2028" : "2027"}-${String(month).padStart(2, "0")}`;
            const result = fees.quote(school, { city: option.city, feeOption: option.id, months: Number(months), start });
            if (result.status !== "available") continue; // ISI's full stay must fit its published fee period.
            assert.ok(result.parts.every(x => Number.isSafeInteger(x[1]) && x[1] > 0));
            assert.equal(result.total, result.parts.reduce((sum, x) => sum + x[1], 0));
            assert.match(result.option.source.url, /^https:\/\/(sm\.isi-education\.com|japanese\.arc-academy\.net|www\.genkijacs\.com)\//);
            assert.equal(result.option.source.checked, "2026-09-05");
        }
    }
});
