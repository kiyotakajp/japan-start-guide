import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { runBrowserScript as runInContext } from "./helpers/browser-fixtures.js";
import { closeFixtures, html, accountSyncSource, css, tick, fixture, setValue, completeRoute } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

test("legacy saved work guidance opens relevant hidden content and missing costs without changing answers",async()=>{
    const legacy={goal:"work",workTarget:"company",japanese:"n5",education:"school",experience:"3plus",city:"kyoto",age:"20-29",companions:"solo",budget:1500000,targetDate:"2027-12",languagePath:"skip"};
    const ctx=await fixture("ru",{url:"https://guide.example/personal-route.html?saved=work#result",account:{loadPersonalRoute:async()=>legacy}});const {window:w,document:d}=ctx;
    try{
        const tab=i=>d.querySelectorAll(".work-plan .trip-tabs button")[i].click();
        const before=JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
        assert.equal(d.querySelectorAll("[data-work-check]").length,3);
        assert.equal(d.querySelector(".work-guide").parentElement.open,false);
        d.querySelector('[data-work-open="language"]').click();assert.equal(d.querySelector(".work-plan .route-path-advice").parentElement.open,true);
        d.querySelector('[data-work-open="requirements"]').click();assert.equal(d.querySelector(".work-guide").parentElement.open,true);assert.equal(d.activeElement.id,"work-requirements");
        d.querySelector('[data-work-open="search"]').click();assert.equal(d.querySelector(".work-plan").dataset.workStep,"2");assert.equal(d.getElementById("work-search").open,true);
        d.querySelector('.work-plan-screen:not([hidden]) [data-work-refine="flight"]').click();assert.equal(d.querySelector(".work-plan").dataset.workStep,"1");assert.equal(d.activeElement.id,"work-plan-flight");
        setValue(w,d.getElementById("work-plan-flight"),"-1");tab(2);assert.equal(d.querySelector(".work-plan > [role=alert]").hidden,false);assert.equal(d.querySelector(".work-plan").dataset.workStep,"1");setValue(w,d.getElementById("work-plan-flight"),"100000");
        tab(2);assert.equal(d.querySelector("[data-work-first]").dataset.workFirst,"language");d.querySelector("[data-work-first]").click();assert.equal(d.querySelector(".work-plan").dataset.workStep,"0");
        for(const lang of ["en","jp","ru"]){w.appI18n.changeLanguage(lang);if(lang!=="ru")assert.doesNotMatch(d.querySelector(".work-readiness").textContent,/[А-Яа-яЁё]/);assert.equal(d.getElementById("work-plan-flight").value,"100000");}
        const after=JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));assert.equal(after.workTarget,before.workTarget);assert.equal(after.japanese,before.japanese);assert.equal(after.education,before.education);assert.deepEqual(ctx.errors,[]);
    }finally{ctx.dom.window.close();}
});

test("integrated work plan uses three screens, preserves quotes, guards invalid costs and round-trips all languages",async()=>{
    const saved=[],taskSets=[],ctx=await fixture("ru",{account:{ready:Promise.resolve(true),saveItem:async item=>{saved.push(item);return true;},saveChecklistItems:async items=>{taskSets.push(items);return true;}}});
    const {document:d,window:w}=ctx;
    try{
        await completeRoute(ctx,{goal:"work",workTarget:"company",city:"kyoto",targetDate:"2027-04",japanese:"n2",education:"bachelor",experience:"3plus",budget:1000000});
        const set=(key,value)=>setValue(w,d.getElementById(`work-plan-${key}`),String(value));
        const stage=i=>d.querySelectorAll(".work-plan .trip-tabs button")[i].click();
        assert.equal(d.querySelector(".work-plan").dataset.workStep,"0");assert.equal(d.getElementById("work-plan-city").value,"Kyoto");
        assert.equal(d.querySelectorAll(".work-plan-screen:not([hidden])").length,1);
        assert.match(d.querySelector(".work-plan-profile").textContent,/N2|N1/);stage(1);
        set("flight",120000);set("documents",50000);set("insurance",20000);set("months",4);
        set("housingMode","manual");for(const [key,value]of Object.entries({rent:70000,utilities:15000,management:5000,fees:180000,deposit:70000}))set(key,value);
        stage(0);d.querySelector('[data-work-choose=ssw]').click();assert.equal(d.getElementById("work-plan-rent").value,"70000");
        setValue(w,d.querySelector('[data-work-sector]'),"hotel");stage(1);
        w.appI18n.changeLanguage("en");assert.equal(d.querySelector(".work-plan").dataset.workStep,"1");assert.equal(d.getElementById("work-plan-flight").value,"120000");w.appI18n.changeLanguage("ru");
        set("flight",-1);stage(2);assert.equal(d.querySelector(".work-plan").dataset.workStep,"1");d.querySelector('[data-save-route]').click();await tick();assert.equal(saved.length,0);
        set("flight",120000);stage(2);d.querySelector('[data-save-route]').click();await tick();assert.equal(saved.length,1);assert.equal(saved[0].metadata.workBudget.complete,true);assert.equal(taskSets[0].length,6);
        const keys=taskSets[0].map(x=>x.itemKey);assert.equal(new Set(keys).size,6);
        for(const lang of ["ru","en","jp"]){
            const restored=await fixture(lang,{url:"https://guide.example/personal-route.html?saved=work#result",account:{loadPersonalRoute:async()=>saved[0].metadata.answers}});
            try{const el=restored.document;assert.equal(el.querySelector(".work-plan").dataset.workStep,"2");assert.equal(el.getElementById("work-plan-months").value,"4");assert.equal(el.getElementById("work-plan-rent").value,"70000");if(lang!=="ru")assert.doesNotMatch(el.querySelector(".work-plan").textContent,/[А-Яа-яЁё]/);assert.deepEqual(restored.errors,[]);}finally{restored.dom.window.close();}
        }
        stage(1);set("city","Tokyo");assert.equal(d.getElementById("work-plan-rent").value,"");assert.match(d.getElementById("work-search").textContent,/Токио/);assert.equal(d.getElementById("work-plan-flight").value,"120000");
        set("housing","employer");assert.equal(d.getElementById("work-plan-housingMode").value,"manual");assert.equal(d.getElementById("work-plan-housingMode").disabled,true);
        assert.deepEqual(ctx.errors,[]);
    }finally{ctx.dom.window.close();}
});

test("integrated trip preserves answers, recalculates edits, saves one route and restores five tasks in all languages",async()=>{
    const saved=[],taskSets=[];
    const ctx=await fixture("ru",{account:{ready:Promise.resolve(true),saveItem:async item=>{saved.push(item);return true;},saveChecklistItems:async items=>{taskSets.push(items);return true;}}});
    try{
        await completeRoute(ctx,{goal:"travel",city:"kyoto",targetDate:"2027-04",tripDays:7,budget:200000,companions:"partner"});
        const {document:d,window:w}=ctx;const set=(name,value)=>setValue(w,d.getElementById(`journey-${name}`),String(value));
        assert.equal(d.getElementById("journey-city").value,"kyoto");assert.equal(d.getElementById("journey-start").value,"");assert.equal(d.getElementById("journey-travelers").value,"2");
        assert.equal(d.getElementById("journey-country").value,"");assert.equal(d.querySelector(".trip-form").hidden,false);
        set("start","2027-04-05");assert.equal(d.getElementById("journey-end").value,"2027-04-11");
        set("country","russia");set("origin","moscow");set("extra",0);
        const before=w.JSGTripBudget.calculate(JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1")).tripPlan);
        set("housing","hostel");const after=w.JSGTripBudget.calculate(JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1")).tripPlan);assert.ok(after.total<before.total);
        w.appI18n.changeLanguage("en");assert.equal(d.querySelector(".trip-plan").dataset.tripStep,"0");assert.equal(d.getElementById("journey-housing").value,"hostel");w.appI18n.changeLanguage("ru");
        set("reserve",-2);d.querySelector("[data-save-route]").click();await tick();assert.equal(saved.length,0);assert.match(d.querySelector(".route-save-status").textContent,/Исправь/);set("reserve",30000);
        d.querySelector(".trip-form").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));assert.equal(d.querySelector(".trip-plan").dataset.tripStep,"1");
        d.querySelector("[data-save-route]").click();await tick();assert.equal(saved.length,1);assert.equal(saved[0].itemKey,"personal:travel");assert.equal(saved[0].metadata.tripBudget.complete,true);
        assert.equal(taskSets[0].length,5);assert.equal(new Set(taskSets[0].map(t=>t.itemKey)).size,5);assert.equal(d.querySelector(".route-login-link").getAttribute("href"),"account.html?route=travel#overview");
        for(const lang of ["en","jp","ru"]){
            const restored=await fixture(lang,{url:"https://guide.example/personal-route.html?saved=travel#result",account:{ready:Promise.resolve(true),loadPersonalRoute:async()=>saved[0].metadata.answers}});
            try{const el=restored.document;assert.equal(el.querySelector(".trip-plan").dataset.tripStep,"1");assert.equal(el.getElementById("journey-city").value,"kyoto");assert.equal(el.getElementById("journey-end").value,"2027-04-11");assert.equal(el.getElementById("journey-housing").value,"hostel");assert.equal(restored.window.JSGTripBudget.calculate(saved[0].metadata.answers.tripPlan).total,saved[0].metadata.tripBudget.total);if(lang!=="ru")assert.doesNotMatch(el.querySelector(".trip-plan").textContent,/[А-Яа-яЁё]/);assert.deepEqual(restored.errors,[]);}finally{restored.dom.window.close();}
        }
        set("end","2027-04-01");d.querySelector("[data-save-route]").click();await tick();assert.equal(saved.length,1);
        assert.deepEqual(ctx.errors,[]);
    }finally{ctx.dom.window.close();}
});

test("study resumes at its summary with the same school, month, fees and visible insurance explanation", async () => {
    const source = await fixture();
    await completeRoute(source, { goal: "study", japanese: "none", city: "kyoto", targetDate: "2027-04", chooseSchool: false });
    setValue(source.window, source.document.getElementById("study-school"), "language-5");
    setValue(source.window, source.document.getElementById("study-months"), "12");
    const answers = JSON.parse(source.window.localStorage.getItem("jsgPersonalRouteResultV1"));
    source.dom.window.close();
    for (const language of ["ru", "en", "jp"]) {
        const fresh = await fixture(language, { url: "https://guide.example/personal-route.html#result", storage: { jsgPersonalRouteResultV1: answers } });
        try {
            assert.equal(fresh.document.getElementById("routeResult").dataset.flowStage, "2");
            assert.equal(fresh.document.getElementById("study-school").value, "language-5");
            assert.equal(fresh.document.getElementById("study-city").value, "Kyoto");
            assert.equal(fresh.document.getElementById("study-start").value, "2027-04");
            assert.equal(fresh.document.getElementById("study-months").value, "12");
            assert.ok(fresh.document.querySelector(".overview-insurance-note"));
            assert.equal(fresh.document.querySelector(".tuition-insurance-note").closest(".flow-details"), null);
            if (language !== "ru") assert.doesNotMatch(fresh.document.querySelector(".overview-insurance-note").textContent, /[А-Яа-яЁё]/);
        } finally { fresh.dom.window.close(); }
    }
    const edited = await fixture("ru", { url: "https://guide.example/personal-route.html?saved=study&edit=study#result", account: { async loadPersonalRoute() { return answers; } } });
    assert.equal(edited.document.getElementById("routeResult").dataset.flowStage, "0");
    edited.dom.window.close();
});

test("seasonal routes respect the chosen month without claiming a foliage forecast", async () => {
    const context = await fixture();
    try {
        const { window:w } = context;
        const answers = { goal:"travel", city:"kyoto", tripDays:7, budget:200000, travelStyle:"culture" };
        const match = targetDate => w.JSGRouteMatcher.match({...answers,targetDate},w.JSGGuideCatalog).items;
        assert.ok(match("2027-04").every(item=>item.id!=="autumn-gardens"));
        assert.equal(match("2027-11")[0].id,"autumn-gardens");
        assert.equal(match("2027-11")[0].season,true);
        assert.equal(match("").find(item=>item.id==="autumn-gardens").season,null);
        assert.equal(match("2027-99").find(item=>item.id==="autumn-gardens").season,null);
        await completeRoute(context, {...answers,targetDate:"2027-04"});
        assert.doesNotMatch(context.document.querySelector(".route-next").textContent,/Осень/);
        assert.ok(context.document.querySelector(".trip-plan .route-result-actions"));
    } finally { context.dom.window.close(); }
});

test("a saved account route restores on a fresh device and keeps its fields editable", async () => {
    const source = await fixture();
    await completeRoute(source, { goal: "travel", travelStyle: "nature", city: "sapporo", budget: 345678 });
    const answers = JSON.parse(source.window.localStorage.getItem("jsgPersonalRouteResultV1"));
    source.dom.window.close();
    const fresh = await fixture("en", { url: "https://guide.example/personal-route.html?saved=travel#result", account: {
        async loadPersonalRoute(goal) { assert.equal(goal, "travel"); return answers; }
    } });
    assert.equal(fresh.document.getElementById("routeResult").hidden, false);
    assert.match(fresh.document.querySelector(".route-result-head h2").textContent, /Sapporo/);
    fresh.document.querySelector("[data-restart-route]").click();
    fresh.document.querySelector("[data-confirm-reset]").click();
    assert.equal(fresh.document.querySelector('[name=goal]:checked').value, "travel");
    assert.equal(fresh.document.querySelector('[name=budget]').value, "345678");
    assert.equal(fresh.document.querySelector('[name=city]').value, "sapporo");
    fresh.dom.window.close();
});

test("short trips avoid multi-region recommendations in every language", async () => {
    for (const language of ["ru", "en", "jp"]) {
        const context = await fixture(language);
        await completeRoute(context, { goal: "travel", tripDays: 2, city: "tokyo" });
        assert.doesNotMatch(context.document.querySelector('.route-result-head h2').textContent, /Киото|Kyoto|京都/);
        if (language !== "ru") assert.doesNotMatch(context.document.getElementById('routeResult').textContent, /[А-Яа-яЁё]/);
        context.dom.window.close();
    }
});

test("network failure leaves the save action retryable without losing the route", async () => {
    const context = await fixture();
    await completeRoute(context);
    context.window.JapanStartAccount = { ready: Promise.resolve(true), async saveItem() { throw new Error("offline"); } };
    context.document.querySelector('[data-save-route]').click();
    await tick();
    assert.equal(context.document.querySelector('[data-save-route]').disabled, false);
    assert.match(context.document.querySelector('.route-save-status').textContent, /Не удалось/);
    assert.ok(context.window.localStorage.getItem('jsgPersonalRouteResultV1'));
    context.dom.window.close();
});

test("account sync sends checklist imports with CSRF protection", async () => {
    const dom = new JSDOM("<!doctype html><p></p>", { url: "https://guide.example/", runScripts: "outside-only" });
    const calls = [];
    dom.window.fetch = async (path, options = {}) => {
        calls.push({ path, options });
        if (path === "/api/auth/me") return { ok: true, async json() { return { csrfToken: "csrf-test" }; } };
        return { ok: true };
    };
    runInContext(accountSyncSource, dom.getInternalVMContext());
    assert.equal(await dom.window.JapanStartAccount.saveChecklistItems([{ title: "One" }]), true);
    assert.equal(calls[1].path, "/api/checklist-items/import");
    assert.equal(calls[1].options.headers["X-CSRF-Token"], "csrf-test");
    assert.deepEqual(JSON.parse(calls[1].options.body), { items: [{ title: "One" }] });
    dom.window.close();
});

test("route layout has responsive wrapping and accessibility fallbacks", () => {
    assert.match(css, /repeat\(4,minmax\(0,1fr\)\)/);
    assert.match(css, /@media\(max-width:600px\)/);
    assert.match(css, /grid-template-columns: 1fr/);
    assert.match(css, /overflow-wrap: anywhere/);
    for (const preference of ["prefers-reduced-motion", "prefers-reduced-transparency", "forced-colors"]) assert.ok(css.includes(preference));
    assert.doesNotMatch(css, /\.route-app[^}]*height:\s*\d/);
});
