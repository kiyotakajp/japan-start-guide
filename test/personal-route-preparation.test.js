import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { closeFixtures, html, tick, fixture, setValue, completeRoute } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

test("language-school CTA opens school choice immediately, preserves the work goal and resumes after reload", async t => {
    for (const language of ["ru", "en", "jp"]) {
        const ctx = await fixture(language); t.after(() => ctx.dom.window.close());
        const { document: d, window: w } = ctx, form = d.getElementById("routeForm");
        d.querySelector('[name=goal][value=work]').click(); d.getElementById("routeNext").click();
        setValue(w, form.elements.workTarget, "company"); d.getElementById("routeNext").click();
        assert.equal(form.dataset.quizQuestion, "japanese");
        setValue(w, form.elements.japanese, "none");
        const button = d.querySelector('#routeLanguageAdvice [data-language-path="school"]');
        assert.equal(button.closest(".quiz-off"), null);
        button.click();
        assert.equal(form.dataset.quizQuestion, "languageSchool");
        assert.equal(form.elements.goal.value, "work");
        assert.equal(form.elements.workTarget.value, "company");
        assert.equal(form.elements.japanese.value, "none");
        assert.equal(form.elements.languagePath.value, "school");
        assert.equal(d.activeElement.id, "quiz-question-languageSchool");
        assert.equal(form.elements.languageSchool.value, "");
        d.getElementById('routeNext').click();
        assert.equal(form.dataset.quizQuestion, 'languageSchool', 'a school or explicit deferral is required');
        assert.equal(d.activeElement.id, 'quizSchoolCity');
        assert.equal(d.getElementById("routeResult").hidden, true, "do not invent the remaining answers");
        const draft = JSON.parse(w.localStorage.getItem("jsgPersonalRouteDraftV1"));
        assert.equal(draft.__question, "languageSchool");
        const resumed = await fixture(language, { storage: { jsgPersonalRouteDraftV1: draft } }); t.after(() => resumed.dom.window.close());
        assert.equal(resumed.document.getElementById("routeForm").dataset.quizQuestion, "languageSchool");
        assert.equal(resumed.document.getElementById("routeForm").elements.languagePath.value, "school");
        d.getElementById("routeBack").click();
        assert.equal(d.querySelector('#routeLanguageAdvice [data-language-path="skip"]'), null);
        setValue(w, form.elements.japanese, "n2");
        d.querySelector('#routeLanguageAdvice [data-language-path="skip"]').click();
        assert.equal(form.dataset.quizQuestion, "education");
        assert.equal(form.elements.languagePath.value, "skip");
        assert.equal(form.elements.languageSchool.disabled, true);
        assert.equal(form.querySelector('.quiz-school-step').hidden, true);
        assert.equal(form.querySelector('[data-quiz-edit="languageSchool"]'), null);
        assert.equal(form.elements.workTarget.value, "company");
        assert.deepEqual(ctx.errors, []); assert.deepEqual(resumed.errors, []);
    }
});

test("university preparation starts at the language warning and requires a real school selection", async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    const { document: d, window: w } = ctx, form = d.getElementById("routeForm");
    d.querySelector('[name=goal][value=study]').click(); d.getElementById("routeNext").click();
    setValue(w, form.elements.studyTarget, "university"); d.getElementById("routeNext").click();
    setValue(w, form.elements.japanese, "n5"); d.getElementById("routeNext").click();
    assert.equal(form.dataset.quizQuestion, "japanese");
    assert.equal(d.getElementById("routeFormError").hidden, false);
    assert.equal(form.elements.languagePath.value, "");
    d.querySelector('#routeLanguageAdvice [data-language-path="school"]').click();
    assert.equal(form.dataset.quizQuestion, "languageSchool");
    assert.equal(form.elements.languagePath.value, "school");
    assert.equal(form.elements.studyTarget.value, "university");
    assert.equal(d.querySelector('[data-quiz-school-later]').disabled, true);
    d.querySelector('[data-quiz-school="language-10:Kyoto"]').click(); d.getElementById('routeNext').click();
    assert.equal(form.dataset.quizQuestion, 'english', 'school choice does not discard the English question');
    assert.deepEqual(ctx.errors, []);
});

test('early school choice transfers the exact campus, skips duplicate city and school questions, and survives account restore', async t => {
    const saved = [], ctx = await fixture('ru', {account: {ready: Promise.resolve(true), saveItem: async item => {saved.push(item); return true;}, saveChecklistItems: async () => true}});
    t.after(() => ctx.dom.window.close());
    const {document:d, window:w} = ctx;
    await completeRoute(ctx, {goal:'work', workTarget:'company', japanese:'n5', languagePath:'school', languageSchool:'language-10:Kyoto', budget:null, targetDate:''});
    assert.equal(d.getElementById('study-school').value, 'language-10');
    assert.equal(d.getElementById('study-city').value, 'Kyoto');
    assert.equal(d.querySelector('.route-result').dataset.flowStage, '1', 'school was already chosen; start at duration');
    assert.equal(d.querySelector('[data-quiz-edit="city"]'), null, 'campus choice answers its city');
    assert.equal(d.querySelector('.route-progress').getAttribute('aria-valuenow'), d.querySelector('.route-progress').getAttribute('aria-valuemax'));
    const answers = JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1'));
    assert.equal(answers.goal, 'work'); assert.equal(answers.workTarget, 'company');
    assert.equal(answers.city, 'kyoto'); assert.equal(answers.studyPlan.confirmed, true);
    assert.equal(answers.budget, null); assert.equal(answers.targetDate, '');
    w.JSGRouteFlow.go(2); d.querySelector('[data-save-route]').click(); await tick();
    assert.equal(saved.length, 1);
    const fresh = await fixture('jp', {url:'https://guide.example/personal-route.html?saved=work#result', account:{loadPersonalRoute: async () => saved[0].metadata.answers}});
    t.after(() => fresh.dom.window.close());
    assert.equal(fresh.document.getElementById('study-school').value, 'language-10');
    assert.equal(fresh.document.getElementById('study-city').value, 'Kyoto');
    assert.deepEqual(ctx.errors, []); assert.deepEqual(fresh.errors, []);
});

test('school filter is only browsing; back, language change and refusal cannot retain a hidden school stage', async t => {
    const ctx = await fixture(), {document:d, window:w} = ctx, form = d.getElementById('routeForm');
    t.after(() => ctx.dom.window.close());
    d.querySelector('[name=goal][value=work]').click(); d.getElementById('routeNext').click();
    setValue(w, form.elements.workTarget, 'company'); d.getElementById('routeNext').click();
    setValue(w, form.elements.japanese, 'n5');
    d.querySelector('#routeLanguageAdvice [data-language-path=school]').click();
    setValue(w, form.elements.languageSchoolCity, 'kyoto');
    assert.ok([...d.querySelectorAll('[data-quiz-school]')].every(button => button.dataset.quizSchool.endsWith(':Kyoto')));
    assert.equal(form.elements.languageSchool.value, '');
    assert.equal(form.elements.city.value, '', 'filter alone never chooses a destination');
    d.querySelector('[data-quiz-school="language-10:Kyoto"]').click();
    for (const lang of ['en', 'jp', 'ru']) {
        w.appI18n.changeLanguage(lang);
        assert.equal(form.dataset.quizQuestion, 'languageSchool');
        assert.equal(form.elements.languageSchool.value, 'language-10:Kyoto');
        assert.equal(form.elements.city.value, 'kyoto');
        assert.equal(d.querySelector('[data-quiz-school="language-10:Kyoto"]').getAttribute('aria-pressed'), 'true');
        if (lang !== 'ru') assert.doesNotMatch(d.querySelector('.quiz-school-step').textContent, /[А-Яа-яЁё]/);
    }
    const draft = JSON.parse(w.localStorage.getItem('jsgPersonalRouteDraftV1'));
    const resumed = await fixture('en', {storage:{jsgPersonalRouteDraftV1:draft}}); t.after(() => resumed.dom.window.close());
    assert.equal(resumed.document.getElementById('routeForm').elements.languageSchool.value, 'language-10:Kyoto');
    d.getElementById('routeBack').click();
    assert.equal(d.querySelector('#routeLanguageAdvice [data-language-path=skip]'), null);
    setValue(w, form.elements.japanese, 'n2');
    d.querySelector('#routeLanguageAdvice [data-language-path=skip]').click();
    assert.equal(form.dataset.quizQuestion, 'education'); assert.equal(form.elements.languageSchool.value, '');
    await completeRoute(ctx, {goal:'work', japanese:'n5', languagePath:'skip'});
    assert.equal(d.querySelector('.study-plan'), null);
    assert.equal(d.querySelector('[data-quiz-edit="languageSchool"]'), null);
    assert.equal(d.querySelectorAll('[data-study-school]').length, 0);
    assert.equal(JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan, undefined);
    assert.equal(w.JSGRouteQuiz.selectedSchool('language-10:Hakone'), null, 'invalid campus is not accepted');
    assert.deepEqual(ctx.errors, []); assert.deepEqual(resumed.errors, []);
});

test("language advice appears immediately and a work route can opt in, save, restore and skip school", async () => {
    const saved = [], tasks = [];
    const account = { ready: Promise.resolve(true), saveItem: async item => { saved.push(item); return true; }, saveChecklistItems: async items => { tasks.push(items); return true; } };
    const ctx = await fixture("ru", { account });
    const { document: d, window: w } = ctx;
    d.querySelector('[name=goal][value=work]').click(); d.getElementById("routeNext").click();
    setValue(w, d.querySelector("[name=japanese]"), "n5");
    assert.equal(d.getElementById("routeLanguageAdvice").hidden, false);
    assert.match(d.getElementById("routeLanguageAdvice").textContent, /Рекомендуем начать|N2–N1/);
    // Finish the same wizard, explicitly accepting language preparation.
    d.getElementById("routeBack").click();
    await completeRoute(ctx, { goal: "work", japanese: "n5", city: "kyoto", languagePath: "school", targetDate: "2027-10" });
    assert.ok(d.querySelector(".study-plan"));
    assert.ok([...d.querySelectorAll("[data-study-school]")].every(b => b.dataset.studySchool.startsWith("language-")));
    const select = d.getElementById("study-school");
    assert.ok([...select.options].every(o => !o.value || o.value.startsWith("language-")));
    setValue(w, select, "language-10");
    setValue(w, d.getElementById("study-months"), "18");
    assert.equal(d.getElementById("study-tuition").value, "1365030");
    assert.equal(d.querySelector(".route-academic-calendar").hidden, true);
    d.querySelector('.route-result [data-language-path="school"]').click();
    assert.equal(d.getElementById("study-school").value, "language-10");
    assert.equal(d.getElementById("study-tuition").value, "1365030");
    for (const lang of ["en", "jp", "ru"]) {
        w.appI18n.changeLanguage(lang); await tick();
        assert.equal(d.getElementById("study-school").value, "language-10");
        assert.equal(d.querySelector(".route-academic-calendar").hidden, true);
        if (lang !== "ru") assert.doesNotMatch(d.getElementById("routeResult").textContent, /[А-Яа-яЁё]/);
    }
    d.querySelector("[data-save-route]").click(); await tick();
    assert.equal(saved[0].itemKey, "personal:work");
    assert.equal(saved[0].metadata.answers.goal, "work");
    assert.equal(saved[0].metadata.answers.languagePath, "school");
    assert.equal(tasks[0].length, 6);
    assert.ok(tasks[0].every(task => task.itemKey.startsWith("personal-route:work:language-10:stage:")));
    const restored = await fixture("en", { url: "https://guide.example/personal-route.html?saved=work&edit=study#result", account: { loadPersonalRoute: async () => saved[0].metadata.answers } });
    assert.equal(restored.document.getElementById("study-school").value, "language-10");
    assert.equal(restored.document.getElementById("study-tuition").value, "1365030");
    restored.document.querySelector('.route-result [data-language-path="skip"]').click();
    assert.equal(restored.document.querySelector(".study-plan"), null);
    assert.equal(restored.document.querySelectorAll("[data-study-school]").length, 0);
    assert.equal(JSON.parse(restored.window.localStorage.getItem("jsgPersonalRouteResultV1")).goal, "work");
    assert.deepEqual(ctx.errors, []); assert.deepEqual(restored.errors, []);
    ctx.dom.window.close(); restored.dom.window.close();
});

test("study calendar recalculates fees only after explicit duration choice and skip preserves the target", async () => {
    const ctx = await fixture(); const { document: d, window: w } = ctx;
    await completeRoute(ctx, { japanese: "n5", studyTarget: "university", city: "kyoto", targetDate: "2028-01", chooseSchool: false });
    assert.ok([...d.getElementById("study-school").options].every(o => !o.value || o.value.startsWith("language-")));
    setValue(w, d.getElementById("study-school"), "language-0");
    setValue(w, d.getElementById("study-months"), "24");
    const warning = d.querySelector(".route-academic-calendar");
    assert.equal(warning.hidden, false);
    assert.match(warning.textContent, /2030/);
    assert.equal(d.getElementById("study-months").value, "24");
    assert.equal(d.getElementById("study-tuition").value, ""); // unsupported date/course, not a fake quote
    warning.querySelector("[data-calendar-duration='15']").click();
    assert.equal(d.getElementById("study-months").value, "15");
    assert.equal(d.getElementById("study-tuition").value, "1233750");
    assert.match(warning.textContent, /заканчивается к апрелю/);
    for (const lang of ["en", "jp"]) {
        w.appI18n.changeLanguage(lang); await tick();
        assert.equal(d.getElementById("study-months").value, "15");
        assert.doesNotMatch(d.querySelector(".route-academic-calendar").textContent, /[А-Яа-яЁё]/);
    }
    d.querySelector('.route-result [data-language-path="skip"]').click();
    assert.ok([...d.querySelectorAll("[data-study-school]")].every(b => b.dataset.studySchool.startsWith("university-")));
    assert.ok([...d.getElementById("study-school").options].every(o => !o.value || o.value.startsWith("university-")));
    assert.equal(d.getElementById("study-school").value, "");
    assert.equal(d.getElementById("study-tuition").value, "");
    assert.equal(d.querySelector(".route-academic-calendar").hidden, true);
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();
});

test("recommendations cover study, work, moving and travel without age exclusion", async () => {
    const scenarios = [
        [{ goal: "study", japanese: "n3", age: "50plus" }, /Языковая школа/],
        [{ goal: "study", japanese: "n2", education: "bachelor" }, /колледжа или университета/],
        [{ goal: "work", japanese: "n2", experience: "3plus" }, /работодателя/],
        [{ goal: "move" }, /основание для переезда/],
        [{ goal: "travel", travelStyle: "nature", tripDays: 12 }, /Природа|природа/]
    ];
    for (const [answers, titlePattern] of scenarios) {
        const context = await fixture();
        await completeRoute(context, answers);
        assert.match(context.document.querySelector(".route-result-head h2").textContent, titlePattern);
        assert.equal(context.document.querySelectorAll(".route-next li").length, 3);
        assert.ok(context.document.querySelector(".route-score-progress").value > 0);
        assert.match(context.window.localStorage.getItem("jsgPersonalRouteResultV1"), new RegExp(`"goal":"${answers.goal}"`));
        context.dom.window.close();
    }
});

test("the completed route is fully localized and keeps answers across language changes", async () => {
    const context = await fixture("en");
    await completeRoute(context, { goal: "travel", travelStyle: "culture", companions: "family" });
    const { window, document, dom } = context;
    assert.doesNotMatch(document.getElementById("routeResult").textContent, /[А-Яа-яЁё]/);
    assert.match(document.querySelector(".route-result-head h2").textContent, /Culture route/);
    window.appI18n.changeLanguage("jp");
    assert.doesNotMatch(document.getElementById("routeResult").textContent, /[А-Яа-яЁё]/);
    assert.match(document.querySelector(".route-result-head h2").textContent, /文化/);
    assert.equal(JSON.parse(window.localStorage.getItem("jsgPersonalRouteResultV1")).companions, "family");
    const official = document.querySelector(".route-source-note a");
    assert.equal(official.getAttribute("rel"), "noopener noreferrer");
    dom.window.close();
});

test("signed-in work saving sends one route and exactly six idempotent checklist tasks", async () => {
    const context = await fixture();
    await completeRoute(context, { goal: "work", japanese: "n2", experience: "3plus" });
    const savedItems = [];
    const savedTaskSets = [];
    context.window.JapanStartAccount = {
        ready: Promise.resolve(true),
        async saveItem(item) { savedItems.push(item); return true; },
        async saveChecklistItems(items) { savedTaskSets.push(items); return true; }
    };
    context.document.querySelector("[data-save-route]").click();
    await tick();
    assert.equal(savedItems.length, 1);
    assert.equal(savedItems[0].itemType, "route");
    assert.equal(savedItems[0].itemKey, "personal:work");
    assert.equal(savedItems[0].metadata.answers.goal, "work");
    assert.equal(savedTaskSets[0].length, 6);
    assert.equal(new Set(savedTaskSets[0].map((item) => item.itemKey)).size, 6);
    assert.ok(savedTaskSets[0].every((item) => item.category === "personal-route" && item.title.length <= 200));
    assert.match(context.document.querySelector(".route-save-status").textContent, /сохранены в кабинет/);
    context.dom.window.close();
});

test("guest saving keeps the local result and offers account access", async () => {
    const context = await fixture();
    await completeRoute(context, { goal: "travel" });
    context.document.querySelector(".trip-form").dispatchEvent(new context.window.Event("submit",{bubbles:true,cancelable:true}));
    context.window.JapanStartAccount = { ready: Promise.resolve(false) };
    context.document.querySelector("[data-save-route]").click();
    await tick();
    assert.equal(context.document.querySelector(".route-login-link").hidden, false);
    assert.equal(context.document.querySelector(".route-login-link").getAttribute("href"), "account.html?continue=route");
    assert.ok(context.document.querySelector(".trip-plan .route-result-actions"));
    assert.ok(context.window.localStorage.getItem("jsgPersonalRouteResultV1"));
    context.dom.window.close();
});
