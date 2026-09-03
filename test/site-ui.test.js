import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInContext } from "node:vm";
import { JSDOM, VirtualConsole } from "jsdom";

const pages = ["index", "move", "travel", "videos", "services", "account"];
const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const markup = Object.fromEntries(await Promise.all(pages.map(async (page) => [page, await read(`${page}.html`)])));
const scripts = Object.fromEntries(await Promise.all(["script", "site-ui", "travel", "move", "services"].map(async (name) => [name, await read(`assets/js/${name}.js`)])));
const tick = async () => { for (let i = 0; i < 3; i++) await new Promise(setImmediate); };

async function fixture(t, page = "index", { feature = false, hash = "" } = {}) {
    const dom = new JSDOM(markup[page], { url: `https://guide.example/${page}.html${hash}`, runScripts: "outside-only", pretendToBeVisual: true });
    const w = dom.window;
    t.after(() => w.close());
    w.HTMLElement.prototype.scrollIntoView = function () {};
    const media = new w.EventTarget();
    media.matches = true;
    w.matchMedia = () => media;
    const errors = [];
    w.addEventListener("error", (event) => errors.push(event.error));
    w.fetch = () => { throw new Error("Presentation tests must not access external services"); };
    // Separate classic script evaluations preserve browser load order and avoid
    // hoisting a feature's t() wrapper into the shared script's initialization.
    for (const source of [scripts.script, feature && scripts[page], scripts["site-ui"]].filter(Boolean)) runInContext(source, dom.getInternalVMContext());
    runInContext("window.uiTranslations = translations;", dom.getInternalVMContext());
    await tick();
    assert.deepEqual(errors, []);
    return { w, d: w.document, media, errors };
}

test("all six pages share navigation, one main target, unique IDs and valid local assets", async (t) => {
    for (const page of pages) {
        const { d, w } = await fixture(t, page);
        const ids = [...d.querySelectorAll("[id]")].map((node) => node.id);
        assert.equal(ids.length, new Set(ids).size, `${page}: duplicate IDs`);
        assert.equal(d.querySelectorAll("main").length, 1);
        const skip = d.querySelector(".site-skip-link");
        assert.equal(d.querySelector(skip.getAttribute("href")), d.querySelector("main"));
        assert.equal(d.querySelector("main").getAttribute("tabindex"), "-1");
        assert.deepEqual([...d.querySelectorAll(".header .nav a")].map((a) => a.getAttribute("href")), pages.map((p) => `${p}.html`));
        assert.equal(d.querySelector('.header a[aria-current="page"]').getAttribute("href"), `${page}.html`);
        assert.match([...d.querySelectorAll('link[rel="stylesheet"]')].at(-1).getAttribute("href"), /site-ui.css/);
        for (const asset of d.querySelectorAll('script[src],link[rel="stylesheet"],img[src]')) {
            const path = asset.getAttribute("src") || asset.getAttribute("href");
            if (!/^(https?:|data:)/.test(path)) await read(path.split("?")[0]);
        }
        for (const node of d.querySelectorAll('[data-i18n^="ui"]')) {
            for (const language of ["ru", "en", "jp"]) assert.ok(w.uiTranslations[language][node.dataset.i18n], `${page}: ${language}: ${node.dataset.i18n}`);
        }
    }
});

test("menu supports explicit state, Escape focus return, outside clicks and viewport changes", async (t) => {
    const { d, w, media } = await fixture(t);
    const header = d.querySelector(".header");
    const toggle = d.querySelector(".site-menu-toggle");
    assert.ok(header.classList.contains("menu-ready"));
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    toggle.click();
    assert.ok(header.classList.contains("is-menu-open"));
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    assert.match(toggle.textContent, /Закрыть/);
    header.querySelector(".nav a").focus();
    header.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.equal(d.activeElement, toggle);
    toggle.click();
    d.querySelector("main").click();
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    toggle.click();
    media.dispatchEvent(new w.Event("change"));
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    const noJs = new JSDOM(markup.index);
    assert.ok(!noJs.window.document.querySelector(".header").classList.contains("menu-ready"));
    noJs.window.close();
});

test("language and theme controls keep preferences and accessible labels", async (t) => {
    const { d, w } = await fixture(t);
    d.querySelector(".site-menu-toggle").click();
    d.querySelector('[data-lang="en"]').click();
    assert.equal(d.documentElement.lang, "en");
    assert.equal(w.localStorage.getItem("siteLanguage"), "en");
    assert.match(d.querySelector(".site-menu-toggle").textContent, /Close/);
    assert.equal(d.querySelector('[data-lang="en"]').getAttribute("aria-pressed"), "true");
    assert.equal(d.querySelector('[data-lang="ru"]').getAttribute("aria-pressed"), "false");
    d.querySelector(".theme-toggle").click();
    assert.equal(d.documentElement.dataset.theme, "dark");
    assert.equal(w.localStorage.getItem("siteTheme"), "dark");
    assert.equal(d.querySelector('meta[name="theme-color"]').content, "#101320");
    d.querySelector(".theme-toggle").click();
    assert.equal(d.querySelector('meta[name="theme-color"]').content, "#f4f6fc");
    assert.ok(d.querySelector(".theme-toggle").getAttribute("aria-label"));
});

test("travel starts with mode choice and budget opens from a link or a direct anchor", async (t) => {
    const { d, w } = await fixture(t, "travel", { feature: true });
    assert.ok(d.getElementById("travelPlanner").compareDocumentPosition(d.getElementById("tripBudgetCalculator")) & w.Node.DOCUMENT_POSITION_FOLLOWING);
    const details = d.getElementById("tripBudgetDetails");
    assert.equal(details.open, false);
    for (const id of ["tripStartDate", "tripEndDate", "tripTravelers", "tripRouteSelect", "tripTotalRange"]) assert.ok(details.contains(d.getElementById(id)));
    d.querySelector('a[href="#tripBudgetCalculator"]').click();
    assert.equal(details.open, true);
    assert.notEqual(d.getElementById("tripTotalRange").textContent, "¥0–0");
    const direct = await fixture(t, "travel", { hash: "#tripBudgetCalculator" });
    assert.equal(direct.d.getElementById("tripBudgetDetails").open, true);
});

test("route details use explicit buttons, preserve state on translation and do not flip whole cards", async (t) => {
    const { d, w } = await fixture(t, "travel", { feature: true });
    const button = d.querySelector("[data-route-details]");
    assert.ok(button);
    const id = button.getAttribute("aria-controls");
    const card = button.closest("[data-route-card]");
    assert.equal(card.hasAttribute("tabindex"), false);
    assert.equal(d.getElementById(id).hidden, true);
    card.click();
    assert.equal(d.getElementById(id).hidden, true);
    button.click();
    assert.equal(d.getElementById(id).hidden, false);
    assert.equal(button.getAttribute("aria-expanded"), "true");
    w.appI18n.changeLanguage("en");
    const translated = d.querySelector(`[aria-controls="${id}"]`);
    assert.equal(translated.getAttribute("aria-expanded"), "true");
    assert.match(translated.textContent, /Hide details/);
    translated.click();
    assert.equal(d.getElementById(id).hidden, true);
});

test("move goal is immediately available and both study and work choices remain interactive", async (t) => {
    const { d, errors } = await fixture(t, "move", { feature: true });
    const goals = d.getElementById("goalOptions");
    assert.equal(goals.classList.contains("hidden-content"), false);
    for (const goal of ["study", "work"]) {
        const button = goals.querySelector(`[data-goal="${goal}"]`);
        assert.ok(button);
        button.click();
        assert.ok(button.classList.contains("active"));
    }
    assert.deepEqual(errors, []);
});

test("service detail controls expose expanded state and keep the request form available", async (t) => {
    const { d } = await fixture(t, "services", { feature: true });
    const button = d.querySelector("[data-service-target]");
    const panel = d.getElementById(button.getAttribute("aria-controls"));
    assert.ok(panel);
    button.click();
    assert.equal(button.getAttribute("aria-expanded"), "true");
    assert.equal(panel.classList.contains("hidden-content"), false);
    button.click();
    assert.equal(button.getAttribute("aria-expanded"), "false");
    assert.equal(panel.classList.contains("hidden-content"), true);
    d.querySelector("[data-service-form-link]").click();
    assert.equal(d.getElementById("serviceRequestForm").classList.contains("hidden-content"), false);
});

test("shared text and button color pairs meet normal-text contrast in both themes", async () => {
    const css = await read("assets/css/site-ui.css");
    const channels = (hex) => hex.match(/[a-f\d]{2}/gi).map((part) => parseInt(part, 16));
    const luminance = (color) => {
        const rgb = (Array.isArray(color) ? color : channels(color)).map((channel) => channel / 255).map((value) => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
        return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
    };
    const checkContrast = (foreground, background, label) => {
        const pair = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
        assert.ok((pair[0] + .05) / (pair[1] + .05) >= 4.5, label);
    };
    const alphaColors = (block) => Object.fromEntries([...block.matchAll(/--ui-([a-z-]+):\s*rgb\((\d+) (\d+) (\d+) \/ (\d+)%\)/g)].map((m) => [m[1], { rgb: m.slice(2, 5).map(Number), alpha: Number(m[5]) / 100 }]));
    const over = (surface, background) => surface.rgb.map((value, index) => value * surface.alpha + background[index] * (1 - surface.alpha));
    const glassBlocks = [css.match(/@supports[\s\S]*?:root\s*\{([^}]+)\}/)[1], css.match(/@supports[\s\S]*?html\[data-theme="dark"\]\s*\{([^}]+)\}/)[1]];
    let themeIndex = 0;
    for (const block of css.matchAll(/(?:^:root|^html\[data-theme="dark"\])\s*\{([^}]+)\}/gm)) {
        const colors = Object.fromEntries([...block[1].matchAll(/--ui-([a-z-]+):\s*(#[a-f\d]{6})/gi)].map((match) => [match[1], match[2]]));
        for (const [fg, bg] of [["ink", "bg"], ["muted", "surface"], ["muted", "soft"], ["surface", "accent"], ["surface", "accent-end"]]) {
            checkContrast(colors[fg], colors[bg], `${fg}/${bg}: ${colors[fg]}/${colors[bg]}`);
        }
        const glass = alphaColors(glassBlocks[themeIndex++]);
        const glows = Object.values(alphaColors(block[1]));
        // All extreme combinations of the page's bounded gradient layers, not
        // just the opaque fallback swatches; CSS paints the first layer last.
        for (let mask = 0; mask < 8; mask++) {
            let background = channels(colors.bg);
            for (let index = glows.length - 1; index >= 0; index--) if (mask & (1 << index)) background = over(glows[index], background);
            for (const foreground of [colors.ink, colors.muted]) {
                checkContrast(foreground, background, "text over page glow");
                for (const surface of [glass.glass, glass["glass-soft"]]) checkContrast(foreground, over(surface, background), "text over frosted panel");
            }
        }
        for (const background of [[0, 0, 0], [255, 255, 255]]) checkContrast(colors.muted, over(glass["glass-strong"], background), "sticky header over arbitrary scrolling content");
    }
    assert.match(css, /prefers-reduced-motion:reduce/);
    assert.match(css, /\.theme-toggle::before\s*\{[^}]*content:\s*"☼" !important/);
});

test("glass stylesheet parses and preserves reduced-transparency and high-contrast fallbacks", async (t) => {
    const css = await read("assets/css/site-ui.css");
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on("jsdomError", (error) => errors.push(error.message));
    const dom = new JSDOM(`<!doctype html><style>${css}</style>`, { virtualConsole });
    t.after(() => dom.window.close());
    assert.deepEqual(errors, []);
    assert.ok(dom.window.document.styleSheets[0].cssRules.length > 100);
    assert.match(css, /@supports \(\(backdrop-filter:/);
    assert.match(css, /@media\(prefers-reduced-transparency:reduce\)/);
    assert.match(css, /@media\(forced-colors:active\)/);
    assert.match(css, /--ui-glass: var\(--ui-surface\)/);
    assert.doesNotMatch(css, /#(?:2c5542|24392f|b4d6ad|171e1a)\b/i);
    for (const page of pages) assert.match(markup[page], /site-ui\.css\?v=glass-v1/);
});
