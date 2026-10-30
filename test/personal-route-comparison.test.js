import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { closeFixtures, read, html, css, tick, fixture, setValue, completeRoute, addComparison } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

test("Kyoto starts without a selected school, excludes Tokyo-only options and cannot save silently", async () => {
    let writes = 0;
    const context = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem() { writes++; return true; } } });
    await completeRoute(context, { city: "kyoto", chooseSchool: false });
    const { document: d, window: w } = context;
    assert.equal(d.getElementById("study-city").value, "Kyoto");
    assert.equal(d.getElementById("study-school").value, "");
    assert.equal(d.querySelector(".study-config fieldset:nth-child(2)").hidden, true);
    assert.ok([...d.getElementById("study-school").options].some(option => option.textContent === "ARC Kyoto Japanese Language School"));
    assert.ok([...d.getElementById("study-school").options].every(option => !option.textContent.includes("ARC Tokyo")));
    const schools = w.JSGStudyPlan.schools(w.JSGGuideCatalog);
    for (const option of [...d.getElementById("study-school").options].filter(option => option.value)) {
        assert.ok(w.JSGStudyPlan.cities(schools.find(school => school.id === option.value)).includes("Kyoto"));
    }
    d.querySelector("[data-save-route]").click(); await tick();
    assert.equal(writes, 0);
    assert.match(d.querySelector(".route-save-status").textContent, /выбери и подтверди/);
    assert.match(d.querySelector(".route-catalog").textContent, /ARC Kyoto/);
    assert.doesNotMatch(d.querySelector(".route-catalog").textContent, /ARC Tokyo/);
    context.dom.window.close();
});

test("explicit Kyoto ARC choice selects only Kyoto fees and retains campus through RU EN JP", async () => {
    let saved;
    const context = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem(item) { saved = item; return true; }, async saveChecklistItems() { return true; } } });
    await completeRoute(context, { city: "kyoto", targetDate: "2028-01", chooseSchool: false });
    const { document: d, window: w } = context;
    setValue(w, d.getElementById("study-school"), "language-10");
    setValue(w, d.getElementById("study-feeOption"), "arc-kyoto-culture");
    for (const lang of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(lang);
        assert.equal(d.getElementById("study-city").value, "Kyoto");
        assert.equal(d.getElementById("study-school").selectedOptions[0].textContent, "ARC Kyoto Japanese Language School");
        assert.ok([...d.getElementById("study-feeOption").options].every(option => option.value.startsWith("arc-kyoto")));
        assert.equal(d.querySelector(".study-school-link").href, "https://arc.ac.jp/Kyoto/en/");
        assert.doesNotMatch(d.querySelector(".study-budget").textContent, /ARC Tokyo/);
        if (lang !== "ru") assert.doesNotMatch(d.querySelector(".study-selection-status").textContent, /[А-Яа-яЁё]/);
    }
    d.querySelector("[data-save-route]").click(); await tick();
    assert.match(saved.title, /ARC Kyoto/);
    assert.equal(saved.metadata.answers.studyPlan.city, "Kyoto");
    assert.equal(saved.metadata.answers.studyPlan.confirmed, true);
    assert.equal(saved.metadata.answers.studyPlan.feeOption, "arc-kyoto-culture");
    setValue(w, d.getElementById("study-city"), "Tokyo");
    assert.equal(d.getElementById("study-school").value, "");
    assert.equal(d.getElementById("study-tuition").value, "");
    assert.equal(d.getElementById("study-feeOption").options.length, 0);
    assert.ok([...d.querySelectorAll(".route-catalog-meta")].every(item => item.textContent.endsWith("Tokyo")));
    assert.ok([...d.getElementById("study-school").options].some(option => option.textContent === w.JSGSchoolFeesUI.schoolLabel("ARC Tokyo Japanese Language School", "jp")));
    w.appI18n.changeLanguage("en");
    assert.ok([...d.querySelectorAll(".route-catalog-meta")].every(item => item.textContent.endsWith("Tokyo")));
    assert.equal(d.getElementById("study-school").value, "");
    context.dom.window.close();
});

test("legacy saved campus requires explicit confirmation without discarding manual costs", async () => {
    const source = await fixture();
    await completeRoute(source, { city: "kyoto" });
    const answers = JSON.parse(source.window.localStorage.getItem("jsgPersonalRouteResultV1"));
    answers.studyPlan = { ...answers.studyPlan, school: "language-10", city: "Kyoto", tuition: 900000, feeMode: "manual" };
    delete answers.studyPlan.confirmed;
    source.dom.window.close();
    let writes = 0;
    const context = await fixture("en", { url: "https://guide.example/personal-route.html?saved=study#result", account: { ready: Promise.resolve(true), async loadPersonalRoute() { return answers; }, async saveItem() { writes++; return true; }, async saveChecklistItems() { return true; } } });
    const d = context.document;
    assert.equal(d.getElementById("study-tuition").value, "900000");
    d.querySelector("[data-save-route]").click(); await tick();
    assert.equal(writes, 0);
    const confirm = [...d.querySelectorAll(".study-config button")].find(button => button.textContent === "Confirm this school and city");
    assert.equal(confirm.hidden, false);
    confirm.click();
    assert.equal(d.getElementById("study-tuition").value, "900000");
    d.querySelector("[data-save-route]").click(); await tick();
    assert.equal(writes, 1);
    context.dom.window.close();
});

test("city matching uses whole locations and never substitutes another city", async () => {
    const context = await fixture();
    const { JSGRouteMatcher: matcher, JSGGuideCatalog: catalog } = context.window;
    assert.equal(matcher.match({ goal: "study", city: "kyo", japanese: "none", budget: 2000000 }, catalog).items.length, 0);
    const result = matcher.match({ goal: "study", city: "okinawa", japanese: "n2", education: "bachelor", budget: 2000000 }, catalog);
    assert.equal(result.items.length, 0);
    await completeRoute(context, { city: "any", chooseSchool: false });
    assert.equal(context.document.getElementById("study-city").value, "");
    assert.equal(context.document.getElementById("study-school").value, "");
    context.dom.window.close();
});

test("tuition is only inside the chosen route, never a standalone panel on the landing or travel path", async () => {
    let writes = 0;
    const context = await fixture("ru",{ account:{ ready:Promise.resolve(true),async saveItem(){ writes++; return true; } } });
    const { document:d,window:w } = context;
    assert.equal(d.getElementById("quickTuition"),null);
    assert.equal(d.querySelector(".tuition-receipt"),null);
    assert.equal(d.querySelector('[name="goal"]:checked'),null);
    assert.equal(d.getElementById("routeResult").hidden,true);
    await completeRoute(context,{ city:"kyoto",chooseSchool:false });
    assert.ok(d.querySelector("#routeApp #study-school"));
    assert.equal(d.querySelector(".study-quick-receipt").hidden,true);
    setValue(w,d.getElementById("study-school"),"language-5");
    assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"987000");
    assert.ok(d.querySelector('.study-quick-receipt a[href="https://kyotominsai.co.jp/s/2025A_202504-sakm.pdf"]'));
    assert.equal(writes,0);
    for (const lang of ["en","jp","ru"]) {
        w.appI18n.changeLanguage(lang);
        assert.equal(d.getElementById("study-city").value,"Kyoto");
        assert.equal(d.getElementById("study-school").value,"language-5");
        assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"987000");
        if (lang !== "ru") assert.doesNotMatch(d.querySelector(".study-quick-receipt").textContent,/[А-Яа-яЁё]/);
    }
    setValue(w,d.getElementById("study-months"),"24");
    assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"1815000");
    setValue(w,d.getElementById("study-city"),"Tokyo");
    assert.equal(d.getElementById("study-school").value,"");
    assert.equal(d.querySelector(".study-quick-receipt").hidden,true);
    d.querySelector("[data-restart-route]").click();
    d.querySelector("[data-confirm-reset]").click();
    assert.equal(d.querySelector(".tuition-receipt"),null);
    await completeRoute(context,{goal:"travel"});
    assert.equal(d.querySelector(".tuition-receipt"),null);
    assert.equal(d.getElementById("quickTuition"),null);
    assert.deepEqual(context.errors,[]);
    context.dom.window.close();
});

test("school links wait for the chosen route, respect its city and preserve embedded ARC pricing", async () => {
    const direct = await fixture("en",{url:"https://guide.example/personal-route.html?quickCity=Kyoto&quickSchool=language-10&quickMonths=12#quickTuition"});
    assert.equal(direct.document.querySelector(".tuition-receipt"),null);
    await completeRoute(direct,{city:"kyoto",chooseSchool:false});
    assert.equal(direct.document.getElementById("study-school").value,"language-10");
    assert.equal(direct.document.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"947340");
    setValue(direct.window,direct.document.getElementById("study-city"),"Tokyo");
    assert.equal(direct.document.getElementById("study-school").value,"");
    direct.window.appI18n.changeLanguage("jp");
    assert.equal(direct.document.getElementById("study-school").value,"");
    direct.dom.window.close();
    const pending = await fixture("en",{url:"https://guide.example/personal-route.html?quickSchool=language-10&quickCity=#quickTuition"});
    assert.equal(pending.document.querySelector(".tuition-receipt"),null);
    await completeRoute(pending,{city:"kyoto",chooseSchool:false});
    assert.equal(pending.document.getElementById("study-school").value,"language-10");
    pending.dom.window.close();
    const wrong = await fixture("en",{url:"https://guide.example/personal-route.html?quickCity=Tokyo&quickSchool=language-5&quickMonths=999#quickTuition"});
    await completeRoute(wrong,{city:"kyoto",chooseSchool:false});
    assert.equal(wrong.document.getElementById("study-school").value,"");
    assert.equal(wrong.document.getElementById("study-months").value,"12");
    wrong.dom.window.close();
    const context = await fixture();
    await completeRoute(context,{city:"kyoto",targetDate:"2028-01",chooseSchool:false});
    const {document:d,window:w} = context;
    setValue(w,d.getElementById("study-school"),"language-10");
    assert.equal(d.getElementById("study-feeOption").value,"arc-kyoto-culture");
    assert.equal(d.getElementById("study-tuition").value,"947340");
    assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"947340");
    setValue(w,d.getElementById("study-school"),"language-0");
    assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"1015000");
    assert.equal(d.getElementById("study-tuition").value,"");
    assert.match(d.querySelector('.study-quick-receipt').textContent,/не подтверждение отдельного годового курса/);
    context.dom.window.close();
});

test("comparison shows sourced Kyoto conditions and editable whole-stay budgets in every language", async () => {
    const context = await fixture();
    await completeRoute(context, { city:"kyoto", targetDate:"2027-04", chooseSchool:false });
    const { document:d, window:w } = context;
    setValue(w, d.getElementById("study-months"), "24");
    addComparison(context,"language-0"); addComparison(context,"language-10"); addComparison(context,"language-5");
    d.querySelector('[data-compare-focus="open"]').click();
    setValue(w, d.querySelector('[data-comparison-school="language-0"] select'), "isi-kyoto");
    setValue(w, d.querySelector('[data-comparison-school="language-10"] select'), "arc-kyoto");
    setValue(w, d.querySelector('[data-comparison-school="language-5"] select'), "minsai-reference-academic");
    const total = id => Number(d.querySelector(`[data-comparison-school="${id}"] .compare-total strong`).textContent.replace(/\D/g, ""));
    assert.equal(total("language-0"),5359000);
    assert.equal(total("language-5"),5231350);
    assert.match(d.querySelector('[data-comparison-school="language-5"]').textContent,/2025/);
    assert.ok(d.querySelectorAll('.compare-school-details a[href^="https://"]').length >= 12);
    assert.ok([...d.querySelectorAll('.compare-school-details')].every(el => !el.open));
    setValue(w,d.querySelector('[data-compare-focus="expense-rent"]'),"60000");
    setValue(w,d.querySelector('[data-compare-focus="expense-flight"]'),"80000");
    assert.equal(total("language-0"),5860400);
    assert.equal(d.getElementById("study-school").value,"");
    for (const language of ["en","jp","ru"]) {
        w.appI18n.changeLanguage(language);
        assert.equal(total("language-0"),5860400);
        assert.equal(d.querySelector('[data-compare-focus="expense-rent"]').value,"60000");
        assert.doesNotMatch(d.getElementById("schoolCompare").textContent,/undefined|NaN/);
        if (language !== "ru") assert.doesNotMatch(d.getElementById("schoolCompare").textContent,/[А-Яа-яЁё]/);
    }
    d.querySelector('[data-compare-choose="language-0"]').click();
    assert.equal(d.getElementById("study-rent").value,"60000");
    assert.equal(d.getElementById("study-flight").value,"80000");
    assert.equal(d.getElementById("study-setup").value,"150000");
    assert.equal(d.getElementById("study-tuition").value,"1890000");
    assert.match(d.querySelector('.route-budget-total:last-child strong').textContent.replace(/\D/g,""),/^5860400$/);
    setValue(w,d.getElementById("study-rent"),"75000");
    assert.equal(d.querySelector('[data-compare-focus="expense-rent"]').value,"75000");
    setValue(w,d.querySelector('[data-compare-focus="expense-flight"]'),"");
    assert.ok([...d.querySelectorAll('.compare-total strong')].every(el => el.textContent === "—"));
    assert.ok([...d.querySelectorAll('[data-compare-choose]')].every(el => el.disabled));
    assert.deepEqual(context.errors,[]);
    context.dom.window.close();
});

test("reference Minsai tuition is not silently copied as current or inherited from another school", async () => {
    const context = await fixture();
    await completeRoute(context, { city:"kyoto",targetDate:"2027-04",chooseSchool:false });
    const { document:d,window:w } = context;
    setValue(w,d.getElementById("study-months"),"24");
    addComparison(context,"language-0"); addComparison(context,"language-5");
    d.querySelector('[data-compare-focus="open"]').click();
    setValue(w,d.querySelector('[data-comparison-school="language-5"] select'),"minsai-reference-academic");
    d.querySelector('[data-compare-choose="language-5"]').click();
    assert.equal(d.getElementById("study-school").value,"language-5");
    assert.equal(d.getElementById("study-tuition").value,"");
    assert.match(d.querySelector('.compare-status').textContent,/Справочную цену/);
    assert.match(d.querySelector('.study-budget').textContent,/часть расходов/);
    assert.equal(d.getElementById("study-flight").value,"100000");
    context.dom.window.close();
});

test("comparison requires two schools, limits selection to three and never changes the route on selection", async () => {
    const context = await fixture();
    await completeRoute(context, { city: "kyoto", chooseSchool: false });
    const { document: d, window: w } = context;
    assert.equal(d.querySelector('#schoolCompare [data-compare-focus="open"]').disabled, true);
    const check = d.querySelector('[data-compare-school="language-10"]');
    check.click();
    addComparison(context, "language-0");
    assert.equal(d.querySelector('#schoolCompare [data-compare-focus="open"]').disabled, false);
    addComparison(context, "language-5");
    assert.equal(d.querySelectorAll(".compare-selected button").length, 3);
    assert.equal(d.querySelector('#schoolCompare [data-compare-focus="add"]').disabled, true);
    assert.equal(d.getElementById("study-school").value, "");
    d.querySelector('[data-compare-focus="open"]').click();
    assert.equal(d.querySelectorAll(".compare-card").length, 3);
    assert.equal(d.querySelector(".compare-grid").hidden, false);
    const ids = [...d.querySelectorAll("[id]")].map(node => node.id);
    assert.equal(ids.length, new Set(ids).size);
    const style = d.createElement("style"); style.textContent = await read("assets/css/school-compare.css"); d.head.append(style);
    assert.ok(style.sheet.cssRules.length > 20);
    assert.equal(w.getComputedStyle(d.querySelector(".compare-card .btn")).whiteSpace, "normal");
    assert.equal(w.getComputedStyle(d.querySelector(".compare-card select")).minWidth, "0px");
    d.querySelector(".compare-selected button").click();
    assert.equal(d.querySelectorAll(".compare-card").length, 2);
    assert.equal(d.querySelector('#schoolCompare [data-compare-focus="add"]').disabled, false);
    assert.deepEqual(context.errors, []);
    context.dom.window.close();
});

test("comparison quotes the exact campus programme and transfers it without writing to an account", async () => {
    let writes = 0;
    const context = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem() { writes++; return true; } } });
    await completeRoute(context, { city: "kyoto", targetDate: "2028-01", chooseSchool: false });
    addComparison(context, "language-10"); addComparison(context, "language-5");
    const { document: d, window: w } = context;
    d.querySelector('[data-compare-focus="open"]').click();
    let arc = d.querySelector('[data-comparison-school="language-10"]');
    assert.equal(arc.querySelector("[data-compare-choose]").disabled, true);
    setValue(w, arc.querySelector("select"), "arc-kyoto-culture");
    arc = d.querySelector('[data-comparison-school="language-10"]');
    const state = JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1")).studyPlan;
    const quoted = w.JSGSchoolFees.quote("ARC Tokyo Japanese Language School", { ...state, feeOption: "arc-kyoto-culture" });
    const number = Number(arc.querySelector(".compare-price dd").textContent.replace(/\D/g, ""));
    assert.equal(number, quoted.total);
    assert.match(arc.textContent, /2026-09-05/);
    assert.ok(arc.querySelector('a[href="https://arc.ac.jp/Kyoto/en/"]'));
    const unknown = d.querySelector('[data-comparison-school="language-5"]');
    assert.equal(unknown.querySelector(".compare-price dd").textContent, "Уточнить у школы");
    for (const language of ["en", "jp", "ru"]) {
        w.appI18n.changeLanguage(language);
        assert.equal(d.querySelectorAll(".compare-card").length, 2);
        assert.equal(d.querySelector('[data-comparison-school="language-10"] select').value, "arc-kyoto-culture");
        if (language !== "ru") assert.doesNotMatch(d.getElementById("schoolCompare").textContent, /[А-Яа-яЁё]/);
    }
    d.querySelector('[data-compare-choose="language-10"]').click();
    assert.equal(d.getElementById("study-school").value, "language-10");
    assert.equal(d.getElementById("study-city").value, "Kyoto");
    assert.equal(d.getElementById("study-feeOption").value, "arc-kyoto-culture");
    assert.equal(Number(d.getElementById("study-tuition").value), quoted.total);
    assert.equal(writes, 0);
    context.dom.window.close();
});

test("comparison rechecks date and duration, clears on city change, and is absent for work", async () => {
    const context = await fixture();
    await completeRoute(context, { city: "kyoto", targetDate: "2028-01", chooseSchool: false });
    addComparison(context, "language-10"); addComparison(context, "language-0");
    const { document: d, window: w } = context;
    d.querySelector('[data-compare-focus="open"]').click();
    setValue(w, d.querySelector('[data-comparison-school="language-10"] select'), "arc-kyoto-culture");
    setValue(w, d.getElementById("study-start"), "2030-01");
    assert.equal(d.querySelector('[data-comparison-school="language-10"] .compare-price dd').textContent, "Уточнить у школы");
    assert.match(d.querySelector('[data-comparison-school="language-10"]').textContent, /вне периода/);
    setValue(w, d.getElementById("study-start"), "2028-01");
    setValue(w, d.getElementById("study-months"), "18");
    assert.match(d.querySelector('[data-comparison-school="language-10"]').textContent, /программа не подтверждена/);
    setValue(w, d.getElementById("study-city"), "Tokyo");
    assert.equal(d.querySelectorAll(".compare-selected button").length, 0);
    assert.equal(d.querySelectorAll(".compare-card").length, 0);
    d.querySelector("[data-restart-route]").click();
    d.querySelector("[data-confirm-reset]").click();
    await completeRoute(context, { goal: "work" });
    assert.equal(d.getElementById("schoolCompare"), null);
    assert.deepEqual(context.errors, []);
    context.dom.window.close();
});
