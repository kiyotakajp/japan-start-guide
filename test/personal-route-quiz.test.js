import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { closeFixtures, read, html, css, tick, fixture, setValue, completeRoute } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

test("wizard validates each step and switches between relocation and travel questions", async () => {
    const context = await fixture();
    const { dom, document } = context;
    document.getElementById("routeNext").click();
    assert.equal(document.querySelector('[data-route-step="1"]').hidden, false);
    assert.equal(document.getElementById("routeFormError").hidden, false);
    document.querySelector('[name="goal"][value="travel"]').click();
    document.getElementById("routeNext").click();
    assert.equal(document.querySelector("[data-travel-profile]").hidden, false);
    assert.equal(document.querySelector("[data-relocation-profile]").hidden, true);
    assert.equal(document.querySelector("[name=japanese]").disabled, true);
    assert.equal(document.querySelector("[name=travelStyle]").disabled, false);
    assert.equal(document.getElementById("routeProgressBar").dataset.step, "2");
    dom.window.close();
});

test("first-time quiz shows one question, keeps keyboard focus and localizes choices without losing answers", async () => {
    const ctx = await fixture(); const { document: d, window: w } = ctx;
    try {
        const style = d.createElement("style"); style.textContent = await read("assets/css/route-quiz.css"); d.head.append(style);
        const form = d.getElementById("routeForm");
        assert.equal(form.dataset.quizQuestion, "goal");
        assert.equal(form.elements.targetDate.value, "");
        d.querySelector('[name=goal][value=study]').click(); d.getElementById("routeNext").click();
        assert.equal(form.dataset.quizQuestion, "studyTarget");
        assert.equal(d.activeElement.id, "quiz-question-studyTarget");
        assert.equal(d.querySelectorAll('[data-quiz-options]:not([hidden])').length, 1);
        d.querySelector('[data-quiz-options=studyTarget] [data-quiz-value=university]').click();
        d.getElementById("routeNext").click();
        assert.equal(form.dataset.quizQuestion, "japanese");
        d.getElementById("routeNext").click();
        assert.equal(d.getElementById("routeFormError").hidden, false);
        assert.ok(d.activeElement.matches('[data-quiz-options=japanese] button'));
        d.querySelector('[data-quiz-options=japanese] [data-quiz-value=n5]').click();
        assert.match(d.getElementById("routeLanguageAdvice").textContent, /N2–N1/);
        assert.equal(form.elements.studyTarget.value, "university");
        for (const lang of ["en", "jp", "ru"]) {
            w.appI18n.changeLanguage(lang);
            assert.equal(form.dataset.quizQuestion, "japanese");
            assert.equal(form.elements.japanese.value, "n5");
            assert.equal(d.querySelector('[data-quiz-options=japanese] [aria-pressed=true]').dataset.quizValue, "n5");
            assert.equal(d.querySelectorAll('[data-route-step]:not([hidden])').length, 1);
            if (lang !== "ru") {
                assert.doesNotMatch(d.querySelector('[data-quiz-options=japanese]').textContent, /[А-Яа-яЁё]/);
                assert.doesNotMatch(d.querySelector('[data-route-step]:not([hidden]) h2').textContent, /[А-Яа-яЁё]/);
            }
        }
        d.getElementById("routeNext").click();
        assert.equal(form.dataset.quizQuestion, "japanese", "N5 university route asks for preparation first");
        assert.equal(d.getElementById("routeFormError").hidden, false);
        d.querySelector('[data-quiz-options=japanese] [data-quiz-value=n2]').click();
        d.getElementById("routeNext").click();
        assert.equal(form.dataset.quizQuestion, "studyTeaching");
        d.querySelector('[data-quiz-options=studyTeaching] [data-quiz-value=japanese]').click();
        d.getElementById("routeNext").click();
        assert.equal(form.dataset.quizQuestion, "english");
        d.querySelector('[data-quiz-options=english] [data-quiz-value=unknown]').click();
        d.getElementById("routeNext").click();
        assert.equal(form.dataset.quizQuestion, "education");
        assert.equal(w.getComputedStyle(d.getElementById("routeLanguageAdvice")).display, "none");
        assert.equal(form.elements.experience.disabled, true);
        d.querySelector('[data-quiz-edit=studyTarget]').click();
        assert.equal(form.dataset.quizQuestion, "studyTarget");
        assert.equal(form.elements.japanese.value, "n2");
        assert.deepEqual(ctx.errors, []);
    } finally { ctx.dom.window.close(); }
});

test("unfinished quiz resumes the same question and back navigation retains values", async () => {
    const original = await fixture(); const d = original.document;
    d.querySelector('[name=goal][value=travel]').click(); d.getElementById("routeNext").click();
    d.querySelector('[data-quiz-options=travelStyle] [data-quiz-value=culture]').click();
    d.getElementById("routeNext").click();
    setValue(original.window, d.querySelector('[name=tripDays]'), "14");
    d.getElementById("routeNext").click();
    const draft = JSON.parse(original.window.localStorage.getItem("jsgPersonalRouteDraftV1"));
    assert.equal(draft.__question, "city"); original.dom.window.close();
    const restored = await fixture("jp", {storage:{jsgPersonalRouteDraftV1:draft}});
    try {
        const form = restored.document.getElementById("routeForm");
        assert.equal(form.dataset.quizQuestion, "city");
        assert.equal(form.elements.tripDays.value, "14");
        assert.equal(form.elements.travelStyle.value, "culture");
        assert.equal(form.elements.age.disabled, true);
        restored.document.getElementById("routeBack").click();
        assert.equal(form.dataset.quizQuestion, "tripDays");
        assert.equal(form.elements.tripDays.value, "14");
        assert.equal(restored.document.querySelector('.route-progress').getAttribute('aria-valuemax'), "7");
        assert.deepEqual(restored.errors, []);
    } finally { restored.dom.window.close(); }
});

test("unknown budget and arrival date stay unknown in recommendations, study costs and saved routes", async () => {
    for (const language of ["ru", "en", "jp"]) {
        for (const goal of ["study", "work", "move", "travel"]) {
            const saved = [];
            const account = {ready: Promise.resolve(true), saveItem: async item => {saved.push(item); return true;}, saveChecklistItems: async () => true};
            const ctx = await fixture(language, {account});
            try {
                await completeRoute(ctx, {goal, japanese:"n2", city:"kyoto", budget:null, targetDate:"", chooseSchool:false});
                const stored = JSON.parse(ctx.window.localStorage.getItem("jsgPersonalRouteResultV1"));
                assert.equal(stored.budget, null); assert.equal(stored.budgetUnknown, true);
                assert.equal(stored.targetDate, ""); assert.equal(stored.targetUnknown, true);
                assert.doesNotMatch(ctx.document.querySelector(".route-facts").textContent, /NaN|Invalid Date/);
                assert.ok(ctx.window.JSGRouteMatcher.match(stored,ctx.window.JSGGuideCatalog).items.every(item => item.budget === null));
                if (goal === "study") {
                    assert.equal(stored.studyPlan.funds, null);
                    assert.equal(ctx.document.getElementById("study-start").value, "");
                } else {
                    ctx.document.querySelector('[data-save-route]').click(); await tick();
                    assert.equal(saved.length,1); assert.equal(saved[0].metadata.answers.budget,null);
                    const fresh = await fixture(language,{url:`https://guide.example/personal-route.html?saved=${goal}#result`,account:{ready:Promise.resolve(true),loadPersonalRoute:async()=>saved[0].metadata.answers}});
                    assert.equal(fresh.document.getElementById("routeResult").hidden,false);
                    assert.deepEqual(fresh.errors,[]); fresh.dom.window.close();
                }
                assert.deepEqual(ctx.errors, []);
            } finally { ctx.dom.window.close(); }
        }
    }
});

test("undated study can reach the summary, save, restore and add or clear a date in every language", async () => {
    for (const language of ["ru", "en", "jp"]) {
        const saved = [], tasks = [];
        const account = { ready: Promise.resolve(true), saveItem: async item => { saved.push(item); return true; }, saveChecklistItems: async items => { tasks.push(...items); return true; } };
        const ctx = await fixture(language, { account }), { document: d, window: w } = ctx;
        try {
            await completeRoute(ctx, { city: "kyoto", targetDate: "", japanese: "none", studyTarget: "college" });
            w.JSGRouteFlow.go(1);
            assert.equal(d.getElementById("study-start").required, false);
            assert.ok(d.getElementById("study-start-hint").textContent);
            d.querySelector("[data-flow-next]").click();
            assert.equal(d.getElementById("routeResult").dataset.flowStage, "2");
            assert.match(d.querySelector(".route-overview").textContent, /Предварительный план|Preliminary plan|概算プラン/);
            assert.equal(d.querySelector(".route-academic-calendar").hidden, true);
            assert.doesNotMatch(d.querySelector(".route-overview").textContent, /NaN|Invalid Date|undefined/);
            const answers = () => JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
            const budget = w.JSGRouteBudget.calculate(answers().studyPlan, w.JSGStudyPlan.schools(w.JSGGuideCatalog).find(s => s.id === answers().studyPlan.school));
            assert.ok(budget.total > 0); assert.equal(budget.end, null); assert.equal(budget.monthlySavings, null);
            d.querySelector("[data-save-route]").click(); await tick();
            assert.equal(saved.length, 1);
            assert.equal(saved[0].metadata.answers.studyPlan.start, "");
            assert.equal(saved[0].metadata.studyBudget.end, null);
            assert.ok(tasks.every(task => task.dueDate === null));
            const fresh = await fixture(language, { url: "https://guide.example/personal-route.html?saved=study#result", account: { ready: Promise.resolve(true), loadPersonalRoute: async () => saved[0].metadata.answers } });
            try {
                assert.equal(fresh.document.getElementById("routeResult").dataset.flowStage, "2");
                assert.equal(fresh.document.getElementById("study-start").value, "");
                assert.deepEqual(fresh.errors, []);
            } finally { fresh.dom.window.close(); }
            w.JSGRouteFlow.go(1);
            setValue(w, d.getElementById("study-start"), "2028-04");
            assert.equal(answers().targetUnknown, false);
            assert.equal(d.querySelector(".route-academic-calendar").hidden, false);
            d.querySelector("[data-date-later]").click();
            assert.equal(answers().targetUnknown, true);
            assert.equal(answers().targetDate, "");
            assert.equal(answers().studyPlan.start, "");
            w.appI18n.changeLanguage(language === "en" ? "jp" : "en"); await tick();
            assert.equal(d.getElementById("study-start").value, "");
            w.JSGRouteFlow.go(2);
            assert.equal(d.getElementById("routeResult").dataset.flowStage, "2");
            assert.deepEqual(ctx.errors, []);
        } finally { ctx.dom.window.close(); }
    }
});

test("course price messaging distinguishes matching tariffs, references and absent campus prices", async () => {
    for (const language of ["ru", "en", "jp"]) {
        const ctx = await fixture(language), { document: d, window: w } = ctx;
        try {
            await completeRoute(ctx, { city: "kyoto", targetDate: "", japanese: "none", studyTarget: "language", chooseSchool: false });
            const schools = w.JSGStudyPlan.schools(w.JSGGuideCatalog);
            const select = name => setValue(w, d.getElementById("study-school"), schools.find(s => s.name === name).id);
            select("GenkiJACS"); w.JSGRouteFlow.go(1);
            const status = () => d.querySelector(".flow-course-status");
            const receipt = () => d.querySelector(".study-quick-receipt");
            assert.equal(status().dataset.feeStatus, "missing");
            assert.equal(receipt().querySelector(".tuition-amount"), null);
            assert.doesNotMatch(receipt().textContent, /1[,. ]?380[,. ]?000|Ориентировочная сумма|An estimate only/);
            assert.match(receipt().querySelector("a").href, /^https:\/\//);
            w.JSGRouteFlow.go(2);
            assert.match(d.querySelector(".overview-issues").textContent, /учёба|study fees|学費/);
            assert.match(d.querySelector(".overview-missing-tuition").textContent, /не включена|not included|含まれていません/);
            assert.match(d.querySelector("[data-overview-next]").textContent, /Запросить|Ask the school|問い合わせ/);
            select("ISI Japanese Language School");
            assert.equal(status().dataset.feeStatus, "reference");
            assert.ok(receipt().querySelector(".tuition-amount"));
            select("ARC Tokyo Japanese Language School");
            setValue(w, d.getElementById("study-start"), "2027-04");
            setValue(w, d.querySelector('[name="feeOption"]'), "arc-kyoto-culture");
            assert.equal(status().dataset.feeStatus, "exact");
            assert.equal(status().hidden, false);
            assert.equal(receipt().querySelector(".tuition-amount").textContent.replace(/\D/g, ""), "947340");
            setValue(w, d.getElementById("study-months"), "24");
            setValue(w, d.querySelector('[name="feeOption"]'), "arc-kyoto");
            assert.equal(status().dataset.feeStatus, "exact");
            assert.equal(receipt().querySelector(".tuition-amount").textContent.replace(/\D/g, ""), "1775010");
            setValue(w, d.getElementById("study-months"), "15");
            assert.equal(status().dataset.feeStatus, "missing");
            assert.equal(receipt().querySelector(".tuition-amount"), null);
            if (language !== "ru") assert.doesNotMatch(status().textContent + receipt().textContent, /[А-Яа-яЁё]/);
            assert.deepEqual(ctx.errors, []);
        } finally { ctx.dom.window.close(); }
    }
});

test("zero budget is an explicit amount, not an unknown budget or an affordable route", async () => {
    const ctx = await fixture();
    try {
        await completeRoute(ctx,{goal:"travel",budget:0});
        const saved=JSON.parse(ctx.window.localStorage.getItem("jsgPersonalRouteResultV1"));
        assert.equal(saved.budget,0); assert.equal(saved.budgetUnknown,false);
        const matches=ctx.window.JSGRouteMatcher.match(saved,ctx.window.JSGGuideCatalog);
        assert.equal(matches.alternatives,true);
        assert.ok(matches.items.every(item=>item.budget===false));
    } finally {ctx.dom.window.close();}
});

test("unknown choices can be replaced; date shortcuts require an explicit click and preserve validation", async () => {
    const ctx=await fixture(); const {document:d,window:w}=ctx, form=d.getElementById("routeForm");
    try {
        d.querySelector('[name=goal][value=travel]').click(); d.getElementById("routeNext").click();
        d.querySelector('[data-quiz-options=travelStyle] [data-quiz-value=classic]').click(); d.getElementById("routeNext").click();
        setValue(w,form.elements.tripDays,"7");
        d.getElementById("routeNext").click();
        d.querySelector('[data-quiz-options=city] [data-quiz-value=any]').click(); d.getElementById("routeNext").click();
        assert.equal(form.dataset.quizQuestion,"targetDate");
        d.getElementById("routeNext").click(); assert.equal(form.dataset.quizQuestion,"targetDate");
        d.querySelector('[data-quiz-unknown=targetDate]').click();
        assert.equal(form.elements.targetDate.required,false);
        d.querySelector('[data-quiz-months="12"]').click();
        const now=new w.Date();
        assert.equal(form.elements.targetDate.value,`${now.getFullYear()+1}-${String(now.getMonth()+1).padStart(2,"0")}`);
        assert.equal(form.elements.targetUnknown.value,"false");
        assert.equal(form.elements.targetDate.required,true);
        d.getElementById("routeNext").click();
        d.querySelector('[data-quiz-unknown=budget]').click();
        assert.equal(form.elements.budget.required,false);
        for(const invalid of ["-1","0.5","50000001"]) {
            setValue(w,form.elements.budget,invalid); d.getElementById("routeNext").click();
            assert.equal(form.dataset.quizQuestion,"budget"); assert.equal(d.getElementById("routeFormError").hidden,false);
        }
        setValue(w,form.elements.budget,"350000");
        assert.equal(form.elements.budgetUnknown.value,"false");
        d.getElementById("routeNext").click(); assert.equal(form.dataset.quizQuestion,"companions");
        d.querySelector('[data-quiz-options=companions] [data-quiz-value=solo]').click(); d.getElementById("routeNext").click();
        assert.equal(d.getElementById("routeResult").hidden,false);
        const saved=JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1")); assert.equal(saved.budget,350000);
        assert.deepEqual(ctx.errors,[]);
    } finally {ctx.dom.window.close();}
});

test("guided result shows school, course and budget one at a time without losing data", async () => {
    const ctx = await fixture(); const { document: d, window: w } = ctx;
    await completeRoute(ctx, { city: "kyoto", targetDate: "2028-01", chooseSchool: false });
    const result = d.getElementById("routeResult");
    const css = d.createElement("style"); css.textContent = await read("assets/css/route-flow.css"); d.head.append(css);
    assert.ok(css.sheet.cssRules.length > 20);
    assert.equal(result.dataset.flowStage, "0");
    assert.equal(d.querySelector("#schoolCompare").closest("details").open, false);
    assert.ok(d.querySelector(".study-budget").classList.contains("flow-off"));
    assert.equal(w.getComputedStyle(d.querySelector(".study-budget")).display, "none");
    d.querySelector("[data-flow-next]").click();
    assert.equal(result.dataset.flowStage, "0");
    assert.match(d.querySelector(".flow-status").textContent, /выбери/);
    d.querySelector('[data-study-school="language-10"]').click();
    assert.equal(result.dataset.flowStage, "1");
    assert.ok(d.querySelector(".route-catalog").classList.contains("flow-off"));
    assert.equal(w.getComputedStyle(d.querySelector(".route-catalog")).display, "none");
    assert.equal(d.querySelector('[data-flow-step="1"]').getAttribute("aria-current"), "step");
    assert.equal(d.querySelector(".study-tariff").closest("details").open, false);
    setValue(w, d.getElementById("study-months"), "24");
    d.querySelector("[data-flow-next]").click();
    assert.equal(result.dataset.flowStage, "2");
    assert.equal(d.querySelector(".study-budget").classList.contains("flow-off"), false);
    assert.equal(d.querySelector(".route-result-actions").classList.contains("flow-off"), false);
    assert.equal(d.querySelector("[data-flow-expenses]").open, false);
    assert.equal(d.querySelector(".study-timeline").closest("details").open, false);
    d.querySelector("[data-flow-expenses]").open = true;
    setValue(w, d.getElementById("study-flight"), "120000");
    const before = d.getElementById("study-tuition").value;
    d.querySelector("[data-flow-back]").click();
    assert.equal(result.dataset.flowStage, "1");
    assert.equal(d.getElementById("study-months").value, "24");
    assert.equal(d.getElementById("study-flight").value, "120000");
    assert.equal(d.getElementById("study-tuition").value, before);
    for (const lang of ["en", "jp", "ru"]) {
        w.appI18n.changeLanguage(lang); await tick();
        assert.equal(result.dataset.flowStage, "1");
        assert.equal(d.getElementById("study-flight").value, "120000");
        if (lang !== "ru") assert.doesNotMatch(result.textContent, /[А-Яа-яЁё]/);
    }
    setValue(w, d.getElementById("study-start"), "");
    d.querySelector("[data-flow-next]").click();
    assert.equal(result.dataset.flowStage, "2");
    assert.match(d.querySelector(".route-overview").textContent, /Предварительный план · без даты/);
    d.querySelector('[data-flow-step="0"]').click();
    setValue(w, d.getElementById("study-city"), "Tokyo");
    assert.equal(result.dataset.flowStage, "0");
    assert.equal(d.querySelector(".route-catalog").parentElement, result);
    assert.equal(d.querySelector(".route-catalog").classList.contains("flow-off"), false);
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();
});

test("guided state does not leak into travel and print temporarily opens the full plan", async () => {
    const ctx = await fixture(); const { document: d, window: w } = ctx;
    await completeRoute(ctx, { city: "kyoto" });
    const details = [...d.querySelectorAll("#routeResult details")];
    const original = details.map(el => el.open);
    w.dispatchEvent(new w.Event("beforeprint"));
    assert.ok(details.every(el => el.open));
    w.dispatchEvent(new w.Event("afterprint"));
    assert.deepEqual(details.map(el => el.open), original);
    d.querySelector("[data-restart-route]").click();
    d.querySelector("[data-confirm-reset]").click();
    await completeRoute(ctx, { goal: "travel" });
    assert.equal(d.getElementById("routeResult").classList.contains("route-guided"), false);
    assert.equal(d.querySelector(".flow-progress"), null);
    assert.equal(d.querySelector(".route-next").closest("details"), null);
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();
});
