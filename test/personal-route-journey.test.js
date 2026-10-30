import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { closeFixtures, read, html, tick, fixture, setValue, completeRoute } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

test("study budget updates, resets stale quotes and localizes without losing the selected course", async () => {
    const context = await fixture();
    await completeRoute(context);
    const { document, window } = context;
    const set = (key, value) => setValue(window, document.querySelector(`#study-${key}`), String(value));
    assert.match(document.querySelector(".study-budget").textContent, /часть расходов/);
    set("school", "language-0");
    set("months", 24);
    set("tuition", 1600000);
    set("flight", 100000);
    set("setup", 200000);
    const plan = JSON.parse(window.localStorage.getItem("jsgPersonalRouteResultV1")).studyPlan;
    assert.equal(plan.months, 24);
    assert.equal(plan.tuition, 1600000);
    assert.equal(window.JSGStudyPlan.calculate(plan).total, 5524600);
    assert.doesNotMatch(document.querySelector(".study-budget").textContent, /часть расходов/);
    window.appI18n.changeLanguage("en");
    assert.equal(document.querySelector("#study-tuition").value, "1600000");
    assert.doesNotMatch(document.querySelector(".study-plan").textContent, /[А-Яа-яЁё]/);
    window.appI18n.changeLanguage("jp");
    assert.doesNotMatch(document.querySelector(".study-plan").textContent, /[А-Яа-яЁё]/);
    assert.equal(document.querySelector("#study-months").value, "24");
    set("city", "Kyoto");
    assert.equal(document.querySelector("#study-tuition").value, "");
    assert.equal(document.querySelector("#study-rent").value, "41000");
    set("tuition", 1500000);
    set("months", 12);
    assert.equal(document.querySelector("#study-tuition").value, "");
    set("tuition", 900000);
    document.querySelector("[data-study-school]").click();
    assert.equal(document.querySelector("#study-school").value, document.querySelector("[data-study-school]").dataset.studySchool);
    assert.equal(document.querySelector("#study-tuition").value, "");
    assert.deepEqual(context.errors, []);
    context.dom.window.close();
});

test("overview uses existing totals, reveals the next action and prints a summary without losing detail states", async () => {
    const ctx = await fixture(); await completeRoute(ctx, { city: 'kyoto' });
    const { document: d, window: w } = ctx;
    d.querySelector('[data-flow-step="2"]').click();
    const overview = d.querySelector('#route-overview');
    assert.equal(overview.dataset.flowAt, '2');
    assert.equal(d.querySelector('.study-budget').closest('details').open, false);
    assert.equal(d.querySelector('.study-continuation').closest('details').open, false);
    assert.match(overview.textContent, /Пока известна/);
    overview.querySelector('[data-overview-next]').click();
    assert.equal(d.querySelector('.school-inquiry').open, true);
    for (const [id, value] of [['tuition', 800000], ['flight', 80000], ['setup', 100000]]) setValue(w, d.getElementById(`study-${id}`), String(value));
    const state = JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan;
    const budget = w.JSGRouteBudget.calculate(state, w.JSGStudyPlan.schools(w.JSGGuideCatalog).find(s => s.id === state.school));
    assert.equal(d.querySelector('.overview-money > div:last-child dd').textContent.replace(/\D/g, ''), String(budget.total));
    const detailStates = [...d.querySelectorAll('#routeResult details')].map(el => [el, el.open]);
    w.print = () => { assert.equal(d.body.classList.contains('route-summary-print'), true); w.dispatchEvent(new w.Event('beforeprint')); };
    d.querySelector('[data-overview-print]').click();
    assert.equal(d.body.classList.contains('route-summary-print'), true);
    w.dispatchEvent(new w.Event('afterprint'));
    assert.equal(d.body.classList.contains('route-summary-print'), false);
    for (const [el, open] of detailStates) assert.equal(el.open, open);
    assert.ok(d.querySelector('.overview-next-print').textContent.length > 0);
    for (const lang of ['en', 'jp']) { w.appI18n.changeLanguage(lang); assert.doesNotMatch(d.getElementById('route-overview').textContent, /[А-Яа-яЁё]/); }
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();
});

test("overview uses whole-path totals and blocks a misleading total when stages overlap", async () => {
    const ctx = await fixture(); await completeRoute(ctx, { city: 'kyoto' });
    const { document: d, window: w } = ctx;
    const check = d.querySelector('[name="continuation-enabled"]'); check.checked = true; check.dispatchEvent(new w.Event('change', { bubbles: true }));
    const set = (name, value) => setValue(w, d.querySelector(`[name="continuation-${name}"]`), String(value));
    set('school', 'college-0'); set('start', '2030-04'); set('fullTuition', 2600000); set('transition', 100000);
    let state = JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan;
    let path = w.JSGStudyContinuation.calculate(state);
    assert.equal(d.querySelector('.overview-money > div:last-child dd').textContent.replace(/\D/g, ''), String(path.total));
    assert.equal(d.querySelectorAll('.overview-legs li').length, 2);
    set('start', '2020-01');
    assert.match(d.querySelector('#route-overview').textContent, /пересекаются/);
    assert.equal(d.querySelector('.overview-money > div:last-child dd').textContent, 'Не рассчитано');
    d.querySelector('[data-flow-step="2"]').click();
    d.querySelector('[data-overview-next]').click();
    assert.equal(d.activeElement.name, 'continuation-start');
    assert.equal(d.querySelector('.study-continuation').closest('details').open, true);
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();
});

test("visual budget is a faithful grouping, including partial costs, ranges, gaps and zero amounts", async () => {
    const ctx = await fixture();
    try {
        await completeRoute(ctx, {city: "kyoto"});
        const {document: d, window: w} = ctx;
        const check = () => {
            const answers = JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
            const data = w.JSGRouteOverview.model(answers.studyPlan, answers);
            const groups = w.JSGRouteOverview.breakdown(data);
            if (data.budget && (!data.path || data.path.status === "ready")) {
                assert.equal(groups.reduce((sum, group) => sum + group.high, 0), data.total);
                assert.equal(groups.reduce((sum, group) => sum + group.low, 0), data.totalLow);
                assert.equal(d.querySelectorAll("[data-budget-group]").length, groups.length);
                const bar = d.querySelector(".overview-cost-bar");
                if (bar) assert.equal([...bar.children].reduce((sum, part) => sum + Number(part.style.flexGrow), 0), data.total);
                if (!data.complete) assert.ok(groups.some(group => group.missing));
                assert.doesNotMatch(d.querySelector(".overview-breakdown").textContent, /NaN|undefined|Infinity/);
            } else { assert.equal(groups.length, 0); assert.equal(d.querySelector(".overview-breakdown"), null); }
            return {data, groups};
        };
        const initial = check();
        assert.equal(initial.data.complete, false);
        assert.equal(d.querySelector('[data-budget-group="arrival"] dd').textContent, "Уточнить сумму");
        // Known positive fees plus unconfirmed additional school charges stay partial.
        assert.match(d.querySelector('[data-budget-group="tuition"] dd').textContent, /известная часть/);
        for (const [key, value] of [["tuition",800000],["flight",0],["setup",0]]) setValue(w, d.getElementById(`study-${key}`), String(value));
        assert.equal(check().data.complete, true);
        assert.equal(d.querySelector('[data-budget-group="arrival"]').dataset.incomplete, "false");
        assert.match(d.querySelector('[data-budget-group="arrival"] dd').textContent, /0/);
        const enabled = d.querySelector('[name="continuation-enabled"]'); enabled.click();
        check();
        const set = (key, value) => setValue(w, d.querySelector(`[name="continuation-${key}"]`), String(value));
        set("school", "college-0"); set("start", "2030-04");
        assert.equal(check().data.complete, false);
        assert.ok(check().groups.find(group => group.key === "gap"));
        set("fullTuition", 2600000); set("transition", 100000);
        assert.equal(check().data.complete, true);
        set("rent", "");
        const partial = check();
        assert.equal(partial.groups.find(group => group.key === "rent").missing, true);
        assert.match(d.querySelector('[data-budget-group="rent"] dd').textContent, /известная часть/);
        set("start", "2020-01"); check();
        assert.equal(d.querySelector(".overview-money > div:last-child dd").textContent, "Не рассчитано");
        await completeRoute(ctx, {goal: "travel"});
        assert.equal(d.querySelector(".overview-breakdown"), null);
        assert.deepEqual(ctx.errors, []);
    } finally {ctx.dom.window.close();}
});

test("visual itinerary edits existing stages without losing data and translates all new labels", async () => {
    const ctx = await fixture();
    try {
        const {document: d, window: w} = ctx;
        await completeRoute(ctx, {city: "kyoto", chooseSchool: false});
        setValue(w, d.getElementById("study-school"), "language-5");
        d.querySelector('[data-flow-step="2"]').click();
        const image = d.querySelector(".overview-city-image");
        assert.equal(image.getAttribute("src"), "assets/images/travel/kyoto-card.webp");
        assert.equal(image.alt, "");
        assert.ok((await read(image.getAttribute("src"))).length > 0);
        const saved = w.localStorage.getItem("jsgPersonalRouteResultV1");
        d.querySelector('[data-overview-edit="first"]').click();
        assert.equal(d.getElementById("routeResult").dataset.flowStage, "0");
        assert.equal(d.activeElement.id, "study-school");
        assert.equal(w.localStorage.getItem("jsgPersonalRouteResultV1"), saved);
        d.querySelector('[data-flow-step="2"]').click();
        d.querySelector('[name="continuation-enabled"]').click();
        d.querySelector('[data-overview-edit="second"]').click();
        assert.equal(d.activeElement.name, "continuation-school");
        assert.equal(d.querySelector(".study-continuation").closest("details").open, true);
        d.querySelector('[data-career-enabled]').click();
        d.querySelector(".study-career").open = false;
        d.querySelector('[data-overview-edit="career"]').click();
        assert.equal(d.querySelector(".study-career").open, true);
        assert.equal(d.querySelectorAll(".overview-leg").length, 3);
        assert.equal(d.querySelector(".overview-legs").dataset.count, "3");
        for (const lang of ["en", "jp", "ru"]) {
            w.appI18n.changeLanguage(lang);
            assert.equal(d.getElementById("study-school").value, "language-5");
            assert.equal(d.querySelectorAll(".overview-leg").length, 3);
            const overview = d.querySelector(".route-overview");
            if (lang !== "ru") assert.doesNotMatch(overview.textContent, /[А-Яа-яЁё]/);
            assert.ok(overview.querySelector(".overview-legs").getAttribute("aria-label"));
            for (const link of overview.querySelectorAll('a[target="_blank"]')) assert.match(link.rel, /noopener/);
        }
        assert.equal(d.querySelector(".route-overview").nextElementSibling.className, "route-result-actions");
        assert.deepEqual(ctx.errors, []);
    } finally {ctx.dom.window.close();}
});

test("two-stage path saves and restores, keeps the first school, translates and clears stale second-stage fees", async () => {
    const saved = [];
    const ctx = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem(item) { saved.push(item); return true; }, async saveChecklistItems() { return true; } } });
    await completeRoute(ctx, { city: "kyoto", chooseSchool: false });
    const { document: d, window: w } = ctx;
    setValue(w, d.getElementById('study-school'), 'language-5');
    const set = (key, value) => setValue(w, d.querySelector(`[name="continuation-${key}"]`), String(value));
    const check = d.querySelector('[name="continuation-enabled"]');
    assert.equal(check.checked, false); assert.equal(d.querySelector('[data-continuation-content]').hidden, true);
    check.checked = true; check.dispatchEvent(new w.Event('change', { bubbles: true }));
    set('type', 'university'); set('school', 'university-12'); set('start', '2030-04'); set('fullTuition', 5000000); set('transition', 0);
    assert.equal(d.getElementById('study-school').value, 'language-5');
    assert.equal(d.querySelector('.study-continuation').dataset.flowAt, '2');
    for (const lang of ['en', 'jp', 'ru']) {
        w.appI18n.changeLanguage(lang);
        assert.equal(d.querySelector('[name="continuation-school"]').value, 'university-12');
        assert.equal(d.querySelector('[name="continuation-fullTuition"]').value, '5000000');
        if (lang !== 'ru') assert.doesNotMatch(d.querySelector('.study-continuation').textContent, /[А-Яа-яЁё]/);
    }
    d.querySelector('[data-save-route]').click();
    assert.equal(d.querySelector('.study-continuation fieldset').disabled, true);
    await tick();
    assert.equal(d.querySelector('.study-continuation fieldset').disabled, false);
    assert.equal(saved[0].metadata.studyPathBudget.schoolId, 'university-12');
    const fresh = await fixture('en', { url: 'https://guide.example/personal-route.html?saved=study&edit=study#result', account: { async loadPersonalRoute() { return saved[0].metadata.answers; } } });
    assert.equal(fresh.document.querySelector('[name="continuation-fullTuition"]').value, '5000000');
    assert.equal(fresh.document.querySelector('[name="continuation-enabled"]').checked, true);
    set('city', 'Tokyo'); assert.equal(d.querySelector('[name="continuation-school"]').value, ''); assert.equal(d.querySelector('[name="continuation-fullTuition"]').value, '');
    assert.deepEqual(ctx.errors, []); assert.deepEqual(fresh.errors, []);
    ctx.dom.window.close(); fresh.dom.window.close();
});

test("study, university and work form one optional saved route without changing education or costs", async () => {
    const saved = [], checklists = [];
    const ctx = await fixture("ru", { url: "https://guide.example/personal-route.html?work=undecided", account: {
        ready: Promise.resolve(true), async saveItem(item) { saved.push(item); return true; },
        async saveChecklistItems(items) { checklists.push(items); return true; }
    } });
    const { document: d, window: w } = ctx;
    let fresh;
    try {
        await completeRoute(ctx, { city: "kyoto", education: "school", chooseSchool: false });
        assert.equal(new URL(w.location.href).searchParams.has("work"), false);
        assert.equal(d.querySelector("#study-career").hidden, true);
        setValue(w, d.getElementById("study-school"), "language-5");
        const toggle = field => { field.checked = !field.checked; field.dispatchEvent(new w.Event("change", { bubbles: true })); };
        toggle(d.querySelector('[name="continuation-enabled"]'));
        for (const [key, value] of Object.entries({ type: "university", school: "university-12", start: "2030-04", fullTuition: 5000000, transition: 0 })) {
            setValue(w, d.querySelector(`[name="continuation-${key}"]`), String(value));
        }
        const readAnswers = () => JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
        const before = readAnswers().studyPlan;
        const money = d.querySelector(".overview-money").textContent;
        assert.equal(d.querySelector("#study-career").open, false);
        assert.equal(d.querySelector("#study-career").dataset.flowAt, "2");
        toggle(d.querySelector("[data-career-enabled]"));
        assert.equal(d.querySelector('#study-career [data-quiz-value="baito"]'), null);
        d.querySelector('#study-career [data-quiz-value="ssw"]').click();
        setValue(w, d.querySelector('#study-career [data-work-sector]'), "rail");
        assert.equal(d.querySelector('[data-career-city]'), null);
        d.querySelector('#study-career [data-work-field="science"]').click();
        d.querySelector('#study-career [data-work-pick="osaka"]').click();
        const answers = readAnswers();
        assert.equal(answers.goal, "study"); assert.equal(answers.education, "school");
        assert.deepEqual(answers.studyPlan, before);
        assert.equal(answers.careerPlan.workTarget, "ssw"); assert.equal(answers.careerPlan.workSector, "rail");
        assert.equal(answers.careerPlan.city, "osaka");
        assert.equal(d.querySelectorAll(".overview-legs li").length, 3);
        assert.equal(d.querySelector(".overview-money").textContent, money);
        assert.match(d.querySelector(".overview-career").textContent, /Осака|Osaka/);
        assert.equal(w.JSGStudyCareer.summary(answers.studyPlan, answers, "ru").end, w.JSGStudyContinuation.calculate(answers.studyPlan).end);
        setValue(w, d.querySelector('[name="continuation-start"]'), "2031-04");
        assert.match(d.querySelector(".career-after").textContent, /2035/);
        for (const lang of ["en", "jp", "ru"]) {
            w.appI18n.changeLanguage(lang);
            assert.equal(d.querySelector('[data-career-enabled]').checked, true);
            assert.equal(d.querySelector('[data-career-city]'), null);
            assert.equal(d.querySelector('#study-career [data-work-region="osaka"]').dataset.selected, "true");
            assert.equal(readAnswers().careerPlan.city, "osaka");
            assert.equal(d.querySelector('[data-work-sector]').value, "rail");
            assert.equal(d.querySelector('[name="continuation-school"]').value, "university-12");
            assert.equal(d.querySelectorAll("#work-guide").length, 1);
            if (lang !== "ru") assert.doesNotMatch(d.querySelector("#study-career").textContent, /[А-Яа-яЁё]/);
        }
        d.querySelector('[data-save-route]').click();
        assert.equal(d.querySelector('[data-career-enabled]').disabled, true);
        assert.equal(d.querySelector('#study-career [data-work-pick="osaka"]').disabled, true);
        await tick();
        assert.equal(saved[0].itemKey, "personal:study");
        assert.equal(saved[0].metadata.answers.careerPlan.workSector, "rail");
        assert.match(saved[0].metadata.note, /Работа после учёбы/);
        assert.equal(saved[0].metadata.studyPathBudget.total, w.JSGStudyContinuation.calculate(readAnswers().studyPlan).total);
        assert.equal(checklists[0].length, 9);
        assert.equal(checklists[0].filter(t => t.itemKey.includes(":career:")).length, 3);
        fresh = await fixture("en", { url: "https://guide.example/personal-route.html?saved=study&edit=study#result", account: { async loadPersonalRoute() { return saved[0].metadata.answers; } } });
        assert.equal(fresh.document.querySelector('[data-career-enabled]').checked, true);
        assert.equal(fresh.document.querySelector('[data-work-sector]').value, "rail");
        assert.equal(fresh.document.getElementById('study-school').value, "language-5");
        assert.equal(fresh.document.querySelectorAll(".overview-legs li").length, 3);
        assert.deepEqual(ctx.errors, []); assert.deepEqual(fresh.errors, []);
    } finally { ctx.dom.window.close(); fresh?.dom.window.close(); }
});

test("career stage can be removed and restored, uses no automatic work date and is safe for direct university study", async () => {
    const ctx = await fixture(); const { document: d, window: w } = ctx;
    try {
        await completeRoute(ctx, { city: "kyoto", japanese: "n2", studyTarget: "university", languagePath: "skip" });
        const firstSchool = d.getElementById("study-school").value;
        assert.match(firstSchool, /^university-/);
        const toggle = () => { const field = d.querySelector('[data-career-enabled]'); field.checked = !field.checked; field.dispatchEvent(new w.Event("change", { bubbles: true })); };
        toggle(); d.querySelector('#study-career [data-quiz-value="company"]').click();
        assert.equal(d.querySelectorAll(".overview-legs li").length, 2);
        const readAnswers = () => JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
        const before = readAnswers().studyPlan;
        const careerKeys = w.JSGStudyCareer.tasks(readAnswers(), "ru").map(t => t.itemKey).join();
        d.querySelector('#study-career [data-quiz-value="ssw"]').click();
        assert.equal(w.JSGStudyCareer.tasks(readAnswers(), "ru").map(t => t.itemKey).join(), careerKeys);
        d.querySelector('#study-career [data-quiz-value="company"]').click();
        assert.equal(w.JSGStudyCareer.summary(before, readAnswers(), "ru").end, w.JSGStudyPlan.calculate(before).end);
        toggle();
        assert.equal(d.querySelector(".overview-career"), null);
        assert.equal(w.JSGStudyCareer.tasks(readAnswers(), "ru").length, 0);
        assert.equal(d.querySelector(".career-content").hidden, true);
        assert.deepEqual(readAnswers().studyPlan, before);
        toggle();
        assert.equal(readAnswers().careerPlan.workTarget, "company");
        assert.equal(d.getElementById("study-school").value, firstSchool);
        const malformed = w.JSGStudyCareer.normalize({ enabled: "true", workTarget: "baito", city: "<script>" });
        assert.equal(malformed.enabled, false); assert.equal(malformed.workTarget, "undecided"); assert.equal(malformed.city, "any");
        const study = { ...before, school: "language-5", city: "Kyoto", confirmed: true, continuation: { enabled: true } };
        assert.equal(w.JSGStudyCareer.summary(study, readAnswers(), "ru").end, null);
        assert.equal(w.JSGStudyCareer.summary(study, { ...readAnswers(), goal: "travel" }, "ru"), null);
        assert.deepEqual(ctx.errors, []);
    } finally { ctx.dom.window.close(); }
});

test("beginner plan keeps saving nearby, optional stages clear, field focus stable and reset cancellable", async () => {
    const ctx = await fixture(), { document: d, window: w } = ctx;
    try {
        await completeRoute(ctx, { city: "kyoto", japanese: "none", studyTarget: "university", chooseSchool: false });
        assert.match(d.querySelector(".flow-hint").textContent, /Выбери срок/);
        setValue(w, d.getElementById("study-school"), "language-5");
        w.JSGRouteFlow.go(2);
        const overview = d.querySelector(".route-overview"), actions = d.querySelector(".route-result-actions");
        assert.equal(overview.nextElementSibling, actions);
        assert.equal(actions.nextElementSibling.className, "flow-future");
        assert.match(d.querySelector(".flow-future").textContent, /Колледж или университет после языковой школы/);
        assert.equal(d.querySelector(".overview-clarifications").open, false);
        assert.match(overview.textContent, /Расчёт неполный/);
        assert.equal(d.querySelector(".flow-edit").hidden, true);
        const enabled = d.querySelector("[data-career-enabled]");
        enabled.focus(); enabled.checked = true; enabled.dispatchEvent(new w.Event("change", { bubbles: true }));
        assert.equal(d.activeElement, enabled);
        d.querySelector('#study-career [data-quiz-value="ssw"]').click();
        const field = d.querySelector("[data-work-sector]");
        assert.equal(field.closest("label").hidden, false);
        assert.equal(d.querySelector(".career-guide-details").open, false);
        assert.equal(d.querySelectorAll("[data-work-sector]").length, 1);
        field.focus(); setValue(w, field, "accommodation");
        assert.equal(d.activeElement, field);
        for (const lang of ["en", "jp", "ru"]) {
            w.appI18n.changeLanguage(lang);
            assert.equal(d.querySelector("[data-work-sector]").value, "accommodation");
            assert.equal(d.querySelector(".career-guide-details").open, false);
            if (lang !== "ru") assert.doesNotMatch(d.querySelector(".flow-future").textContent, /[А-Яа-яЁё]/);
        }
        const before = w.localStorage.getItem("jsgPersonalRouteResultV1");
        d.querySelector("[data-restart-route]").click();
        assert.equal(d.querySelector(".route-reset-dialog").open, true);
        assert.match(d.querySelector(".route-reset-dialog").textContent, /черновика будут сброшены/);
        assert.equal(d.activeElement,d.querySelector("[data-cancel-reset]"));
        d.querySelector("[data-cancel-reset]").click(); await tick();
        assert.equal(w.localStorage.getItem("jsgPersonalRouteResultV1"), before);
        assert.equal(d.getElementById("routeResult").hidden, false);
        d.querySelector("[data-restart-route]").click(); d.querySelector("[data-confirm-reset]").click();
        assert.equal(d.getElementById("routeResult").hidden, true);
        assert.deepEqual(ctx.errors, []);
    } finally { ctx.dom.window.close(); }
});
