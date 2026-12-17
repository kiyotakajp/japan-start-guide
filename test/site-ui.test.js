import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { runInContext } from "node:vm";
import { JSDOM, VirtualConsole } from "jsdom";

const pages = ["index", "move", "travel", "videos", "services", "account", "personal-route"];
const navPages = ["index", "move", "map", "travel", "guide", "videos", "services", "account"];
const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const markup = Object.fromEntries(await Promise.all(pages.map(async (page) => [page, await read(`${page}.html`)])));
const scripts = Object.fromEntries(await Promise.all(["script", "site-ui", "travel", "move-detail-copy", "move", "services", "personal-route"].map(async (name) => [name, await read(`assets/js/${name}.js`)])));
const tick = async () => { for (let i = 0; i < 3; i++) await new Promise(setImmediate); };
const catalogSource = await read("assets/js/guide-catalog.js");
const institutionSource = await read("assets/js/institution-data.js");
const collegeSource = await read("assets/js/college-data.js");
const profilesSource = await read("assets/js/school-profiles.js");
const englishSource = await read("assets/js/english-programs.js");
const studyContextSource = await read("dist/client/assets/study-context.js");
const matcherSource = await read("assets/js/route-matcher.js");
const workSource = await read("assets/js/work-guide.js");
const explorerSource = await read("assets/js/work-explorer.js");
const tripSources = await Promise.all(["trip-rates", "trip-budget"].map(name=>read(`assets/js/${name}.js`)));

test("catalogue details use sourced fee text in all languages without saving reference invoices", async t => {
    const { w } = await fixture(t, "move", { feature: true });
    for (const language of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(language);
        for (const type of ["language", "university", "college"]) for (const [index, school] of w.JSGGuideCatalog.study[type].institutions.entries()) {
            const view = w.moveQA.getLocalizedInstitution(school);
            assert.equal(view.cost, w.JSGInstitutionData.get(school.name).fees.text[language]);
            const holder = w.document.createElement("div");
            holder.innerHTML = w.renderInstitutionDetails(type, { ...school, originalIndex: index });
            assert.ok(holder.querySelector(".institution-facts"));
            assert.equal(holder.querySelector(".institution-facts").open, false);
            assert.doesNotMatch(holder.textContent, /undefined|NaN/);
            if (school.i18n && language !== "ru") assert.doesNotMatch(holder.textContent, /[А-Яа-яЁё]/);
            assert.equal(w.getAnnualStudyCost(type, school), null);
            if (language !== "ru") assert.doesNotMatch(holder.querySelector(".institution-facts").textContent, /[А-Яа-яЁё]/);
        }
    }
});

async function fixture(t, page = "index", { feature = false, hash = "" } = {}) {
    const dom = new JSDOM(markup[page], { url: `https://guide.example/${page}.html${hash}`, runScripts: "outside-only", pretendToBeVisual: true });
    const w = dom.window;
    t.after(() => w.close());
    w.HTMLElement.prototype.scrollIntoView = function () {};
    // jsdom has no native dialog interaction/layout implementation. Model its
    // open/close lifecycle only; this does not claim browser focus-trap QA.
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.HTMLDialogElement.prototype.close = function () {
        if (!this.open) return;
        this.open = false;
        this.dispatchEvent(new w.Event("close"));
    };
    const media = new w.EventTarget();
    media.matches = true;
    w.matchMedia = () => media;
    const errors = [];
    w.addEventListener("error", (event) => errors.push(event.error));
    w.fetch = () => { throw new Error("Presentation tests must not access external services"); };
    // Separate classic script evaluations preserve browser load order and avoid
    // hoisting a feature's t() wrapper into the shared script's initialization.
    for (const source of [scripts.script, catalogSource, institutionSource, collegeSource, profilesSource, englishSource, studyContextSource, explorerSource, workSource, matcherSource, ...tripSources, feature && page === "move" && scripts["move-detail-copy"], feature && scripts[page], scripts["site-ui"]].filter(Boolean)) runInContext(source, dom.getInternalVMContext());
    runInContext("window.uiTranslations = translations;", dom.getInternalVMContext());
    if (feature && page === "move") runInContext("window.moveQA = { data: moveData, getRequirementInfo, getLocalizedRequirements, getLocalizedInstitution };", dom.getInternalVMContext());
    await tick();
    assert.deepEqual(errors, []);
    return { w, d: w.document, media, errors };
}

test("existing work cards enter the same work quiz and localize the SSW warning", async (t) => {
    const {w,d,errors}=await fixture(t,"move",{feature:true});
    d.querySelector('[data-goal="work"]').click();
    for(const [path,target] of [["career","company"],["baito","baito"],["ssw","ssw"]]) {
        d.querySelector(`[data-work-path="${path}"]`).click();
        for(const lang of ["en","jp","ru"]) {
            w.appI18n.changeLanguage(lang);
            const entry=d.querySelector('#workPathResult .work-route-entry');
            assert.ok(entry); assert.equal(d.querySelectorAll('.work-route-entry').length,1);
            assert.equal(new URL(entry.querySelector('a').href).searchParams.get("work"),target);
            if(path==="ssw")assert.match(entry.textContent,/COE/);
            if(lang!=="ru")assert.doesNotMatch(entry.textContent,/[А-Яа-яЁё]/);
        }
    }
    assert.deepEqual(errors,[]);
});

test("school details link directly to an estimate without inventing a campus", async (t) => {
    const { w,d } = await fixture(t,"move",{feature:true});
    d.querySelector('[data-goal="study"]').click();
    d.querySelector('[data-study="language"]').click();
    d.querySelector('[data-institution-id="language-5"]').click();
    for (const lang of ["ru","en","jp"]) {
        w.appI18n.changeLanguage(lang);
        const link = d.querySelector('#institutionDialog .institution-cost-link');
        const url = new URL(link.href);
        assert.equal(url.searchParams.get("quickSchool"),"language-5");
        assert.equal(url.searchParams.get("quickCity"),"Kyoto");
        assert.equal(url.searchParams.get("quickMonths"),"12");
        if(lang !== "ru") assert.doesNotMatch(link.textContent,/[А-Яа-яЁё]/);
    }
    d.getElementById("institutionDialog").close();
    d.querySelector('[data-institution-id="language-10"]').click();
    assert.equal(new URL(d.querySelector('#institutionDialog .institution-cost-link').href).searchParams.get("quickCity"),"");
});

test("map handoff keeps English, city and path in catalogue, its details and both return links", async t => {
    const {w,d,errors} = await fixture(t, "move", {feature:true, hash:"?path=university&teaching=english&city=kyoto&school=university-11#study"});
    for (const lang of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(lang);
        assert.equal(d.getElementById("institutionCitySelect").value,"kyoto");
        assert.equal(d.getElementById("institutionTeachingEnglish").getAttribute("aria-pressed"),"true");
        assert.ok(d.querySelectorAll(".institution-tile").length > 0);
        assert.equal(d.getElementById("institutionDialog").open,true);
        for (const selector of ["[data-study-map]", "[data-study-route]", "#institutionDialog .institution-cost-link"]) {
            const q = new URL(d.querySelector(selector).href).searchParams;
            assert.equal(q.get("city"),"kyoto"); assert.equal(q.get("teaching"),"english"); assert.equal(q.get("path"),"university");
        }
    }
    d.getElementById("institutionDialog").close();
    d.getElementById("institutionTeaching-both").click();
    assert.equal(new URL(d.querySelector("[data-study-map]").href).searchParams.get("teaching"),"both");
    d.getElementById("institutionResetFilters").click();
    assert.equal(new URL(d.querySelector("[data-study-map]").href).searchParams.has("city"),false);
    assert.equal(new URL(w.location.href).searchParams.get("teaching"),"any");
    assert.deepEqual(errors,[]);
});

test("language-school stage keeps the following English programme preference without hiding preparation schools", async t => {
    const {w,d} = await fixture(t, "move", {feature:true, hash:"?path=language-university&teaching=english&city=kyoto&school=language-5#study"});
    assert.equal(d.getElementById("institutionDialog").open,true);
    const q=new URL(d.querySelector(".institution-cost-link").href).searchParams;
    assert.equal(q.get("path"),"language-university"); assert.equal(q.get("teaching"),"english"); assert.equal(q.get("quickCity"),"Kyoto");
    assert.match(d.getElementById("institutionFilters").textContent,/подготовка в языковой школе/);
    d.getElementById("institutionDialog").close();
    d.querySelector('[data-study="university"]').click();
    assert.equal(d.getElementById("institutionCitySelect").value,"kyoto");
    assert.equal(new URL(w.location.href).searchParams.get("path"),"language-university");
    assert.ok(d.querySelectorAll(".institution-tile").length > 0);
});

test("zero-result city stays visible instead of reverting to all cities; Japanese and both are genuine filters", async t => {
    const {w,d}=await fixture(t,"move",{feature:true,hash:"?path=college&teaching=japanese&city=beppu#study"});
    assert.equal(d.getElementById("institutionCitySelect").value,"beppu");
    assert.equal(d.querySelectorAll(".institution-tile").length,0);
    assert.equal(new URL(d.querySelector("[data-study-route]").href).searchParams.get("city"),"beppu");
    const context = w.JSGStudyContext;
    assert.equal(context.read(w.location.search).teaching,"japanese");
    d.getElementById("institutionResetFilters").click();
    d.querySelector('[data-study="university"]').click();
    d.getElementById("institutionTeaching-japanese").click();
    const japaneseIds = [...d.querySelectorAll("[data-institution-toggle]")].map(el => el.dataset.institutionId);
    d.getElementById("institutionTeachingEnglish").click();
    const englishIds = [...d.querySelectorAll("[data-institution-toggle]")].map(el => el.dataset.institutionId);
    d.getElementById("institutionTeaching-both").click();
    assert.deepEqual([...d.querySelectorAll("[data-institution-toggle]")].map(el => el.dataset.institutionId).sort(), [...new Set([...japaneseIds,...englishIds])].sort());
});

test("all seven pages share navigation, one main target, unique IDs and valid local assets", async (t) => {
    for (const page of pages) {
        const { d, w } = await fixture(t, page);
        const ids = [...d.querySelectorAll("[id]")].map((node) => node.id);
        assert.equal(ids.length, new Set(ids).size, `${page}: duplicate IDs`);
        assert.equal(d.querySelectorAll("main").length, 1);
        const skip = d.querySelector(".site-skip-link");
        assert.equal(d.querySelector(skip.getAttribute("href")), d.querySelector("main"));
        assert.equal(d.querySelector("main").getAttribute("tabindex"), "-1");
        assert.deepEqual([...d.querySelectorAll(".header .nav a")].map((a) => a.getAttribute("href")), navPages.map((p) => `${p}.html`));
        const currentLink = d.querySelector('.header a[aria-current="page"]');
        if (navPages.includes(page)) assert.equal(currentLink.getAttribute("href"), `${page}.html`);
        else assert.equal(currentLink, null);
        const styles = [...d.querySelectorAll('link[rel="stylesheet"]')].map((link) => link.getAttribute("href"));
        assert.ok(styles.some((path) => path.includes("site-ui.css")));
        assert.match(styles.at(-1), page === "index" ? /home-start.css/ : page === "account" ? /account-workspace.css/ : page === "personal-route" ? /route-background.css/ : page === "travel" ? /travel-budget.css/ : page === "move" ? /move-landing.css/ : /visitor-tools.css/);
        if (page === "travel") assert.match(styles.at(-2), /travel-landing.css/);
        for (const asset of d.querySelectorAll('script[src],link[rel="stylesheet"],img[src]')) {
            const path = asset.getAttribute("src") || asset.getAttribute("href");
            if (!/^(https?:|data:)/.test(path)) await read(path.split("?")[0].replace(/^\/map-assets\//, "server/owner-map/assets/").replace(/^\/react-assets\/assets\//, "dist/client/assets/"));
        }
        for (const node of d.querySelectorAll('[data-i18n^="ui"]')) {
            for (const language of ["ru", "en", "jp"]) assert.ok(w.uiTranslations[language][node.dataset.i18n], `${page}: ${language}: ${node.dataset.i18n}`);
        }
    }
});

test("recommendation links open the exact itinerary and institution", async (t) => {
    const travel = await fixture(t, "travel", { feature: true, hash: "?route=culture-kyoto-nara#readyRoutes" });
    const card = travel.d.querySelector('[data-route-card="culture-kyoto-nara"]');
    assert.equal(card.querySelector('.route-side-back').hidden, false);
    const move = await fixture(t, "move", { feature: true, hash: "?school=language-0#study" });
    assert.equal(move.d.getElementById('institutionDialog').open, true);
    assert.match(move.d.getElementById('institutionDialogTitle').textContent, /ISI/);
});

test("short pages grow their main area so the footer follows content at the viewport bottom", async (t) => {
    const { d, w } = await fixture(t, "personal-route");
    const style = d.createElement('style');
    style.textContent = await read('assets/css/site-ui.css');
    d.head.append(style);
    assert.equal(w.getComputedStyle(d.body).display, 'flex');
    assert.equal(w.getComputedStyle(d.body).flexDirection, 'column');
    assert.equal(w.getComputedStyle(d.querySelector('main')).flexGrow, '1');
    assert.equal(w.getComputedStyle(d.querySelector('body > .footer')).flexShrink, '0');
});

test("menu does not move an outside pointer target before its click, but still closes on keyboard focusout", async (t) => {
    const { w, d } = await fixture(t);
    const header = d.querySelector('.header'), toggle = d.querySelector('.site-menu-toggle'), target = d.querySelector('.home-route-button');
    toggle.click();
    target.dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
    header.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true, relatedTarget: target }));
    assert.equal(toggle.getAttribute('aria-expanded'), 'true');
    target.dispatchEvent(new w.Event('pointerup', { bubbles: true }));
    target.dispatchEvent(new w.Event('click', { bubbles: true }));
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
    toggle.click();
    header.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true, relatedTarget: target }));
    assert.equal(toggle.getAttribute('aria-expanded'), 'false');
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

test("route flips use explicit buttons and preserve the visible side on translation", async (t) => {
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
    assert.match(translated.textContent, /Back to cover/);
    assert.equal(translated.closest("article").querySelector(".route-side-front").hidden, true);
    translated.click();
    assert.equal(d.getElementById(id).hidden, true);
});

test("all fourteen itineraries have local illustrated covers, readable source content and complete actions", async (t) => {
    const { d } = await fixture(t, "travel", { feature: true, hash: "#readyRoutes" });
    assert.equal(d.getElementById("readyRoutes").classList.contains("hidden-content"), false);
    const cards = [...d.querySelectorAll("[data-route-card]")];
    assert.equal(cards.length, 14);
    const imageSources = new Set();
    for (const card of cards) {
        const img = card.querySelector(".route-cover-image");
        const src = img.getAttribute("src"); imageSources.add(src);
        assert.match(src, /^assets\/images\/travel\/[a-z0-9/-]+\.webp$/);
        const bytes = await readFile(new URL("../" + src, import.meta.url));
        assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
        assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
        assert.equal(img.getAttribute("loading"), "lazy"); assert.equal(img.alt, "");
        assert.ok(d.getElementById(card.getAttribute("aria-labelledby")));
        assert.ok(card.querySelector(".route-card-description").textContent.trim());
        assert.ok(card.querySelector(".route-itinerary-list li"));
        assert.equal(card.querySelector("[data-route-plan]").open, true);
        for (const action of ["budget", "map", "details"]) assert.ok(card.querySelector("[data-route-" + action + "]"));
        assert.equal(card.querySelector(".route-side-back").hidden, true);
        assert.equal(card.querySelector(".route-side-front").hidden, false);
        assert.equal(card.querySelector(".route-face,.route-flip-inner"), null);
    }
    assert.ok(imageSources.size >= 12, "route covers should vary with the destination");
});

test("itinerary disclosure, filters and selected map route survive language changes", async (t) => {
    const { w, d, errors } = await fixture(t, "travel", { feature: true });
    const id = "culture-kyoto-nara";
    const plan = () => d.querySelector('[data-route-plan="' + id + '"]');
    plan().open = true;
    for (const language of ["en", "jp", "ru"]) {
        w.appI18n.changeLanguage(language);
        assert.equal(plan().open, true);
        const card = plan().closest("article");
        for (const selector of [".route-cover h3", ".route-city-trail", ".route-card-actions", ".route-itinerary summary"]) {
            if (language !== "ru") assert.doesNotMatch(card.querySelector(selector).textContent, /[А-Яа-яЁё]/);
        }
    }
    d.querySelector('[data-route-filter="food"]').click();
    assert.equal(plan(), null);
    assert.equal(d.querySelector('[data-route-filter="food"]').getAttribute("aria-pressed"), "true");
    assert.equal(d.querySelector('[data-route-filter="all"]').getAttribute("aria-pressed"), "false");
    d.querySelector('[data-route-filter="all"]').click();
    assert.equal(plan().open, true);
    d.querySelector('[data-route-map="' + id + '"]').click();
    assert.equal(d.querySelector('[data-route-map="' + id + '"]').getAttribute("aria-pressed"), "true");
    assert.ok(d.querySelector('[data-route-card="' + id + '"]').classList.contains("is-map-active"));
    assert.equal(plan().open, true);
    w.appI18n.changeLanguage("jp");
    assert.equal(plan().open, true);
    assert.equal(d.querySelector('[data-route-map="' + id + '"]').getAttribute("aria-pressed"), "true");
    d.querySelector('[data-route-map="' + id + '"]').click();
    assert.equal(d.querySelector('[data-route-map="' + id + '"]').getAttribute("aria-pressed"), "false");
    plan().open = false;
    w.appI18n.changeLanguage("en");
    assert.equal(plan().open, false);
    assert.deepEqual(errors, []);
});

test("trip calculator rejects reversed dates and invalid party sizes in all languages", async (t) => {
    const {w,d}=await fixture(t,"travel",{feature:true});
    const start=d.getElementById("tripStartDate"),end=d.getElementById("tripEndDate"),people=d.getElementById("tripTravelers");
    const refresh=()=>end.dispatchEvent(new w.Event("input"));
    for(const lang of ["ru","en","jp"]){
        w.appI18n.changeLanguage(lang);start.value="2027-04-20";end.value="2027-04-10";refresh();
        assert.equal(d.getElementById("tripTotalRange").textContent,"—");
        assert.equal(end.getAttribute("aria-invalid"),"true");
        assert.ok(d.getElementById("tripBudgetStatus").textContent);
        if(lang!=="ru")assert.doesNotMatch(d.getElementById("tripBudgetStatus").textContent,/[А-Яа-яЁё]/);
        end.value="2027-04-25";refresh();assert.notEqual(d.getElementById("tripTotalRange").textContent,"—");
        for(const value of ["","0","9","1.5"]){people.value=value;refresh();assert.equal(d.getElementById("tripTotalRange").textContent,"—");assert.equal(people.getAttribute("aria-invalid"),"true");}
        people.value="2";refresh();assert.equal(people.getAttribute("aria-invalid"),"false");
    }
    start.value="";refresh();assert.equal(d.getElementById("tripTotalRange").textContent,"—");
    end.value="";refresh();assert.notEqual(d.getElementById("tripTotalRange").textContent,"—");assert.equal(d.getElementById("tripBudgetStatus").hidden,false);
});

test("trip dates count both travel days, do not silently cap longer stays, and same-day trips have no hotel nights", async (t) => {
    const {w,d}=await fixture(t,"travel",{feature:true});
    const start=d.getElementById("tripStartDate"),end=d.getElementById("tripEndDate");
    start.value="2027-04-01";end.value="2027-04-07";end.dispatchEvent(new w.Event("input"));
    assert.match(d.getElementById("tripSummaryRoute").textContent,/7 дн\./);
    end.value="2027-05-10";end.dispatchEvent(new w.Event("input"));assert.match(d.getElementById("tripSummaryRoute").textContent,/40 дн\./);
    end.value=start.value;end.dispatchEvent(new w.Event("input"));assert.match(d.getElementById("tripSummaryRoute").textContent,/1 дн\./);
    assert.equal(d.getElementById("tripStayRange").textContent.replace(/\D/g,""),"0");
    d.getElementById("tripRouteSelect").value="golden-10";end.dispatchEvent(new w.Event("input"));
    assert.match(d.getElementById("tripBudgetStatus").textContent,/маршрут — 10 дн/);
});

test("every itinerary can open its calculator without overwriting personal dates or traveler count", async (t) => {
    const { w, d, errors } = await fixture(t, "travel", { feature: true });
    const start = d.getElementById("tripStartDate"); const end = d.getElementById("tripEndDate");
    start.value = "2027-10-01"; end.value = "2027-10-14";
    d.getElementById("tripTravelers").value = "3";
    for (const language of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(language);
        for (const button of d.querySelectorAll("[data-route-budget]")) {
            d.getElementById("tripBudgetDetails").open = false;
            button.click();
            assert.equal(d.getElementById("tripRouteSelect").value, button.dataset.routeBudget);
            assert.equal(d.getElementById("tripBudgetDetails").open, true);
            assert.equal(d.activeElement, d.getElementById("tripRouteSelect"));
            assert.equal(start.value, "2027-10-01"); assert.equal(end.value, "2027-10-14");
            assert.equal(d.getElementById("tripTravelers").value, "3");
            assert.notEqual(d.getElementById("tripTotalRange").textContent, "¥0–0");
        }
    }
    assert.deepEqual(errors, []);
});

test("route styling isolates artwork, preserves natural height and supports accessible fallbacks", async (t) => {
    const { w, d } = await fixture(t, "travel", { feature: true });
    const css = await read("assets/css/route-cards.css");
    const style = d.createElement("style");
    style.textContent = await read("assets/css/style.css") + "\n" + await read("assets/css/site-ui.css") + "\n" + css;
    d.head.append(style);
    const card = d.querySelector(".route-visual-card");
    const gridStyle = w.getComputedStyle(d.getElementById("readyRoutesGrid"));
    assert.equal(gridStyle.gridAutoRows, "auto", "legacy 1fr rows must not equalize the whole catalogue");
    assert.equal(gridStyle.alignItems, "start", "legacy !important stretch must be overridden");
    assert.equal(w.getComputedStyle(card).alignSelf, "start");
    assert.equal(w.getComputedStyle(card).height, "auto");
    assert.equal(w.getComputedStyle(card).minHeight, "0px");
    assert.equal(w.getComputedStyle(card.querySelector(".route-cover")).position, "relative");
    assert.equal(w.getComputedStyle(card.querySelector(".route-cover-image")).position, "absolute");
    assert.equal(w.getComputedStyle(card.querySelector(".route-cover-image")).objectFit, "cover");
    assert.equal(w.getComputedStyle(card.querySelector(".route-cover h3")).color, "rgb(255, 255, 255)");
    assert.equal(w.getComputedStyle(card.querySelector(".route-action")).whiteSpace, "normal");
    assert.equal(w.getComputedStyle(card.querySelector(".route-action")).overflowWrap, "anywhere");
    assert.equal(w.getComputedStyle(card.querySelector(".route-side-back")).display, "none");
    card.querySelector("[data-route-details]").click();
    assert.equal(w.getComputedStyle(card.querySelector(".route-side-front")).display, "none");
    assert.notEqual(w.getComputedStyle(card.querySelector(".route-side-back")).display, "none");
    assert.equal(w.getComputedStyle(card.querySelector(".route-side-back")).height, "auto");
    for (const preference of ["prefers-reduced-motion", "prefers-reduced-transparency", "forced-colors"]) assert.ok(css.includes(preference));
    assert.match(css, /max-width: 380px/);
    // Worst case: pure-white image beneath the 78% navy text backing.
    const luminance = [8, 17, 32].map(c => (c * .78 + 255 * .22) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
    const contrast = 1.05 / (luminance[0] * .2126 + luminance[1] * .7152 + luminance[2] * .0722 + .05);
    assert.ok(contrast >= 4.5);
    assert.match(css, /background: rgb\(8 17 32 \/ 78%\)/);
});

test("every card has one visible side with return and Escape focus management in all languages", async (t) => {
    const { w, d, errors } = await fixture(t, "travel", { feature: true });
    for (const language of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(language);
        for (const card of d.querySelectorAll("[data-route-card]")) {
            const front = card.querySelector(".route-side-front");
            const back = card.querySelector(".route-side-back");
            const trigger = card.querySelector("[data-route-details]");
            const backButton = card.querySelector("[data-route-return]");
            trigger.click();
            assert.equal(card.dataset.routeSide, "back");
            assert.equal(front.hidden, true); assert.equal(back.hidden, false);
            assert.equal(d.activeElement, backButton);
            assert.ok(back.contains(d.getElementById(card.getAttribute("aria-labelledby"))));
            backButton.click();
            assert.equal(front.hidden, false); assert.equal(back.hidden, true);
            assert.equal(d.activeElement, trigger);
            trigger.click();
            backButton.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
            assert.equal(front.hidden, false); assert.equal(back.hidden, true);
            assert.equal(d.activeElement, trigger);
            assert.equal(trigger.getAttribute("aria-expanded"), "false");
        }
    }
    const card = d.querySelector("[data-route-card]");
    card.querySelector("[data-route-details]").click();
    card.querySelector('[data-route-section$=":transport"]').open = true;
    w.appI18n.changeLanguage("en");
    assert.equal(d.querySelector("[data-route-card]").dataset.routeSide, "back");
    assert.equal(d.querySelector('[data-route-section$=":transport"]').open, true);
    assert.deepEqual(errors, []);
});

test("card turn animation is optional and respects reduced motion", async (t) => {
    const { w, d } = await fixture(t, "travel", { feature: true });
    const animations = [];
    w.HTMLElement.prototype.animate = function (frames, options) { animations.push({ frames, options }); };
    w.matchMedia = () => ({ matches: false });
    const trigger = d.querySelector("[data-route-details]");
    trigger.click(); trigger.click();
    assert.equal(animations.length, 2);
    assert.match(animations[0].frames[0].transform, /rotateY\(-75deg\)/);
    assert.equal(animations[0].options.duration, 280);
    w.matchMedia = () => ({ matches: true });
    trigger.click();
    assert.equal(animations.length, 2);
    assert.equal(trigger.closest("article").dataset.routeSide, "back");
    delete w.HTMLElement.prototype.animate;
    w.matchMedia = () => ({ matches: false });
    trigger.click();
    assert.equal(trigger.closest("article").dataset.routeSide, "front");
});

test("arrival panel keeps its own inset and study cards keep short titles with romaji in the explanation", async (t) => {
    const { w, d } = await fixture(t, "move", { feature: true, hash: "#study" });
    runInContext(await read("assets/js/visitor-tools.js"), w);
    const style = d.createElement("style");
    style.textContent = await read("assets/css/style.css") + "\n" + await read("assets/css/site-ui.css") + "\n" + await read("assets/css/visitor-tools.css");
    d.head.append(style);
    assert.equal(w.getComputedStyle(d.getElementById("studentLifePanel")).padding, "26px");
    assert.equal(w.getComputedStyle(d.querySelector(".student-life-intro")).marginBottom, "0px");
    assert.equal(w.getComputedStyle(d.querySelector(".arrival-checklist-box")).margin, "0px");
    const toggle = d.getElementById("studentLifeToggle");
    toggle.click(); assert.equal(toggle.getAttribute("aria-expanded"), "true");
    for (const [language, title] of [["ru", "Колледж"], ["en", "Vocational college"], ["jp", "専門学校"]]) {
        w.appI18n.changeLanguage(language); await new Promise(resolve => setTimeout(resolve, 10));
        const card = d.querySelector('[data-study="college"]');
        assert.equal(card.querySelector("h3").textContent, title);
        if (language !== "jp") {
            assert.match(card.querySelector("p").textContent, /専門学校 \(senmon gakkō\)/);
            assert.equal(card.querySelector(".visitor-term-original").textContent, "専門学校");
            assert.equal(w.getComputedStyle(card.querySelector(".visitor-term-original")).display, "inline-block");
        }
        for (const choice of d.querySelectorAll('#studyOptions .move-choice-card')) assert.equal(w.getComputedStyle(choice).minHeight, "0px");
        assert.equal(toggle.getAttribute("aria-expanded"), "true");
    }
    toggle.click(); assert.equal(toggle.getAttribute("aria-expanded"), "false");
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

test("all shared translation keys and accessibility labels are present in all three languages", async (t) => {
    for (const page of pages.filter((name) => name !== "account")) {
        const { d, w } = await fixture(t, page);
        const keys = Object.keys(w.uiTranslations.ru).sort();
        for (const language of ["ru", "en", "jp"]) {
            assert.deepEqual(Object.keys(w.uiTranslations[language]).sort(), keys);
            w.appI18n.changeLanguage(language);
            for (const attribute of ["data-i18n", "data-i18n-placeholder", "data-i18n-title", "data-i18n-aria-label"]) {
                for (const element of d.querySelectorAll(`[${attribute}]`)) {
                    const key = element.getAttribute(attribute);
                    assert.ok(w.uiTranslations[language][key]?.trim(), `${page}/${language}/${key}`);
                    if (attribute === "data-i18n-aria-label") assert.equal(element.getAttribute("aria-label"), w.uiTranslations[language][key]);
                }
            }
        }
    }
});

test("all school admissions and document details retain specific translations without Russian fallbacks", async (t) => {
    const { w } = await fixture(t, "move", { feature: true });
    const qa = w.moveQA;
    assert.equal(Object.keys(w.moveDetailTranslations.entrance).length, 33);
    assert.equal(Object.keys(w.moveDetailTranslations.requirements).length, 20);
    for (const language of ["en", "jp"]) {
        w.appI18n.changeLanguage(language);
        for (const [type, data] of Object.entries(qa.data)) {
            if (!data.requirements) continue;
            const translated = qa.getLocalizedRequirements(type);
            assert.equal(translated.items.length, data.requirements.items.length);
            translated.items.forEach((item, index) => {
                const original = qa.getRequirementInfo(data.requirements.items[index]);
                assert.ok(w.moveDetailTranslations.requirements[original.title], original.title);
                assert.equal(item.bullets.length, original.bullets.length);
                assert.doesNotMatch(JSON.stringify(item), /[А-Яа-яЁё]/, `${type}/${language}/${index}`);
                assert.doesNotMatch(item.description, /important item to check|重要な項目です/);
            });
            for (const school of data.institutions) {
                const view = qa.getLocalizedInstitution(school);
                for (const key of ["level", "cost", "direction", "audience", "review", "entrance"]) if (view[key]) assert.doesNotMatch(view[key], /[А-Яа-яЁё]/, `${school.name}/${language}/${key}`);
                if (school.entrance) assert.equal(view.entrance, (type === "college" && w.JSGInstitutionData.get(school.name)?.requirements?.text[language]) || school.i18n?.[language]?.entrance || w.moveDetailTranslations.entrance[school.name][language === "jp" ? 1 : 0]);
            }
        }
    }
    assert.equal(qa.getRequirementInfo("Справка об окончании японской языковой школы").title, "Справка из японской языковой школы");
    assert.equal(qa.getRequirementInfo("Для сильных японских программ: EJU по японскому часто важнее самого JLPT").title, "EJU / BJT");
});

test("school details open outside the grid, survive translation and return focus on close", async (t) => {
    const { w, d, errors } = await fixture(t, "move", { feature: true });
    d.querySelector('[data-goal="study"]').click();
    for (const type of ["language", "university", "college"]) {
        d.querySelector(`[data-study="${type}"]`).click();
        const card = d.querySelector("[data-institution-card-index]");
        assert.ok(card);
        assert.equal(card.hasAttribute("role"), false);
        assert.equal(card.hasAttribute("tabindex"), false);
        const button = card.querySelector("[data-institution-toggle]");
        const panel = d.getElementById(button.getAttribute("aria-controls"));
        assert.equal(panel.tagName, "DIALOG");
        assert.equal(d.querySelector(".institution-grid").contains(panel), false);
        assert.equal(button.getAttribute("aria-haspopup"), "dialog");
        assert.equal(panel.open, false);
        card.click(); assert.equal(panel.open, false);
        button.click(); assert.equal(panel.open, true);
        assert.equal(d.activeElement.id, "institutionDialogTitle");
        assert.equal(d.getElementById(panel.getAttribute("aria-labelledby")).textContent, card.querySelector("h3").textContent);
        const child = panel.querySelector("[data-favorite-index]");
        const event = new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
        child.dispatchEvent(event); assert.equal(event.defaultPrevented, false);
        child.focus();
        for (const language of ["en", "jp", "ru"]) {
            w.appI18n.changeLanguage(language);
            const currentButton = d.querySelector("[data-institution-toggle]");
            assert.equal(currentButton.getAttribute("aria-expanded"), "true");
            assert.equal(d.getElementById(currentButton.getAttribute("aria-controls")).open, true);
            assert.equal(d.activeElement.dataset.institutionFocus, "favorite");
            if (language !== "ru") assert.doesNotMatch(panel.textContent, /[А-Яа-яЁё]/);
        }
        panel.querySelector("[data-institution-close]").click();
        assert.equal(panel.open, false);
        assert.equal(d.querySelector("[data-institution-toggle]").getAttribute("aria-expanded"), "false");
        assert.equal(d.activeElement, d.querySelector("[data-institution-toggle]"));
        const ids = [...d.querySelectorAll("[id]")].map((node) => node.id);
        assert.equal(ids.length, new Set(ids).size);
    }
    assert.deepEqual(errors, []);
});

test("school cards share stretch sizing and bottom actions without legacy flip faces or clipping", async (t) => {
    const { w, d } = await fixture(t, "move", { feature: true });
    const style = d.createElement("style");
    style.textContent = await read("assets/css/style.css") + "\n" + await read("assets/css/site-ui.css") + "\n" + await read("assets/css/institution-cards.css");
    d.head.append(style);
    d.querySelector('[data-goal="study"]').click();
    d.querySelector('[data-study="college"]').click();
    d.querySelector("[data-institution-toggle]").click();
    assert.equal(d.querySelectorAll(".institution-card-face,.institution-card-flip").length, 0);
    for (const theme of ["light", "dark"]) {
        d.documentElement.dataset.theme = theme;
        const grid = w.getComputedStyle(d.querySelector(".institution-grid"));
        assert.equal(grid.alignItems, "stretch");
        assert.equal(grid.gridAutoRows, "1fr");
        for (const card of d.querySelectorAll(".institution-tile")) {
            const computed = w.getComputedStyle(card);
            assert.equal(computed.display, "flex");
            assert.equal(computed.alignSelf, "stretch");
            assert.equal(computed.minHeight, "0px");
            assert.equal(computed.height, "auto");
            assert.equal(computed.padding, "0px");
            assert.equal(computed.borderRadius, "22px");
            assert.equal(w.getComputedStyle(card.querySelector(".institution-tile-body")).flexGrow, "1");
            assert.equal(w.getComputedStyle(card.querySelector(".institution-tile-footer")).marginTop, "auto");
            assert.equal(w.getComputedStyle(card.querySelector("h3")).overflowWrap, "anywhere");
            assert.equal(w.getComputedStyle(card.querySelector("[data-institution-toggle]")).whiteSpace, "normal");
        }
    }
    const actions = d.querySelector(".institution-dialog .institution-actions");
    const actionStyle = w.getComputedStyle(actions);
    assert.equal(actionStyle.display, "grid");
    assert.equal(actionStyle.gridTemplateColumns.match(/fr\b/g)?.length, 2, "cost and selection each need a flexible column");
    assert.equal(w.getComputedStyle(actions.querySelector(".institution-favorite-btn")).gridColumn, "-2 / -1");
    assert.equal(w.getComputedStyle(actions.querySelector(".institution-select-study-btn")).overflowWrap, "normal");
    assert.equal(w.getComputedStyle(d.querySelector(".institution-select-study-btn")).whiteSpace, "normal");
    assert.equal(w.getComputedStyle(d.querySelector(".institution-dialog")).position, "fixed");
    assert.equal(w.getComputedStyle(d.querySelector(".institution-dialog")).overflow, "auto");
    w.appI18n.changeLanguage("jp");
    assert.equal(w.getComputedStyle(d.querySelector("h1")).letterSpacing, "normal");
    assert.equal(w.getComputedStyle(d.querySelector(".institution-tile h3")).letterSpacing, "normal");
});

test("all institution covers exist and all RU/EN/JP details remain accessible", async (t) => {
    const { w, d, errors } = await fixture(t, "move", { feature: true });
    d.querySelector('[data-goal="study"]').click();
    const assets = new Set();
    for (const language of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(language);
        for (const type of ["language", "university", "college"]) {
            d.querySelector(`[data-study="${type}"]`).click();
            const cards = [...d.querySelectorAll(".institution-tile")];
            assert.equal(cards.length, w.moveQA.data[type].institutions.length);
            for (const card of cards) {
                const cover = card.querySelector(".institution-tile-cover img");
                assets.add(cover.getAttribute("src"));
                assert.equal(cover.alt, ""); // Thematic illustrations, not photos of each school.
                assert.equal(cover.getAttribute("width"), "1200");
                assert.equal(card.querySelectorAll("button").length, 1);
                card.querySelector("button").click();
                const dialog = d.getElementById("institutionDialog");
                assert.equal(dialog.querySelector("h2").textContent, card.querySelector("h3").textContent);
                if (language !== "ru") assert.doesNotMatch(card.textContent + dialog.textContent, /[А-Яа-яЁё]/);
                assert.equal(dialog.querySelector(".institution-link").getAttribute("rel"), "noopener noreferrer");
                dialog.querySelector("[data-institution-close]").click();
                assert.equal(d.activeElement, card.querySelector("button"));
            }
        }
    }
    assert.equal(assets.size, 3);
    for (const path of assets) {
        const bytes = await readFile(new URL("../" + path, import.meta.url));
        assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
        assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    }
    assert.deepEqual(errors, []);
});

test("institution details preserve selection, favorites and filtered identity without duplicate handlers", async (t) => {
    const { w, d, errors } = await fixture(t, "move", { feature: true });
    const saved = [];
    const removed = [];
    w.JapanStartAccount = { saveItem: (...args) => saved.push(args), removeItem: (...args) => removed.push(args) };
    d.querySelector('[data-goal="study"]').click();
    d.querySelector('[data-study="college"]').click();
    const sort = d.getElementById("institutionSortSelect");
    sort.value = "priceDesc";
    sort.dispatchEvent(new w.Event("change"));
    const opener = d.querySelector("[data-institution-toggle]");
    const schoolId = opener.dataset.institutionId;
    const school = w.moveQA.data.college.institutions[Number(schoolId.split("-")[1])];
    opener.click();
    const dialog = d.getElementById("institutionDialog");
    assert.equal(dialog.querySelector("h2").textContent, school.name);
    const favorite = () => dialog.querySelector("[data-favorite-index]");
    favorite().click();
    assert.equal(favorite().classList.contains("saved"), true);
    assert.equal(saved.length, 1);
    const select = dialog.querySelector("[data-select-study-index]");
    select.click();
    assert.equal(select.classList.contains("selected"), true);
    assert.equal(JSON.parse(w.localStorage.getItem("jsgSelectedStudyOption")).id, schoolId);
    for (const language of ["en", "jp", "ru"]) w.appI18n.changeLanguage(language);
    assert.equal(dialog.querySelector("[data-select-study-index]").classList.contains("selected"), true);
    assert.equal(favorite().classList.contains("saved"), true);
    favorite().click();
    assert.equal(favorite().classList.contains("saved"), false);
    assert.equal(removed.length, 1);
    dialog.close(); // Native Escape follows this same close lifecycle.
    assert.equal(d.activeElement.dataset.institutionId, schoolId);
    d.activeElement.click();
    d.querySelector('[data-study="university"]').click();
    assert.equal(dialog.open, false);
    assert.deepEqual(errors, []);
});

test("explorer combines alternative fields and Japanese levels with EJU, city and sorting", async t => {
    const {w,d,errors}=await fixture(t,"move",{feature:true});
    d.querySelector('[data-goal="study"]').click(); d.querySelector('[data-study="university"]').click();
    const chip=(group,value)=>d.querySelector(`[data-filter-group="${group}"][data-filter-value="${value}"]`);
    const ids=()=>[...d.querySelectorAll('[data-institution-id]')].map(el=>el.dataset.institutionId);
    const sorted=values=>[...new Set(values)].sort();
    const reset=()=>d.getElementById('institutionResetFilters').click();
    const only=(group,value)=>{reset();chip(group,value).click();return ids();};
    const n2=only('level','n2'), n1=only('level','n1'), eju=only('extra','eju');
    const business=only('field','business'), science=only('field','science');
    reset();
    assert.equal(d.getElementById('institutionAdvanced').open,false);
    d.getElementById('institutionAdvanced').open=true; await tick();
    chip('level','n2').focus();chip('level','n2').click();
    assert.equal(d.activeElement,chip('level','n2'));
    assert.equal(d.getElementById('institutionAdvanced').open,true);
    chip('level','n1').click();
    assert.deepEqual(sorted(ids()),sorted([...n1,...n2]));
    chip('extra','eju').click();chip('field','business').click();chip('field','science').click();
    const expected=sorted([...n1,...n2].filter(id=>eju.includes(id)&&(business.includes(id)||science.includes(id))));
    assert.deepEqual(sorted(ids()),expected);
    const city=d.getElementById('institutionCitySelect');city.value='kyoto';city.dispatchEvent(new w.Event('change'));
    const kyotoExpected=expected.filter(id=>w.JSGGuideCatalog.schoolCities(w.moveQA.data.university.institutions[Number(id.split('-')[1])]).includes('Kyoto'));
    assert.deepEqual(sorted(ids()),kyotoExpected);
    assert.equal(d.querySelector('.institution-filter-count strong').textContent,String(ids().length));
    const sort=d.getElementById('institutionSortSelect');sort.value='priceDesc';sort.dispatchEvent(new w.Event('change'));
    for(const language of ['en','jp','ru']) {
        w.appI18n.changeLanguage(language);
        assert.deepEqual(sorted(ids()),kyotoExpected);
        assert.equal(d.getElementById('institutionCitySelect').value,'kyoto');
        assert.equal(d.getElementById('institutionSortSelect').value,'priceDesc');
        for(const [group,values] of [['field',['business','science']],['level',['n1','n2']],['extra',['eju']]]) for(const value of values) assert.equal(chip(group,value).getAttribute('aria-pressed'),'true');
        if(language!=='ru') assert.doesNotMatch(d.getElementById('institutionFilters').textContent,/[А-Яа-яЁё]/);
    }
    d.getElementById('institutionRemove-city-value').click();
    assert.equal(d.getElementById('institutionCitySelect').value,'all');
    assert.equal(chip('level','n2').getAttribute('aria-pressed'),'true');
    chip('field','all').click(); assert.equal(chip('field','business').getAttribute('aria-pressed'),'false');
    chip('extra','eju').click(); assert.equal(chip('extra','all').getAttribute('aria-pressed'),'true');
    reset();
    assert.equal(ids().length,w.moveQA.data.university.institutions.length);
    assert.equal(d.querySelectorAll('.institution-active-chip').length,0);
    assert.deepEqual(errors,[]);
});

test("English programmes use explicit undergraduate records and retain source/campus identity",async t=>{
    const {w,d}=await fixture(t,'move',{feature:true});
    const programmes=w.JSGEnglishPrograms.programmes;
    assert.equal(programmes.length,19);
    assert.equal(new Set(programmes.map(p=>p.schoolId)).size,11);
    assert.equal(new Set(programmes.map(p=>p.id)).size,programmes.length);
    const schools=w.JSGGuideCatalog.study.university.institutions;
    for(const p of programmes) {
        assert.equal(p.degree,'bachelor'); assert.equal(p.teaching,'english');
        assert.ok(schools[Number(p.schoolId.split('-')[1])]);
        assert.ok(p.cities.length); assert.ok(p.fields.length);
        for(const lang of ['ru','en','jp']) assert.ok(p.summary[lang]);
        assert.equal(p.checked, ['university-20','university-21'].includes(p.schoolId) ? '2026-10-01' : '2026-09-26');
        for(const url of [p.source,p.admissions,...p.additionalSources]) {
            assert.equal(new URL(url).protocol,'https:');
            assert.match(new URL(url).hostname,/(waseda\.jp|(?:ritsumei|doshisha|sophia|nagoya-u|apu|osaka-u|hokudai|hiroshima-u|kuas|tiu)\.ac\.jp)$/);
        }
    }
    assert.deepEqual([...w.JSGEnglishPrograms.forSchool('university-0')],[],'Kyoto iUP is not falsely all-English');
    assert.deepEqual([...w.JSGEnglishPrograms.forSchool('university-1')],[],'no obsolete PEAK recruitment claim');
    d.querySelector('[data-goal="study"]').click();d.querySelector('[data-study="university"]').click();
    d.getElementById('institutionTeachingEnglish').click();
    assert.equal(d.querySelectorAll('.institution-tile').length,11);
    assert.doesNotMatch(d.getElementById('institutionFilters').textContent,/Английский как бонус/);
});

test("English filtering matches field and campus on one programme and never borrows Japanese or price conditions",async t=>{
    const {w,d,errors}=await fixture(t,'move',{feature:true});
    d.querySelector('[data-goal="study"]').click();d.querySelector('[data-study="university"]').click();
    const chip=(group,value)=>d.querySelector(`[data-filter-group="${group}"][data-filter-value="${value}"]`);
    const select=(id,value)=>{const node=d.getElementById(id);node.value=value;node.dispatchEvent(new w.Event('change'));};
    chip('level','n2').click(); chip('extra','eju').click(); select('institutionSortSelect','priceAsc');
    d.getElementById('institutionTeachingEnglish').click();
    assert.equal(d.querySelectorAll('.institution-tile').length,11,'general Japanese requirements do not reject English programmes');
    assert.equal(d.getElementById('institutionAdvanced'),null);
    assert.equal(d.getElementById('institutionSortSelect').value,'default');
    assert.equal(d.querySelector('#institutionSortSelect option[value="priceAsc"]').disabled,true);
    select('institutionCitySelect','kyoto');chip('field','it').click();
    assert.equal(d.querySelectorAll('.institution-tile').length,1,'Kyoto now has KUAS Engineering; ISSE must not leak from Osaka');
    assert.equal(d.querySelector('#institutionGrid [data-english-programme]').dataset.englishProgramme,'kuas-engineering');
    chip('field','international').click();
    const programs=()=>[...d.querySelectorAll('#institutionGrid [data-english-programme]')].map(e=>e.dataset.englishProgramme).sort();
    assert.deepEqual(programs(),['doshisha-ila','kuas-engineering','ritsu-gs']);
    chip('field','international').click();select('institutionCitySelect','osaka');
    assert.deepEqual(programs(),['ritsu-isse']);
    for(const lang of ['en','jp','ru']) {
        w.appI18n.changeLanguage(lang);
        assert.deepEqual(programs(),['ritsu-isse']);
        if(lang!=='ru') assert.doesNotMatch(d.getElementById('institutionFilters').textContent,/[А-Яа-яЁё]/);
        const link=d.querySelector('.institution-programme > a');
        assert.equal(new URL(link.href).hostname,'en.ritsumei.ac.jp');
        d.querySelector('[data-institution-toggle]').click();
        assert.ok(d.querySelector('#institutionDialog [data-english-programme="ritsu-isse"]'));
        assert.equal(d.querySelector('#institutionDialog [data-english-programme="ritsu-gs"]'),null);
        d.getElementById('institutionDialog').close();
    }
    d.getElementById('institutionTeachingAll').click();
    assert.equal(chip('level','n2').getAttribute('aria-pressed'),'true','returning restores the explicit Japanese filters');
    assert.equal(chip('extra','eju').getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);
});

test("search updates immediately, keeps caret and IME, escapes text, and resets without dead ends",async t=>{
    const {w,d,errors}=await fixture(t,'move',{feature:true});
    d.querySelector('[data-goal="study"]').click();d.querySelector('[data-study="university"]').click();
    let input=d.getElementById('institutionSearchInput');
    input.focus();input.value='G30';input.setSelectionRange(2,2);input.dispatchEvent(new w.InputEvent('input',{bubbles:true}));
    input=d.getElementById('institutionSearchInput');
    assert.equal(d.activeElement,input);assert.equal(input.selectionStart,2);
    assert.equal(d.querySelectorAll('.institution-tile').length,1);
    assert.match(d.querySelector('.institution-tile h3').textContent,/Nagoya/);
    w.appI18n.changeLanguage('en');assert.equal(d.getElementById('institutionSearchInput').value,'G30');
    input=d.getElementById('institutionSearchInput');
    input.value='漢';input.dispatchEvent(new w.InputEvent('input',{bubbles:true,isComposing:true}));
    assert.equal(d.querySelectorAll('.institution-tile').length,1,'do not rebuild mid-composition');
    input.dispatchEvent(new w.CompositionEvent('compositionend',{bubbles:true}));
    assert.equal(d.querySelectorAll('.institution-tile').length,0);
    input=d.getElementById('institutionSearchInput');
    input.value='<img src=x onerror=alert(1)>';input.dispatchEvent(new w.InputEvent('input',{bubbles:true}));
    assert.equal(d.querySelector('#institutionFilters img'),null);
    assert.equal(d.getElementById('institutionSearchInput').value,'<img src=x onerror=alert(1)>');
    d.getElementById('institutionEmptyReset').click();
    assert.equal(d.querySelectorAll('.institution-tile').length,22);
    assert.equal(d.activeElement.id,'institutionSearchInput');
    d.querySelector('[data-study="college"]').click();d.getElementById('institutionTeachingEnglish').click();
    assert.equal(d.querySelectorAll('.institution-tile').length,0);
    assert.ok(d.getElementById('institutionShowEnglish'));
    d.getElementById('institutionShowEnglish').click();
    assert.equal(d.querySelectorAll('.institution-tile').length,11);
    assert.equal(d.getElementById('institutionTeachingEnglish').getAttribute('aria-pressed'),'true');
    d.querySelector('[data-study="language"]').click();
    assert.equal(d.querySelectorAll('.institution-tile').length,0);
    assert.equal(d.getElementById('institutionTeachingEnglish').getAttribute('aria-pressed'),'true', 'switching category must not silently clear teaching language');
    assert.deepEqual(errors,[]);
});

test("filter chip counts reflect other groups and explorer CSS includes responsive accessible states",async t=>{
    const {w,d}=await fixture(t,'move',{feature:true});
    d.querySelector('[data-goal="study"]').click();d.querySelector('[data-study="university"]').click();
    d.getElementById('institutionTeachingEnglish').click();
    const city=d.getElementById('institutionCitySelect');city.value='kyoto';city.dispatchEvent(new w.Event('change'));
    const it=d.querySelector('[data-filter-group="field"][data-filter-value="it"]');
    assert.equal(it.querySelector('small').textContent,'1');
    const international=d.querySelector('[data-filter-group="field"][data-filter-value="international"]');
    assert.equal(international.querySelector('small').textContent,'2');
    international.click();
    assert.equal(d.querySelector('.institution-filter-count strong').textContent,'2');
    const css=await read('assets/css/institution-cards.css');
    const virtualConsole=new VirtualConsole();const errors=[];virtualConsole.on('jsdomError',e=>errors.push(e.message));
    const styled=new JSDOM('<style>'+css+'</style>',{virtualConsole});
    t.after(()=>styled.window.close());
    assert.deepEqual(errors,[]);
    assert.match(css,/prefers-reduced-motion/);assert.match(css,/forced-colors/);
    assert.match(css,/institution-teaching-options \{ grid-template-columns: 1fr/);
});

test("language and city filters do not match incidental reviews or short fragments in school names",async t=>{
    const {w}=await fixture(t,'move',{feature:true});
    const fake={name:'University of Training',city:'Tokyo',level:'N10',direction:'History',tags:[],review:'English, N2 and Kyoto are mentioned only in a comparison.'};
    for(const keyword of ['it','ai','n1']) assert.equal(w.institutionMatchesKeywords(fake,[keyword]),false);
    assert.equal(w.institutionMatchesCity(fake,{keywords:['kyoto']}),false);
    assert.equal(w.institutionMatchesCity({...fake,city:'Tokyo / Kyoto'},{keywords:['kyoto']}),true);
    const languageText=w.institutionLanguageText(fake);
    for(const keyword of ['english','n2']) assert.equal(w.institutionTextMatchesKeywords(languageText,[keyword]),false);
    const positive=w.institutionLanguageText({...fake,level:'Japanese N2/N1; English track available'});
    for(const keyword of ['n1','n2','english']) assert.equal(w.institutionTextMatchesKeywords(positive,[keyword]),true);
});

test("institution modal dismisses only a deliberate backdrop click and closes when filtered out", async (t) => {
    const { w, d } = await fixture(t, "move", { feature: true });
    d.querySelector('[data-goal="study"]').click();
    d.querySelector('[data-study="college"]').click();
    const opener = d.querySelector("[data-institution-toggle]");
    opener.click();
    const dialog = d.getElementById("institutionDialog");
    dialog.getBoundingClientRect = () => ({ left: 10, top: 10, right: 100, bottom: 100 });
    const pointer = (target, name, x, y) => target.dispatchEvent(new w.MouseEvent(name, { bubbles: true, clientX: x, clientY: y }));
    pointer(dialog, "pointerdown", 50, 50);
    pointer(dialog, "click", 0, 0);
    assert.equal(dialog.open, true, "dragging from inside must not dismiss details");
    pointer(dialog, "pointerdown", 0, 0);
    pointer(dialog, "click", 0, 0);
    assert.equal(dialog.open, false);
    assert.equal(d.activeElement, opener);
    opener.click();
    const city = d.getElementById("institutionCitySelect");
    city.value = "osaka";
    city.dispatchEvent(new w.Event("change"));
    assert.equal(dialog.open, false, "KCG in Kyoto is no longer in the filtered result");
    assert.ok(d.querySelectorAll(".institution-tile").length > 0);
    assert.ok([...d.querySelectorAll("[data-institution-toggle]")].every((button) => button.getAttribute("aria-expanded") === "false"));
});

test("video media stays width-driven and long labels can wrap without legacy minimum sizes", async (t) => {
    const { w, d } = await fixture(t, "videos");
    const style = d.createElement("style");
    style.textContent = await read("assets/css/style.css") + "\n" + await read("assets/css/videos.css") + "\n" + await read("assets/css/site-ui.css");
    d.head.append(style);
    const player = d.querySelector(".video-player");
    for (const tag of ["button", "iframe"]) {
        const media = d.createElement(tag); media.className = tag === "button" ? "video-poster" : "";
        player.replaceChildren(media);
        assert.equal(w.getComputedStyle(player).minHeight, "0px");
        assert.equal(w.getComputedStyle(player).width, "100%");
        assert.equal(w.getComputedStyle(player).aspectRatio, "16 / 9");
        assert.equal(w.getComputedStyle(media).position, "absolute");
        assert.equal(w.getComputedStyle(media).minHeight, "0px");
        assert.equal(w.getComputedStyle(media).maxWidth, "100%");
    }
    const chapter = d.createElement("button"); d.querySelector("#videoChapters").append(chapter);
    assert.equal(w.getComputedStyle(chapter).whiteSpace, "normal");
    assert.equal(w.getComputedStyle(chapter).overflowWrap, "anywhere");
    const css = await read("assets/css/site-ui.css");
    assert.match(css, /@media\(max-width:740px\)\s*\{\s*html body.site-refresh .planner-nav \{ flex-wrap: wrap; overflow: visible;/);
    assert.doesNotMatch(css, /TEMPORARY LOCAL QA|font-size: 200% !important/);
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
    for (const page of pages) assert.ok(markup[page].includes('site-ui.css?v=sakura-header-v1'));
    assert.match(css, /url\("\.\.\/images\/ui\/site-background\.webp"\)/);
    assert.match(css, /linear-gradient\(rgb\(244 246 252 \/ 70%\), rgb\(244 246 252 \/ 78%\)\)/);
    assert.match(css, /html\[data-theme="dark"\] body\.site-refresh\s*\{[\s\S]*?rgb\(16 19 32 \/ 72%\)/);
    assert.match(css, /@media\(max-width:900px\)[\s\S]*?background-attachment: scroll/);
    const background = await readFile(new URL("../assets/images/ui/site-background.webp", import.meta.url));
    assert.equal(background.toString("ascii", 0, 4), "RIFF");
    assert.equal(background.toString("ascii", 8, 12), "WEBP");
});

test("home distinguishes one personal quiz from three informational guides in every language", async (t) => {
    const { w, d } = await fixture(t);
    for (const language of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(language);
        const start = d.querySelector('.home-route-entry a[href="personal-route.html"]');
        assert.ok(start);
        assert.equal(d.querySelectorAll('.ui-home-hero .btn-primary').length, 1);
        assert.equal(start.getAttribute("aria-describedby"), "homeRouteHint homeRouteNote");
        for (const id of ["homeRouteHint", "homeRouteNote"]) assert.ok(d.getElementById(id).textContent.trim());
        assert.equal(d.querySelector('.home-explore-links a[data-i18n="homeBrowse"]').getAttribute("href"), "#paths");
        assert.equal(d.querySelector('.home-explore-links a[data-i18n="homeMapLink"]').getAttribute("href"), "map.html");
        assert.deepEqual([...d.querySelectorAll('.journey-card')].map((a) => a.getAttribute("href")), ["move.html#study", "move.html#work", "travel.html"]);
        assert.equal(d.querySelectorAll('#paths a[href*="personal-route"]').length, 0);
        const guide = d.getElementById("paths").textContent;
        assert.doesNotMatch(guide, /Путь\s*0[123]|Path\s*0[123]|ルート\s*0[123]/i);
        for (const node of d.querySelectorAll('.ui-home-hero [data-i18n], #paths [data-i18n]')) {
            const key = node.dataset.i18n;
            assert.equal(node.textContent, w.uiTranslations[language][key], `${language}/${key}`);
            if (language !== "ru") assert.doesNotMatch(node.textContent, /[А-Яа-яЁё]/);
        }
    }
    assert.match(markup.index, /href="personal-route.html" aria-describedby="homeRouteHint homeRouteNote"/);
    assert.match(markup.index, /Какие варианты есть в Японии/);
    assert.doesNotMatch(markup.index, /Три отправные точки|Выбрать учебный путь|Спланировать поездку/);
});

test("home-only entry styles parse and provide bounded controls and keyboard focus", async (t) => {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on("jsdomError", (error) => errors.push(error.message));
    const css = await read("assets/css/home-start.css");
    const dom = new JSDOM(`<!doctype html><style>${css}</style>`, { virtualConsole });
    t.after(() => dom.window.close());
    assert.deepEqual(errors, []);
    assert.match(css, /\.home-route-button[\s\S]*?max-width: 100%;[\s\S]*?min-height: 58px/);
    assert.match(css, /:focus-visible/);
    assert.match(css, /@media \(forced-colors: active\)/);
    assert.doesNotMatch(css, /animation:|@keyframes/);
    for (const page of pages) assert.equal(markup[page].includes("home-start.css"), page === "index");
});

test("home path actions keep padding, wrapping and one arrow in every language", async (t) => {
    const { w, d } = await fixture(t);
    const css = await read("assets/css/site-ui.css");
    const style = d.createElement("style");
    style.textContent = await read("assets/css/style.css") + "\n" + css + "\n" + await read("assets/css/home-start.css");
    d.head.append(style);
    assert.match(css, /\.journey-link::after\s*\{\s*content: none; display: none;/);
    for (const language of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(language);
        const actions = [...d.querySelectorAll(".journey-link")];
        assert.equal(actions.length, 3);
        for (const action of actions) {
            assert.equal((action.textContent.match(/→/g) || []).length, 1);
            const computed = w.getComputedStyle(action);
            assert.equal(computed.padding, "12px 0px");
            assert.equal(computed.boxSizing, "border-box");
            assert.equal(computed.maxWidth, "100%");
            assert.equal(computed.whiteSpace, "normal");
            assert.equal(computed.overflowWrap, "anywhere");
            assert.equal(computed.boxShadow, "none");
        }
    }
});

test("city picker label and select stay inside their own padded surface in every language", async (t) => {
    const { w, d } = await fixture(t, "travel", { feature: true });
    const style = d.createElement("style");
    style.textContent = await read("assets/css/style.css") + "\n" + await read("assets/css/site-ui.css");
    d.head.append(style);
    const box = d.querySelector(".city-select-box");
    const label = box.querySelector("label");
    const select = box.querySelector("select");
    for (const language of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(language);
        assert.ok(label.textContent.trim());
        assert.ok(select.options[0].textContent.trim());
        assert.equal(label.getAttribute("for"), select.id);
        assert.equal(w.getComputedStyle(box).padding, "20px");
        assert.equal(w.getComputedStyle(box).gap, "10px");
        assert.equal(w.getComputedStyle(label).display, "block");
        assert.equal(w.getComputedStyle(label).margin, "0px");
        assert.equal(w.getComputedStyle(label).lineHeight, "1.5");
        assert.equal(w.getComputedStyle(select).display, "block");
        assert.equal(w.getComputedStyle(select).width, "100%");
        assert.equal(w.getComputedStyle(select).minHeight, "52px");
        assert.equal(w.getComputedStyle(select).boxSizing, "border-box");
    }
});
