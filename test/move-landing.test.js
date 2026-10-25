import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { runInContext } from "node:vm";
import { JSDOM } from "jsdom";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const html = await read("move.html");
const landing = await read("assets/js/move-landing.js");
const styles = await read("assets/css/move-landing.css");
const files = ["assets/js/script.js", "assets/js/guide-catalog.js", "assets/js/institution-data.js", "assets/js/college-data.js", "assets/js/school-profiles.js", "assets/js/english-programs.js", "dist/client/assets/study-context.js", "assets/js/work-explorer.js", "assets/js/work-guide.js", "assets/js/move-detail-copy.js", "assets/js/move.js", "assets/js/site-ui.js"];
const scripts = await Promise.all(files.map(read));
const tick = () => new Promise(setImmediate);

async function fixture(t, { hash = "", saved = [] } = {}) {
    const dom = new JSDOM(html, { url: `https://example.test/move.html${hash}`, runScripts: "outside-only", pretendToBeVisual: true });
    const w = dom.window, d = w.document, errors = [];
    t.after(() => w.close());
    w.HTMLElement.prototype.scrollIntoView = function () {};
    w.matchMedia = query => Object.assign(new w.EventTarget(), { matches: false, media: query });
    w.fetch = () => { throw new Error("No external calls during landing QA"); };
    w.addEventListener("error", e => errors.push(e.error));
    if (saved.length) w.localStorage.setItem("jsgArrivalChecklistV1", JSON.stringify(saved));
    for (const script of scripts) runInContext(script, dom.getInternalVMContext());
    const storageBefore = JSON.stringify(w.localStorage);
    const headerBefore = d.querySelector("header").outerHTML;
    runInContext(landing, dom.getInternalVMContext());
    await tick();
    assert.equal(JSON.stringify(w.localStorage), storageBefore, "presentation must not write preferences or checklist on load");
    assert.equal(d.querySelector("header").outerHTML, headerBefore, "new landing must not change the shared header");
    assert.deepEqual(errors, []);
    return { w, d, errors };
}

test("relocation landing retains catalogue entry, context hashes and the hero reset", async t => {
    const { w, d, errors } = await fixture(t, { hash: "#study" });
    assert.equal(d.querySelector('[data-goal="study"]').getAttribute("aria-expanded"), "true");
    d.querySelector('[data-study="language"]').click();
    assert.ok(d.querySelectorAll("#institutionGrid [data-institution-id]").length > 10);
    d.getElementById("startGoalBtn").click();
    await tick();
    assert.equal(d.getElementById("moveResult").classList.contains("hidden-content"), true);
    assert.equal(d.activeElement.id, "moveGoalTitle");
    for (const goal of ["work", "study"]) {
        d.querySelector(`[data-goal="${goal}"]`).click(); await tick();
        assert.equal(d.querySelector(`[data-goal="${goal}"]`).getAttribute("aria-expanded"), "true");
        assert.equal(d.querySelector(`[data-goal="${goal === "study" ? "work" : "study"}"]`).getAttribute("aria-expanded"), "false");
    }
    w.location.hash = "work"; w.dispatchEvent(new w.Event("hashchange")); await tick();
    assert.equal(d.querySelector('[data-goal="work"]').getAttribute("aria-expanded"), "true");
    assert.deepEqual(errors, []);
});

test("compact arrival checklist shares existing progress in both directions and reset", async t => {
    const { w, d, errors } = await fixture(t, { saved: ["zairyu-card", "my-number"] });
    assert.equal(d.querySelector('[data-move-arrival="zairyu-card"]').checked, true);
    assert.equal(d.getElementById("moveArrivalProgress").textContent, "2 / 8");
    d.querySelector('[data-move-arrival="address-registration"]').click();
    assert.equal(d.querySelector('[data-arrival-check="address-registration"]').checked, true);
    assert.deepEqual(JSON.parse(w.localStorage.getItem("jsgArrivalChecklistV1")), ["zairyu-card", "my-number", "address-registration"]);
    d.querySelector('[data-arrival-check="zairyu-card"]').click();
    assert.equal(d.querySelector('[data-move-arrival="zairyu-card"]').checked, false);
    assert.equal(d.getElementById("moveArrivalProgress").textContent, "2 / 8");
    const toggle = d.getElementById("studentLifeToggle");
    toggle.click();
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    assert.equal(d.activeElement.id, "studentLifePanel");
    d.querySelector("[data-arrival-reset]").click();
    assert.equal(d.getElementById("moveArrivalProgress").textContent, "0 / 8");
    assert.ok([...d.querySelectorAll("[data-move-arrival]")].every(input => !input.checked));
    assert.deepEqual(JSON.parse(w.localStorage.getItem("jsgArrivalChecklistV1")), []);
    toggle.click(); assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.deepEqual(errors, []);
});

test("landing copy, disclosure labels and saved progress survive RU EN JP switches", async t => {
    const { w, d } = await fixture(t);
    d.querySelector('[data-move-arrival="phone-bank"]').click();
    const initial = [...d.querySelectorAll("[data-move-copy]")].map(node => node.textContent);
    d.getElementById("studentLifeToggle").click();
    for (const language of ["en", "jp", "ru"]) {
        w.appI18n.changeLanguage(language); await tick();
        assert.equal(d.getElementById("studentLifeToggle").getAttribute("aria-expanded"), "true");
        assert.equal(d.querySelector('[data-move-arrival="phone-bank"]').checked, true);
        assert.equal(d.getElementById("moveArrivalProgress").textContent, "1 / 8");
        const translated = [...d.querySelectorAll("[data-move-copy]")].map(node => node.textContent);
        assert.ok(translated.every(text => text.trim().length));
        if (language !== "ru") assert.doesNotMatch(translated.join(" ") + d.getElementById("studentLifeToggleAction").textContent, /[А-Яа-яЁё]|undefined/);
        else assert.deepEqual(translated, initial);
    }
});

test("landing styles and assets are page-scoped, responsive and do not replace the header", async () => {
    const d = new JSDOM(html).window.document;
    assert.ok(d.querySelector('link[href="assets/css/site-ui.css?v=sakura-header-v1"]'));
    assert.ok(d.querySelector('link[href="assets/css/move-landing.css?v=sakura-move-background-v1"]'));
    assert.doesNotMatch(styles, /\.(?:header|logo|nav|theme-toggle|lang-buttons)\b|:root\s*\{/);
    assert.match(styles, /@media\(max-width:600px\)/);
    assert.match(styles, /@media\(forced-colors:active\)/);
    assert.match(styles, /object-fit: cover/);
    for (const node of d.querySelectorAll('a[href^="#"]')) assert.ok(d.querySelector(node.getAttribute("href")), node.outerHTML);
    for (const asset of ["assets/images/move/study-goal-card.webp", "assets/images/move/work-goal-card.webp", "assets/images/home/japan-dusk-v1.webp", "assets/images/guide/arrival-v3.webp"]) assert.ok((await stat(new URL(`../${asset}`, import.meta.url))).size > 1000);
    const ids = [...d.querySelectorAll("[id]")].map(node => node.id);
    assert.equal(ids.length, new Set(ids).size, "no duplicate anchors");
    assert.equal(d.querySelectorAll('h1').length, 1);
    assert.equal(d.querySelectorAll(".move-roadmap-steps li").length, 4);
});

test("relocation landscape stays viewport-sized, noninteractive and separate from the hero", () => {
    const backdrop = styles.match(/html body\.site-refresh\.move-page::before \{([^}]+)\}/)?.[1];
    assert.ok(backdrop);
    for (const declaration of ['all: initial','display: block','position: fixed','inset: 0','z-index: -1','pointer-events: none','background-size: cover','background-repeat: no-repeat']) assert.ok(backdrop.includes(declaration));
    assert.match(backdrop,/var\(--move-landscape-shade\),url\("\.\.\/images\/home\/japan-dusk-v1\.webp"\)/);
    assert.match(styles,/html body\.site-refresh\.move-page \{[^}]*isolation: isolate/);
    assert.match(styles,/html\[data-theme="dark"\] body\.site-refresh\.move-page \{[^}]*--move-landscape-shade/);
    assert.match(styles,/background-position: 68% center/);
    assert.match(styles,/@media print/);
    assert.doesNotMatch(backdrop,/backdrop-filter|animation|opacity/);
    assert.match(styles,/html body\.move-page \.move-hero-surface::before \{[^}]*position: absolute/);
});

test("goal titles reserve room for the arrow instead of inheriting full-width text", async () => {
    const dom = new JSDOM(html), d = dom.window.document;
    try {
        for (const link of d.querySelectorAll('link[rel="stylesheet"]')) {
            const style = d.createElement("style");
            style.textContent = await read(link.getAttribute("href").split("?")[0]);
            d.head.append(style);
        }
        const heading = dom.window.getComputedStyle(d.querySelector(".move-goal-card h3"));
        assert.equal(heading.width, "auto");
        assert.equal(heading.marginRight, "42px");
        assert.equal(heading.wordBreak, "normal");
        assert.equal(dom.window.getComputedStyle(d.querySelector(".move-arrival-open")).minHeight, "44px");
    } finally { dom.window.close(); }
});
