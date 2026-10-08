import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";

const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const html = await read("account.html");
const stylePaths = [...html.matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map(match => match[1]);
const styles = await Promise.all(stylePaths.map(read));

// CSS-cascade regression checks only: jsdom does not measure rendered geometry.
function fixture(t, sheets = styles) {
    const dom = new JSDOM(html);
    t.after(() => dom.window.close());
    const { document } = dom.window;
    document.getElementById("accountDashboard").hidden = false;
    for (const css of sheets) {
        const style = document.createElement("style");
        style.textContent = css; document.head.append(style);
    }
    return { document, computed: element => dom.window.getComputedStyle(element) };
}

test("dashboard cancels legacy sibling spacing without changing stacked budget cards", t => {
    const legacy = fixture(t, [styles[stylePaths.indexOf("assets/css/account.css")]]);
    for (const selector of [".dashboard-progress", ".dashboard-budget", ".dashboard-materials"]) {
        assert.equal(legacy.computed(legacy.document.querySelector(selector)).marginTop, "20px", `Reproduces screenshot: ${selector}`);
    }
    const { document: d, computed } = fixture(t);
    for (const card of d.querySelectorAll("#view-overview .planner-card")) {
        const style = computed(card);
        assert.equal(style.marginTop, "0px", card.className);
        assert.equal(style.marginBottom, "0px", card.className);
        assert.notEqual(style.height, "100%", card.className);
        assert.notEqual(style.minHeight, "100%", card.className);
    }
    // The reset is scoped to overview; secondary sections keep their vertical rhythm.
    const secondBudgetCard = d.querySelector("#view-budget .planner-grid .planner-card + .planner-card");
    assert.equal(computed(secondBudgetCard).marginTop, "0px");
    const stacked = d.createElement("article"); stacked.className = "account-panel planner-card";
    d.getElementById("view-budget").append(stacked);
    assert.equal(computed(stacked).marginTop, "20px");
});

test("dashboard rows own spacing and cards stretch without percentage-height overflow", t => {
    const { document: d, computed } = fixture(t);
    for (const row of d.querySelectorAll(".dashboard-top-row,.dashboard-middle-row,.dashboard-bottom-row")) {
        assert.equal(computed(row).display, "grid");
        assert.equal(computed(row).alignItems, "stretch");
        assert.equal(computed(row).gap, "14px");
    }
    assert.equal(computed(d.querySelector(".planner-next-card")).height, "auto");
    assert.equal(computed(d.querySelector(".dashboard-progress")).minHeight, "auto");
});

test("overview artwork has a constrained box and never stretches its source proportions", t => {
    const { document: d, computed } = fixture(t);
    for (const image of d.querySelectorAll(".dashboard-material-grid img")) {
        const style = computed(image);
        assert.equal(style.display, "block");
        assert.equal(style.objectFit, "cover");
        assert.equal(style.maxWidth, "100%");
        assert.equal(style.minWidth, "0px");
    }
});

test("illustrated empty shortcuts keep thumbnails fixed and stage bars use a fluid grid", t => {
    const {document:d, computed} = fixture(t);
    assert.equal(computed(d.querySelector(".dashboard-stage-progress")).display, "grid");
    for (const item of d.querySelectorAll(".dashboard-explore-item")) {
        assert.equal(computed(item).display, "grid");
        assert.equal(computed(item).minWidth, "0px");
        const image = computed(item.querySelector("img"));
        assert.equal(image.width, "56px"); assert.equal(image.height, "56px");
        assert.equal(image.objectFit, "cover");
    }
    assert.equal(computed(d.getElementById("overviewSavedEmpty")).display, "none");
});
