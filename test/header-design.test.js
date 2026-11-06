import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const css = await read("assets/css/site-ui.css"), script = await read("assets/js/site-ui.js");

test("legacy header strengthens only its halo on scroll without changing geometry or navigation", async t => {
    const dom = new JSDOM(await read("move.html"), { url: "https://example.test/move.html", runScripts: "outside-only" });
    t.after(() => { dom.window.dispatchEvent(new dom.window.PageTransitionEvent('pagehide', { persisted: false })); dom.window.close(); });
    const w = dom.window, d = w.document, media = new w.EventTarget();
    w.matchMedia = query => { assert.equal(query, "(max-width: 1240px)"); return media; };
    w.eval(await read('assets/js/script.js'));
    // Measure only the header: the canonical preference bootstrap writes its
    // established defaults before the presentation-only scroll test begins.
    w.localStorage.clear();
    w.eval(await read('dist/test/document-chrome-runtime.js'));
    w.eval(script);
    const header = d.querySelector(".header"), links = [...header.querySelectorAll(".nav a")].map(a => a.href);
    assert.equal(header.classList.contains("is-scrolled"), false);
    Object.defineProperty(w, "scrollY", { configurable: true, value: 180 }); w.dispatchEvent(new w.Event("scroll"));
    assert.equal(header.classList.contains("is-scrolled"), true);
    assert.deepEqual([...header.querySelectorAll(".nav a")].map(a => a.href), links);
    assert.equal(header.getAttribute("style"), null, "scroll must not change height or shift content");
    Object.defineProperty(w, "scrollY", { configurable: true, value: 0 }); w.dispatchEvent(new w.Event("scroll"));
    assert.equal(header.classList.contains("is-scrolled"), false);
    assert.equal(w.localStorage.length, 0);
});

test("header assets are small self-contained vectors; halo, reduced motion and readability have fallbacks", async () => {
    for (const name of ["header-torii", "header-fuji"]) {
        const svg = await read(`assets/images/ui/${name}.svg`);
        const doc = new JSDOM(svg, { contentType: "image/svg+xml" });
        assert.equal(doc.window.document.querySelector("parsererror"), null);
        assert.ok(svg.length < 6000);
        assert.doesNotMatch(svg, /<script|<foreignObject|<image|https?:\/\/(?!www\.w3\.org)/);
        doc.window.close();
        assert.ok(css.includes(`${name}.svg`));
    }
    assert.match(css, /--header-glow-opacity:\s*\.5/);
    assert.match(css, /\.header::before\s*\{[^}]*pointer-events:\s*none/s);
    assert.match(css, /@media\(prefers-reduced-transparency:reduce\)[\s\S]*\.header::before \{ display: none/);
    assert.match(css, /@media\(forced-colors:active\)[\s\S]*color: LinkText/);
    assert.match(css, /@media\(prefers-reduced-motion:reduce\)[\s\S]*animation: none !important/);
    assert.doesNotMatch(css.match(/\.header\.is-scrolled\s*\{[^}]*\}/)?.[0] || "", /height|padding|margin|transform/);
});
