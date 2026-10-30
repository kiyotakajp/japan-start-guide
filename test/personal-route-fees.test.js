import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { closeFixtures, html, tick, fixture, setValue, completeRoute } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

test("school enquiry is collapsed on the final step, updates and copies without sending", async () => {
    const ctx = await fixture(); await completeRoute(ctx, { city: "kyoto", chooseSchool: false });
    const { document: d, window: w } = ctx;
    assert.equal(d.querySelector('.school-inquiry').hidden, true);
    setValue(w, d.getElementById('study-school'), 'language-5');
    setValue(w, d.getElementById('study-start'), '2028-01');
    setValue(w, d.getElementById('study-months'), '24');
    const panel = d.querySelector('.school-inquiry');
    assert.equal(panel.open, false); assert.equal(panel.dataset.flowAt, '2');
    const letter = panel.querySelector('textarea');
    assert.match(letter.value, /Kyoto Minsai/); assert.match(letter.value, /24 months/); assert.match(letter.value, /January 2028/);
    assert.match(letter.value, /self-assessed/); assert.doesNotMatch(letter.value, /800000|1,500,000/);
    let copied;
    Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { async writeText(text) { copied = text; } } });
    panel.querySelector('button').click(); await tick();
    assert.equal(copied, letter.value); assert.match(panel.querySelector('[role="status"]').textContent, /скопированы/);
    setValue(w, panel.querySelector('select'), 'jp'); assert.match(letter.value, /24か月/); assert.match(letter.value, /2028年1月/);
    setValue(w, panel.querySelector('select'), 'ru'); assert.match(letter.value, /24 мес/);
    Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { async writeText() { throw new Error('Denied'); } } });
    panel.querySelector('button').click(); await tick();
    assert.equal(d.activeElement, letter); assert.equal(letter.selectionEnd, letter.value.length);
    assert.match(panel.querySelector('[role="status"]').textContent, /вручную/);
    assert.match(panel.querySelector('a').href, /^https:\/\//);
    setValue(w, d.getElementById('study-city'), 'Tokyo'); assert.equal(panel.hidden, true); assert.equal(letter.value, '');
    assert.deepEqual(ctx.errors, []); ctx.dom.window.close();
});

test("unified budget categories replace the bundle and survive account round-trip in all languages", async () => {
    const saved = [];
    const ctx = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem(item) { saved.push(item); return true; }, async saveChecklistItems() { return true; } } });
    await completeRoute(ctx);
    const { window: w, document: d } = ctx;
    const set = (name, value) => setValue(w, d.querySelector(`.study-config [name="${name}"]`), String(value));
    set("tuition", 800000); set("flight", 100000); set("setup", 200000);
    set("budgetLivingMode", "categories"); set("budget-food", 42000); set("budget-transport", 0);
    set("budgetExtras", 10000); set("budgetStartup", 6);
    assert.equal(d.querySelector('#study-living').value, "70000");
    assert.equal(d.querySelector('#study-living').readOnly, true);
    const original = d.querySelector('.route-budget-total:last-child strong').textContent.replace(/\D/g, "");
    for (const lang of ["en", "jp", "ru"]) {
        w.appI18n.changeLanguage(lang);
        assert.equal(d.querySelector('[name="budget-food"]').value, "42000");
        assert.equal(d.querySelector('[name="budget-transport"]').value, "0");
        assert.equal(d.querySelector('.route-budget-total:last-child strong').textContent.replace(/\D/g, ""), original);
        if (lang !== "ru") assert.doesNotMatch(d.querySelector('.study-plan').textContent, /[А-Яа-яЁё]/);
    }
    d.querySelector('[data-save-route]').click(); await tick();
    const item = saved[0]; assert.equal(item.metadata.studyBudget.version, 1);
    assert.equal(item.metadata.answers.studyPlan.budgetOptions.livingParts.food, 42000);
    assert.equal(item.metadata.studyBudget.monthly, 127000);
    assert.ok(item.metadata.studyBudget.startup < item.metadata.studyBudget.total);
    const fresh = await fixture("en", { url: "https://guide.example/personal-route.html?saved=study&edit=study#result", account: { async loadPersonalRoute() { return item.metadata.answers; } } });
    assert.equal(fresh.document.querySelector('[name="budgetStartup"]').value, "6");
    assert.equal(fresh.document.querySelector('[name="budgetExtras"]').value, "10000");
    assert.equal(fresh.document.querySelector('#study-living').value, "70000");
    set("months", 24); assert.equal(d.querySelector('[name="budgetExtras"]').value, "");
    assert.deepEqual(ctx.errors, []); assert.deepEqual(fresh.errors, []);
    ctx.dom.window.close(); fresh.dom.window.close();
});

test("study settings, chosen school and six idempotent stages save and restore from an account", async () => {
    const saved = [];
    const tasks = [];
    const context = await fixture("ru", { account: {
        ready: Promise.resolve(true), async saveItem(item) { saved.push(item); return true; }, async saveChecklistItems(items) { tasks.push(items); return true; }
    } });
    await completeRoute(context);
    setValue(context.window, context.document.querySelector("#study-school"), "language-0");
    setValue(context.window, context.document.querySelector("#study-tuition"), "800000");
    setValue(context.window, context.document.querySelector("#study-flight"), "100000");
    setValue(context.window, context.document.querySelector("#study-setup"), "200000");
    context.document.querySelector("[data-save-route]").click();
    assert.ok(context.document.querySelector(".study-config fieldset").disabled);
    await tick();
    assert.equal(saved.length, 1);
    assert.equal(saved[0].metadata.studyBudget.complete, true);
    assert.equal(context.document.querySelector(".route-login-link").hidden, false);
    assert.equal(context.document.querySelector(".route-login-link").getAttribute("href"), "account.html?route=study#overview");
    assert.match(saved[0].title, /ISI/);
    assert.equal(saved[0].metadata.recommendations[0].id, "language-0");
    assert.equal(tasks[0].length, 6);
    assert.equal(new Set(tasks[0].map(x => x.itemKey)).size, 6);
    assert.ok(tasks[0].every(x => x.title.length <= 200));
    assert.equal(context.document.querySelector(".study-config fieldset").disabled, false);
    setValue(context.window, context.document.querySelector("#study-rent"), "60000");
    assert.equal(context.document.querySelector("[data-save-route]").disabled, false);
    context.document.querySelector("[data-save-route]").click();
    await tick();
    assert.deepEqual(Array.from(tasks[0], x => x.itemKey), Array.from(tasks[1], x => x.itemKey));
    const fresh = await fixture("en", { url: "https://guide.example/personal-route.html?saved=study&edit=study#result", account: { async loadPersonalRoute() { return saved[1].metadata.answers; } } });
    assert.equal(fresh.document.activeElement.id, "study-city");
    assert.equal(fresh.document.getElementById("routeForm").hidden, true);
    assert.equal(fresh.document.querySelector("#study-tuition").value, "800000");
    assert.equal(fresh.document.querySelector("#study-rent").value, "60000");
    assert.equal(fresh.document.querySelector("#study-school").value, "language-0");
    fresh.dom.window.close();
    context.dom.window.close();
});

test("study budget is absent for work, relocation and travel; missing or invalid costs never show a full total", async () => {
    for (const goal of ["work", "move", "travel"]) {
        const context = await fixture();
        await completeRoute(context, { goal });
        assert.equal(context.document.querySelector(".study-plan"), null);
        context.dom.window.close();
    }
    const context = await fixture();
    await completeRoute(context);
    setValue(context.window, context.document.querySelector("#study-rent"), "-1");
    assert.equal(context.document.querySelector("#study-rent").getAttribute("aria-invalid"), "true");
    assert.match(context.document.querySelector(".study-budget").textContent, /Исправь/);
    setValue(context.window, context.document.querySelector("#study-rent"), "57000");
    assert.match(context.document.querySelector(".study-budget").textContent, /часть расходов/);
    assert.equal(context.document.querySelector(".study-stats").children.length, 1);
    let printed = false;
    context.window.print = () => { printed = true; };
    context.document.querySelector("[data-print-plan]").click();
    assert.equal(printed, true);
    context.dom.window.close();
});

test("official fees autofill, retain manual overrides and clear when intake or programme stops matching", async () => {
    const context = await fixture();
    await completeRoute(context, { city: "kyoto", targetDate: "2027-04" });
    const { document, window } = context;
    const set = (name, value) => setValue(window, document.getElementById(`study-${name}`), String(value));
    set("school", "language-0");
    set("months", 24);
    assert.equal(document.getElementById("study-tuition").value, "1890000");
    assert.match(document.querySelector(".study-tariff").textContent, /2026-09-05/);
    assert.equal(document.querySelector(".study-tariff a").href, "https://sm.isi-education.com/en/long/");
    const saved = JSON.parse(window.localStorage.getItem("jsgPersonalRouteResultV1"));
    assert.equal(saved.studyPlan.feeMode, "official");
    assert.equal(saved.studyPlan.feeOption, "isi-kyoto");
    window.appI18n.changeLanguage("en");
    assert.equal(document.getElementById("study-tuition").value, "1890000");
    assert.doesNotMatch(document.querySelector(".study-tariff").textContent, /[А-Яа-яЁё]/);
    set("tuition", 1750000);
    window.appI18n.changeLanguage("jp");
    assert.equal(document.getElementById("study-tuition").value, "1750000");
    assert.doesNotMatch(document.querySelector(".study-tariff").textContent, /[А-Яа-яЁё]/);
    document.querySelector("[data-apply-tariff]").click();
    assert.equal(document.getElementById("study-tuition").value, "1890000");
    set("start", "2027-10");
    assert.equal(document.getElementById("study-tuition").value, "");
    set("months", 18);
    assert.equal(document.getElementById("study-tuition").value, "1452500");
    set("start", "2030-10");
    assert.equal(document.getElementById("study-tuition").value, "");
    set("school", "language-5"); // Kyoto Minsai: no confirmed full-course tariff.
    assert.equal(document.getElementById("study-tuition").value, "");
    assert.equal(document.getElementById("study-feeOption").disabled, true);
    assert.equal(document.getElementById("study-feeOption").closest("label").hidden, true);
    assert.deepEqual(context.errors, []);
    context.dom.window.close();
});

test("official tariff identity and source survive account round-trip without trusting saved prices", async () => {
    let saved;
    const context = await fixture("en", { account: { ready: Promise.resolve(true), async saveItem(item) { saved = item; return true; }, async saveChecklistItems() { return true; } } });
    await completeRoute(context, { city: "tokyo", targetDate: "2027-04" });
    const { document, window } = context;
    const set = (name, value) => setValue(window, document.getElementById(`study-${name}`), String(value));
    set("school", "language-10");
    set("months", 24);
    set("feeOption", "arc-shinjuku");
    assert.equal(document.getElementById("study-tuition").value, "1785515");
    document.querySelector("[data-save-route]").click();
    await tick();
    assert.equal(saved.metadata.studyFees.total, 1785515);
    assert.equal(saved.metadata.studyFees.low, 1775010);
    assert.equal(saved.metadata.studyFees.source.checked, "2026-09-05");
    // A saved official price is recalculated from the curated record, not trusted.
    saved.metadata.answers.studyPlan.tuition = 1;
    const fresh = await fixture("jp", { url: "https://guide.example/personal-route.html?saved=study#result", account: { async loadPersonalRoute() { return saved.metadata.answers; } } });
    assert.equal(fresh.document.getElementById("study-tuition").value, "1785515");
    assert.equal(fresh.document.getElementById("study-feeOption").value, "arc-shinjuku");
    assert.doesNotMatch(fresh.document.querySelector(".study-tariff").textContent, /[А-Яа-яЁё]/);
    fresh.dom.window.close();
    context.dom.window.close();
});

test("catalogue matching uses actual days, city, budget and school type", async () => {
    const context = await fixture();
    const { JSGRouteMatcher: matcher, JSGGuideCatalog: catalog } = context.window;
    const answers = { goal: "travel", city: "okinawa", tripDays: 5, travelStyle: "nature", budget: 200000 };
    const match = matcher.match(answers, catalog);
    assert.equal(match.alternatives, false);
    assert.ok(match.items.every(item => item.cityIds.includes("okinawa") && item.days <= 5));
    assert.equal(matcher.match({ ...answers, budget: 1000 }, catalog).alternatives, true);
    assert.equal(matcher.match({ ...answers, tripDays: 1 }, catalog).alternatives, true);
    const study = matcher.match({ goal: "study", japanese: "none", city: "kyoto", budget: 1500000 }, catalog);
    assert.ok(study.items.every(item => item.type === "language" && item.cityText.includes("Kyoto")));
    assert.ok(study.items.every(item => catalog.study.language.institutions.some(school => school.name === item.schoolName)));
    const academic = matcher.match({ goal: "study", japanese: "n2", education: "bachelor", city: "any", budget: 2000000 }, catalog);
    assert.ok(academic.items.every(item => item.type === "university"));
    assert.deepEqual(matcher.match({ goal: "work", japanese: "n2", experience: "3plus" }, catalog).items.length, 0);
    context.dom.window.close();
});

test("catalogue recommendations keep localized reasons and exact destination links", async () => {
    const context = await fixture();
    await completeRoute(context, { goal: "travel", city: "okinawa", travelStyle: "nature", tripDays: 5 });
    for (const lang of ["ru", "en", "jp"]) {
        context.window.appI18n.changeLanguage(lang);
        const section = context.document.querySelector('.route-catalog');
        assert.ok(section.querySelector('.route-catalog-card'));
        assert.match(section.querySelector('a').getAttribute('href'), /travel.html\?route=.+#readyRoutes/);
        if (lang !== "ru") assert.doesNotMatch(section.textContent, /[А-Яа-яЁё]/);
    }
    context.dom.window.close();
});

test("work never falls through to education for any language, experience or degree", async () => {
    const context = await fixture();
    for (const japanese of ["none", "n5", "n3", "n2"]) {
        for (const experience of ["none", "up2", "3plus"]) {
            for (const education of ["school", "college", "bachelor", "master"]) {
                const result = context.window.JSGRouteMatcher.match({ goal: "work", japanese, experience, education, city: "kyoto", budget: 1000000 }, context.window.JSGGuideCatalog);
                assert.equal(result.mode, "work", `${japanese}/${experience}/${education}`);
                assert.equal(result.items.length, 0, "No vacancies are present in the catalogue; do not substitute schools");
            }
        }
    }
    context.dom.window.close();
});

test("N2 and no experience gives employment actions in all languages, including saved recommendations", async () => {
    const context = await fixture();
    await completeRoute(context, { goal: "work", japanese: "n2", experience: "none", education: "bachelor", city: "kyoto", budget: 1000000 });
    for (const lang of ["ru", "en", "jp"]) {
        context.window.appI18n.changeLanguage(lang);
        const result = context.document.getElementById("routeResult");
        assert.equal(result.querySelectorAll(".route-catalog-card").length, 0);
        const links = [...result.querySelectorAll(".route-next a")].map(link => link.getAttribute("href"));
        assert.ok(links.includes("#work-requirements"));
        assert.ok(links.includes("#work-search"));
        assert.ok(links.every(link => !link.includes("#study") && !link.includes("?school=")));
        if (lang !== "ru") assert.doesNotMatch(result.textContent, /[А-Яа-яЁё]/);
    }
    let saved;
    context.window.JapanStartAccount = { ready: Promise.resolve(true), async saveItem(item) { saved = item; return true; }, async saveChecklistItems() { return true; } };
    context.document.querySelector("[data-save-route]").click();
    await tick();
    assert.equal(saved.metadata.recommendations.length, 0);
    assert.equal(saved.metadata.answers.goal, "work");
    context.dom.window.close();
});
