import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createContext, runInContext } from "node:vm";
const context = createContext();
for (const file of ["school-fees","school-profiles","tuition-estimate"]) runInContext(await readFile(new URL(`../assets/js/${file}.js`,import.meta.url),"utf8"),context);
const estimate = context.JSGTuitionEstimate.get;

test("quick Kyoto lookup gives a 12-month price without an intake or programme selection", () => {
    for (const [school, amount, firstYear] of [["ISI Japanese Language School",1015000,true],["ARC Tokyo Japanese Language School",947340,false],["Kyoto Minsai Japanese Language School",987000,true]]) {
        const quote = estimate(school,"Kyoto",12);
        assert.equal(quote.status,"estimate"); assert.equal(quote.low,amount); assert.equal(quote.high,amount);
        assert.equal(quote.firstYear,firstYear);
        assert.ok(quote.items.every(x => x.source.url.startsWith("https://") && x.source.checked));
    }
    // A period-cost lookup does not make the strict official course quote valid.
    assert.equal(context.JSGSchoolFees.quote("ISI Japanese Language School",{ city:"Kyoto",months:12,start:"2027-04",feeOption:"isi-kyoto" }).status,"schedule");
});

test("quick estimates reuse full course tariffs and never multiply entry fees or invent other campuses", () => {
    const isi = estimate("ISI Japanese Language School","Kyoto",24);
    assert.equal(isi.high,1890000);
    assert.equal(estimate("Kyoto Minsai Japanese Language School","Kyoto",18).high,1404000);
    assert.equal(estimate("Kyoto Minsai Japanese Language School","Kyoto",24).high,1815000);
    const arc = estimate("ARC Tokyo Japanese Language School","Kyoto",24);
    assert.equal(arc.low,1775010); assert.equal(arc.high,1794680);
    assert.equal(arc.items.length,2);
    for (const [name,city,months] of [["Unknown","Kyoto",12],["GenkiJACS","Kyoto",12],["Kyoto Minsai Japanese Language School","Tokyo",12],["ISI Japanese Language School","Kyoto",36],["ARC Tokyo Japanese Language School","Kyoto",15]]) {
        const quote = estimate(name,city,months);
        assert.equal(quote.status,"unknown"); assert.equal(quote.high,undefined);
    }
});
