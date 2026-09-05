import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInContext } from "node:vm";
import { JSDOM } from "jsdom";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const [html, sharedSource, routeSource, accountSyncSource, css] = await Promise.all([
    read("personal-route.html"), read("assets/js/script.js"), read("assets/js/personal-route.js"), read("assets/js/account-sync.js"), read("assets/css/personal-route.css")
]);
const tick = async () => { for (let index = 0; index < 4; index += 1) await new Promise(setImmediate); };
const catalogSource = await read("assets/js/guide-catalog.js");
const matcherSource = await read("assets/js/route-matcher.js");

async function fixture(language = "ru", { url = "https://guide.example/personal-route.html", account } = {}) {
    const dom = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true });
    const { window } = dom;
    window.localStorage.setItem("siteLanguage", language);
    if (account) window.JapanStartAccount = account;
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    window.HTMLElement.prototype.scrollIntoView = function () {};
    const errors = [];
    window.addEventListener("error", (event) => errors.push(event.error));
    runInContext(sharedSource, dom.getInternalVMContext());
    runInContext(catalogSource, dom.getInternalVMContext());
    runInContext(matcherSource, dom.getInternalVMContext());
    runInContext(routeSource, dom.getInternalVMContext());
    await tick();
    assert.deepEqual(errors, []);
    return { dom, window, document: window.document, errors };
}

function setValue(window, field, value) {
    field.value = value;
    field.dispatchEvent(new window.Event("change", { bubbles: true }));
}

async function completeRoute(context, answers = {}) {
    const { window, document } = context;
    const goal = answers.goal || "study";
    document.querySelector(`[name="goal"][value="${goal}"]`).click();
    document.getElementById("routeNext").click();
    setValue(window, document.querySelector("[name=age]"), answers.age || "20-29");
    if (goal === "travel") {
        setValue(window, document.querySelector("[name=travelStyle]"), answers.travelStyle || "classic");
        setValue(window, document.querySelector("[name=tripDays]"), String(answers.tripDays || 8));
    } else {
        setValue(window, document.querySelector("[name=education]"), answers.education || "bachelor");
        setValue(window, document.querySelector("[name=japanese]"), answers.japanese || "n3");
        setValue(window, document.querySelector("[name=experience]"), answers.experience || "up2");
    }
    document.getElementById("routeNext").click();
    setValue(window, document.querySelector("[name=budget]"), String(answers.budget ?? (goal === "travel" ? 350000 : 1500000)));
    setValue(window, document.querySelector("[name=targetDate]"), answers.targetDate || "2027-12");
    setValue(window, document.querySelector("[name=city]"), answers.city || "tokyo");
    setValue(window, document.querySelector("[name=companions]"), answers.companions || "solo");
    document.getElementById("routeNext").click();
    await tick();
    assert.equal(document.getElementById("routeResult").hidden, false);
}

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
        assert.match(context.document.querySelector(".route-result h2").textContent, titlePattern);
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
    assert.match(document.querySelector(".route-result h2").textContent, /Culture route/);
    window.appI18n.changeLanguage("jp");
    assert.doesNotMatch(document.getElementById("routeResult").textContent, /[А-Яа-яЁё]/);
    assert.match(document.querySelector(".route-result h2").textContent, /文化/);
    assert.equal(JSON.parse(window.localStorage.getItem("jsgPersonalRouteResultV1")).companions, "family");
    const official = document.querySelector(".route-source-note a");
    assert.equal(official.getAttribute("rel"), "noopener noreferrer");
    dom.window.close();
});

test("signed-in saving sends one route and exactly three idempotent checklist tasks", async () => {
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
    assert.equal(savedTaskSets[0].length, 3);
    assert.equal(new Set(savedTaskSets[0].map((item) => item.itemKey)).size, 3);
    assert.ok(savedTaskSets[0].every((item) => item.category === "personal-route" && item.title.length <= 200));
    assert.match(context.document.querySelector(".route-save-status").textContent, /добавлены в кабинет/);
    context.dom.window.close();
});

test("guest saving keeps the local result and offers account access", async () => {
    const context = await fixture();
    await completeRoute(context, { goal: "travel" });
    context.window.JapanStartAccount = { ready: Promise.resolve(false) };
    context.document.querySelector("[data-save-route]").click();
    await tick();
    assert.equal(context.document.querySelector(".route-login-link").hidden, false);
    assert.ok(context.window.localStorage.getItem("jsgPersonalRouteResultV1"));
    context.dom.window.close();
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
    assert.match(fresh.document.querySelector(".route-result h2").textContent, /Sapporo/);
    fresh.document.querySelector("[data-restart-route]").click();
    assert.equal(fresh.document.querySelector('[name=goal]:checked').value, "travel");
    assert.equal(fresh.document.querySelector('[name=budget]').value, "345678");
    assert.equal(fresh.document.querySelector('[name=city]').value, "sapporo");
    fresh.dom.window.close();
});

test("short trips avoid multi-region recommendations in every language", async () => {
    for (const language of ["ru", "en", "jp"]) {
        const context = await fixture(language);
        await completeRoute(context, { goal: "travel", tripDays: 2, city: "tokyo" });
        assert.doesNotMatch(context.document.querySelector('.route-result h2').textContent, /Киото|Kyoto|京都/);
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
    assert.ok(study.items.every(item => catalog.study.language.institutions.some(school => school.name === item.title)));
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
        assert.ok(links.includes("move.html#work"));
        assert.ok(links.includes("account.html#tasks"));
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
