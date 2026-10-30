import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { browserFixtures, runBrowserScript as runInContext } from "./helpers/browser-fixtures.js";
import { JSDOM } from "jsdom";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const [html, sharedSource, routeSource, accountSyncSource, css] = await Promise.all([
    read("personal-route.html"), read("assets/js/script.js"), read("assets/js/personal-route.js"), read("assets/js/account-sync.js"), read("assets/css/personal-route.css")
]);
const tick = async () => { for (let index = 0; index < 4; index += 1) await new Promise(setImmediate); };
const pages = browserFixtures();
afterEach(() => pages.closeAll());

const catalogSource = await read("assets/js/guide-catalog.js");
const institutionSource = await read("assets/js/institution-data.js");
const collegeSource = await read("assets/js/college-data.js");
const languageSource = await read("dist/client/assets/route-languages.js");
const englishSource = await read("assets/js/english-programs.js");
const matcherSource = await read("assets/js/route-matcher.js");
const pathSource = await read("assets/js/route-path.js");
const flowSource = await read("assets/js/route-flow.js");
const studySource = await read("assets/js/study-plan.js");
const feesSource = await read("assets/js/school-fees.js");
const feesUISource = await read("assets/js/school-fees-ui.js");
const compareSource = await read("assets/js/school-compare.js");
const profilesSource = await read("assets/js/school-profiles.js");
const tuitionSource = await read("assets/js/tuition-estimate.js");
const budgetSource = await read("assets/js/route-budget.js");
const inquirySource = await read("assets/js/school-inquiry.js");
const continuationSource = await read("assets/js/study-continuation.js");
const overviewSource = await read("assets/js/route-overview.js");
const affordabilitySource = await read("assets/js/route-affordability.js");
const housingDataSource = await read("assets/js/housing-data.js");
const housingGuideSource = await read("assets/js/housing-guide.js");
const quizSource = await read("assets/js/route-quiz.js");
const workSource = await read("assets/js/work-guide.js");
const explorerSource = await read("assets/js/work-explorer.js");
const careerSource = await read("assets/js/study-career.js");
const tripSources = await Promise.all(["trip-rates", "trip-budget", "trip-plan", "work-budget", "work-readiness", "work-plan"].map(name=>read(`assets/js/${name}.js`)));

async function fixture(language = "ru", { url = "https://guide.example/personal-route.html", account, storage = {}, beforeInit } = {}) {
    const dom = pages.track(new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true }));
    const { window } = dom;
    window.localStorage.setItem("siteLanguage", language);
    for (const [key, value] of Object.entries(storage)) window.localStorage.setItem(key, JSON.stringify(value));
    if (account) window.JapanStartAccount = account;
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    // jsdom does not implement the native dialog lifecycle. This shim covers
    // application handlers, not browser modal layout or native focus trapping.
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new window.Event("close")); };
    window.HTMLElement.prototype.scrollIntoView = function () {};
    const errors = [];
    window.addEventListener("error", (event) => errors.push(event.error));
    runInContext(sharedSource, dom.getInternalVMContext());
    runInContext(catalogSource, dom.getInternalVMContext());
    runInContext(institutionSource, dom.getInternalVMContext());
    runInContext(collegeSource, dom.getInternalVMContext());
    runInContext(languageSource, dom.getInternalVMContext());
    runInContext(englishSource, dom.getInternalVMContext());
    runInContext(explorerSource, dom.getInternalVMContext());
    runInContext(workSource, dom.getInternalVMContext());
    runInContext(matcherSource, dom.getInternalVMContext());
    runInContext(pathSource, dom.getInternalVMContext());
    runInContext(feesSource, dom.getInternalVMContext());
    runInContext(feesUISource, dom.getInternalVMContext());
    runInContext(studySource, dom.getInternalVMContext());
    runInContext(housingDataSource, dom.getInternalVMContext());
    runInContext(housingGuideSource, dom.getInternalVMContext());
    runInContext(profilesSource, dom.getInternalVMContext());
    runInContext(tuitionSource, dom.getInternalVMContext());
    runInContext(budgetSource, dom.getInternalVMContext());
    runInContext(inquirySource, dom.getInternalVMContext());
    runInContext(continuationSource, dom.getInternalVMContext());
    runInContext(careerSource, dom.getInternalVMContext());
    runInContext(overviewSource, dom.getInternalVMContext());
    runInContext(affordabilitySource, dom.getInternalVMContext());
    for(const source of tripSources) runInContext(source, dom.getInternalVMContext());
    runInContext(compareSource, dom.getInternalVMContext());
    runInContext(flowSource, dom.getInternalVMContext());
    runInContext(quizSource, dom.getInternalVMContext());
    beforeInit?.(window);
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
    // Start another route through the real visible reset action, not hidden quiz buttons.
    if (document.getElementById("routeForm").hidden) {
        document.querySelector("[data-restart-route]").click();
        document.querySelector("[data-confirm-reset]").click();
    }
    while (document.getElementById("routeForm").dataset.quizQuestion !== "goal") document.getElementById("routeBack").click();
    document.querySelector(`[name="goal"][value="${goal}"]`).click();
    document.getElementById("routeNext").click();
    const defaults = { workTarget:"undecided",workSector:"undecided", age: "20-29", education: "bachelor", japanese: "n3", experience: "up2", studyTarget: "undecided", travelStyle: "classic", tripDays: 8, budget: goal === "travel" ? 350000 : 1500000, targetDate: "2027-12", city: "tokyo", companions: "solo" };
    Object.assign(defaults, { english: 'unknown', studyTeaching: 'any', languageSchool: 'later' });
    for (let count = 0; count < 16 && document.getElementById("routeResult").hidden; count++) {
        const name = document.getElementById("routeForm").dataset.quizQuestion;
        const value = Object.hasOwn(answers, name) ? answers[name] : defaults[name];
        if (["budget", "tripDays"].includes(name) && value === null || name === "targetDate" && value === "") {
            document.querySelector(`[data-quiz-unknown="${name}"]`).click();
        } else if (name === 'languageSchool' && (value !== 'later' || document.querySelector('[data-quiz-school-later]').disabled)) {
            const choices = [...document.querySelectorAll('[data-quiz-school]')];
            const chosen = value !== 'later' ? choices.find(button => button.dataset.quizSchool === value) :
                choices.find(button => button.dataset.quizSchool.split(':')[1].toLowerCase() === String(answers.city || defaults.city).toLowerCase()) || choices[0];
            chosen.click();
        } else setValue(window, document.querySelector(`[name="${name}"]`), String(value));
        if (name === 'japanese' && goal === 'study' && document.getElementById('routeLanguageAdvice').classList.contains('route-language-required')) {
            const action = ['english', 'both'].includes(answers.studyTeaching) && answers.languagePath !== 'school' ? 'english' : 'school';
            document.querySelector(`#routeLanguageAdvice [data-language-path="${action}"]`).click();
        }
        if (name === 'education' && answers.educationReview) document.querySelector('[data-education-action="review"]').click();
        if (["japanese", "studyTeaching"].includes(name) && answers.languagePath && !document.getElementById('routeLanguageAdvice').classList.contains('quiz-off')) document.querySelector(`#routeLanguageAdvice [data-language-path="${answers.languagePath}"]`).click();
        // The language-preparation CTA itself advances the current question.
        if (document.getElementById("routeForm").dataset.quizQuestion === name) document.getElementById("routeNext").click();
    }
    await tick();
    assert.equal(document.getElementById("routeResult").hidden, false);
    if (goal === "study" && answers.chooseSchool !== false && document.getElementById("study-city")) {
        // Simulate an explicit choice; the product must never pick the first school itself.
        const city = document.getElementById("study-city");
        if (!city.value) setValue(window, city, "Tokyo");
        const school = document.getElementById("study-school");
        if (school.options.length > 1) setValue(window, school, school.options[1].value);
    }
}

async function completeTripSummary(ctx) {
    await completeRoute(ctx, {goal: 'travel', city: 'kyoto', targetDate: '2027-04', tripDays: 7});
    for (const [name, value] of Object.entries({start:'2027-04-05', country:'russia', origin:'moscow', extra:'0'})) {
        setValue(ctx.window, ctx.document.getElementById(`journey-${name}`), value);
    }
    ctx.document.querySelector('.trip-form').dispatchEvent(new ctx.window.Event('submit', {bubbles:true, cancelable:true}));
    assert.equal(ctx.document.querySelector('.trip-plan').dataset.tripStep, '1');
}

test('questionnaire cannot accept choices before its draft and dynamic questions are ready', async t => {
    const initial = new JSDOM(html); t.after(() => initial.window.close());
    assert.equal(initial.window.document.getElementById('routeForm').hidden, true);
    assert.equal(initial.window.document.getElementById('routeForm').hasAttribute('inert'), true);
    assert.equal(initial.window.document.querySelector('.route-progress-wrap').hidden, true);
    assert.ok(initial.window.document.querySelector('#routeStartup [role="status"]'));
    for (const lang of ['ru', 'en', 'jp']) {
        const ctx = await fixture(lang, { storage: { jsgPersonalRouteDraftV1: { goal: 'work', workTarget: 'company', __question: 'workTarget' } } });
        t.after(() => ctx.dom.window.close());
        assert.equal(ctx.document.getElementById('routeForm').hidden, false);
        assert.equal(ctx.document.getElementById('routeForm').hasAttribute('inert'), false);
        assert.equal(ctx.document.getElementById('routeStartup').hidden, true);
        assert.equal(ctx.document.getElementById('routeApp').getAttribute('aria-busy'), 'false');
        assert.equal(ctx.document.getElementById('routeForm').dataset.quizQuestion, 'workTarget');
        assert.equal(ctx.document.querySelector('[name="workTarget"]').value, 'company');
    }
});

const delayedTravelAnswers = { goal: 'travel', city: 'tokyo', companions: 'solo', travelStyle: 'classic', tripDays: 7, budget: 350000, targetDate: '2027-04' };

test('late saved-route response cannot overwrite a new choice or question after continuing locally', async t => {
    for (const lang of ['ru', 'en', 'jp']) {
        let resolve;
        const ctx = await fixture(lang, { url: 'https://guide.example/personal-route.html?saved=travel&edit=study&keep=yes#result', account: { loadPersonalRoute: () => new Promise(done => { resolve = done; }) } });
        t.after(() => ctx.dom.window.close());
        // Old code has no loading UI: it incorrectly accepts answers, then replaces them.
        ctx.document.querySelector('[data-route-start-local]')?.click();
        ctx.document.querySelector('[name="goal"][value="work"]').click();
        ctx.document.getElementById('routeNext').click();
        const draft = ctx.window.localStorage.getItem('jsgPersonalRouteDraftV1');
        resolve(delayedTravelAnswers); await tick();
        assert.equal(ctx.document.getElementById('routeForm').hidden, false);
        assert.equal(ctx.document.getElementById('routeResult').hidden, true);
        assert.equal(ctx.document.getElementById('routeForm').dataset.quizQuestion, 'workTarget');
        assert.equal(ctx.document.querySelector('[name="goal"]:checked').value, 'work');
        assert.equal(ctx.window.localStorage.getItem('jsgPersonalRouteDraftV1'), draft);
        assert.equal(ctx.window.location.search, '?keep=yes');
        assert.equal(ctx.window.location.hash, '');
        assert.deepEqual(ctx.errors, []);
    }
});

test('evaluating route bootstrap twice does not duplicate question UI or navigation handlers', async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    ctx.document.querySelector('[name="goal"][value="work"]').click();
    ctx.document.getElementById('routeNext').click();
    setValue(ctx.window, ctx.document.querySelector('[name="workTarget"]'), 'undecided');
    const before = ctx.document.getElementById('routeForm').innerHTML;
    runInContext(routeSource, ctx.dom.getInternalVMContext()); await tick();
    assert.ok(ctx.document.getElementById('routeForm').innerHTML === before, 'bootstrap must leave existing question UI untouched');
    ctx.document.getElementById('routeNext').click();
    assert.equal(ctx.document.getElementById('routeForm').dataset.quizQuestion, 'japanese');
});

test('saved routes load behind a busy screen and reveal the saved result, not the initial form', async t => {
    let resolve;
    const ctx = await fixture('en', { url: 'https://guide.example/personal-route.html?saved=travel', account: { loadPersonalRoute: () => new Promise(done => { resolve = done; }) } });
    t.after(() => ctx.dom.window.close());
    assert.equal(ctx.document.getElementById('routeForm').hidden, true);
    assert.equal(ctx.document.getElementById('routeForm').hasAttribute('inert'), true);
    assert.equal(ctx.document.getElementById('routeApp').getAttribute('aria-busy'), 'true');
    assert.equal(ctx.document.querySelector('[data-route-start-local]').hidden, false);
    assert.doesNotMatch(ctx.document.querySelector('[data-route-startup-status]').textContent + ctx.document.querySelector('[data-route-start-local]').textContent, /[А-Яа-яЁё]/);
    resolve(delayedTravelAnswers); await tick();
    assert.equal(ctx.document.getElementById('routeForm').hidden, true);
    assert.equal(ctx.document.querySelector('.route-progress-wrap').hidden, true);
    assert.equal(ctx.document.getElementById('routeResult').hidden, false);
    assert.equal(ctx.document.getElementById('routeStartup').hidden, true);
    assert.equal(ctx.document.getElementById('routeApp').getAttribute('aria-busy'), 'false');
    assert.equal(ctx.document.querySelector('[name="goal"]:checked').value, 'travel');
});

test('slow saved-route loading times out safely and ignores a later response or rejection', async t => {
    for (const outcome of ['resolve', 'reject']) {
        let settle, timeout, cleared = false;
        const draft = { goal: 'work', workTarget: 'company', __question: 'workTarget' };
        const ctx = await fixture('jp', {
            url: 'https://guide.example/personal-route.html?saved=travel', storage: { jsgPersonalRouteDraftV1: draft },
            account: { loadPersonalRoute: () => new Promise((resolve, reject) => { settle = outcome === 'resolve' ? resolve : reject; }) },
            beforeInit(window) {
                const set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window);
                window.setTimeout = (callback, ms, ...args) => ms === 8000 ? (timeout = callback, 123456) : set(callback, ms, ...args);
                window.clearTimeout = id => id === 123456 ? (cleared = true) : clear(id);
            }
        });
        t.after(() => ctx.dom.window.close());
        assert.equal(typeof timeout, 'function'); timeout();
        assert.equal(cleared, true);
        assert.equal(ctx.document.getElementById('routeForm').hidden, false);
        assert.equal(ctx.document.getElementById('routeForm').dataset.quizQuestion, 'workTarget');
        const warning = ctx.document.getElementById('routeFormError').textContent;
        assert.match(warning, /下書き/);
        assert.doesNotMatch(warning, /[А-Яа-яЁё]/);
        setValue(ctx.window, ctx.document.querySelector('[name="workTarget"]'), 'undecided');
        ctx.document.getElementById('routeNext').click();
        const saved = ctx.window.localStorage.getItem('jsgPersonalRouteDraftV1');
        settle(outcome === 'resolve' ? delayedTravelAnswers : new Error('network offline')); await tick();
        assert.equal(ctx.document.getElementById('routeForm').dataset.quizQuestion, 'japanese');
        assert.equal(ctx.document.getElementById('routeResult').hidden, true);
        assert.equal(ctx.document.getElementById('routeFormError').hidden, true);
        assert.equal(ctx.window.localStorage.getItem('jsgPersonalRouteDraftV1'), saved);
        assert.deepEqual(ctx.errors, []);
    }
});

test('saved-route failure unlocks the questionnaire and keeps the existing local draft', async t => {
    for (const response of [null, new Error('offline')]) {
        const draft = { goal: 'work', workTarget: 'hsp', __question: 'workTarget' };
        const ctx = await fixture('ru', { url: 'https://guide.example/personal-route.html?saved=travel', storage: { jsgPersonalRouteDraftV1: draft }, account: { async loadPersonalRoute() { if (response instanceof Error) throw response; return response; } } });
        t.after(() => ctx.dom.window.close());
        assert.equal(ctx.document.getElementById('routeForm').hidden, false);
        assert.equal(ctx.document.getElementById('routeForm').hasAttribute('inert'), false);
        assert.equal(ctx.document.querySelector('[name="workTarget"]').value, 'hsp');
        assert.equal(ctx.document.getElementById('routeFormError').hidden, false);
        assert.deepEqual(JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteDraftV1')), draft);
    }
});

test('one malformed local record does not erase or prevent restoring the other record', async t => {
    const draft = { goal: 'work', workTarget: 'company', __question: 'workTarget' };
    const ctx = await fixture('ru', { storage: { jsgPersonalRouteDraftV1: draft }, beforeInit(w) { w.localStorage.setItem('jsgPersonalRouteResultV1', '{invalid'); } });
    t.after(() => ctx.dom.window.close());
    assert.equal(ctx.document.getElementById('routeForm').dataset.quizQuestion, 'workTarget');
    assert.deepEqual(JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteDraftV1')), draft);
    assert.equal(ctx.window.localStorage.getItem('jsgPersonalRouteResultV1'), '{invalid');
    const result = await fixture('ru', { url: 'https://guide.example/personal-route.html#result', storage: { jsgPersonalRouteResultV1: delayedTravelAnswers }, beforeInit(w) { w.localStorage.setItem('jsgPersonalRouteDraftV1', '{invalid'); } });
    t.after(() => result.dom.window.close());
    assert.equal(result.document.getElementById('routeResult').hidden, false);
    assert.deepEqual(JSON.parse(result.window.localStorage.getItem('jsgPersonalRouteResultV1')), delayedTravelAnswers);
    assert.equal(result.window.localStorage.getItem('jsgPersonalRouteDraftV1'), '{invalid');
});

test('language-school duration is explained and capped in every language while university durations remain available', async t => {
    for (const lang of ['ru','en','jp']) {
        const ctx = await fixture(lang); t.after(() => ctx.dom.window.close());
        await completeRoute(ctx, { studyTarget: 'language' });
        const { document: d, window: w } = ctx;
        const duration = d.getElementById('study-months');
        assert.deepEqual([...duration.options].filter(o=>!o.disabled).map(o=>Number(o.value)), [6,12,15,18,21,24]);
        assert.match(d.querySelector('[data-duration-description]').textContent, /24/);
        assert.equal(d.querySelector('[data-study-duration]').dataset.flowAt, '1');
        assert.equal(duration.getAttribute('aria-describedby'), 'study-duration-hint');
        assert.equal(duration.checkValidity(), true);
        assert.ok(d.querySelector('[data-study-duration] a').href.includes('nyuukokukanri07_00159'));
        assert.doesNotMatch(d.querySelector('.study-sources').textContent, /ISA|在籍期間：/);
        assert.doesNotMatch(d.querySelector('.study-plan > header h3').textContent, /обычно до|usually up to|通常最長/);
        assert.match(d.querySelector('[data-study-duration]').textContent, /留学|Student/);
        setValue(w, duration, '24');
        assert.equal(JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan.months, 24);
        assert.deepEqual(ctx.errors, []);
    }
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    await completeRoute(ctx, { studyTarget: 'university', japanese: 'n2', languagePath: 'skip' });
    const d = ctx.document;
    assert.ok([...d.getElementById('study-months').options].some(o=>o.value==='48'));
    assert.equal(d.querySelector('[data-duration-title]').hidden, true);
    assert.match(d.querySelector('[data-duration-description]').textContent, /только выбранный этап/);
});

test('restored overlong language stage requires explicit correction and cannot be saved as a valid budget', async t => {
    const saves = [];
    const answers = { goal:'study', age:'20-29', education:'bachelor', japanese:'n3', studyTarget:'language', languagePath:'school', city:'tokyo', companions:'solo', budget:1500000, targetDate:'2028-01', studyPlan:{ version:2, confirmed:true, school:'language-0', city:'Tokyo', months:48, start:'2028-01', housing:'dorm', tuition:1600000, rent:57000, living:64000, flight:100000, setup:200000, funds:1500000, reserve:15 } };
    const ctx = await fixture('ru', { url:'https://guide.example/personal-route.html#result', storage:{jsgPersonalRouteResultV1:answers}, account:{ready:Promise.resolve(true),saveItem:async item=>{saves.push(item);return true;},saveChecklistItems:async()=>true} });
    t.after(()=>ctx.dom.window.close());
    const {document:d,window:w}=ctx;
    const duration=d.getElementById('study-months');
    assert.equal(duration.value,'48');assert.equal(duration.checkValidity(),false);
    assert.equal(duration.selectedOptions[0].disabled,true);
    assert.equal(d.querySelector('.study-duration-error').hidden,false);
    assert.equal(d.getElementById('routeResult').dataset.flowStage,'1');
    assert.equal(w.JSGRoutePath.calendar(answers,answers.studyPlan),null);
    d.querySelector('[data-save-route]').click();await tick();assert.equal(saves.length,0);
    assert.match(d.querySelector('.route-save-status').textContent,/24 месяцев/);
    setValue(w,duration,'24');
    assert.equal(duration.checkValidity(),true);assert.equal(d.querySelector('.study-duration-error').hidden,true);
    assert.equal(JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan.months,24);
    assert.equal(JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan.tuition,null);
    d.querySelector('[data-flow-step="2"]').click();assert.equal(d.getElementById('routeResult').dataset.flowStage,'2');
    d.querySelector('[data-save-route]').click();await tick();assert.equal(saves.length,1);
    assert.equal(saves[0].metadata.answers.studyPlan.months,24);
    assert.deepEqual(ctx.errors,[]);
});

test('changing a university to a language school preserves but invalidates the old long duration', async t => {
    const ctx = await fixture(); t.after(()=>ctx.dom.window.close());
    await completeRoute(ctx, { japanese:'n2', studyTarget:'undecided' });
    const {document:d,window:w}=ctx, school=d.getElementById('study-school'), duration=d.getElementById('study-months');
    const university=[...school.options].find(option=>option.value.startsWith('university-'));
    const language=[...school.options].find(option=>option.value.startsWith('language-'));
    assert.ok(university);assert.ok(language);
    setValue(w,school,university.value);setValue(w,duration,'48');
    assert.equal(duration.checkValidity(),true);
    setValue(w,school,language.value);
    assert.equal(duration.value,'48');assert.equal(duration.checkValidity(),false);
    assert.equal([...duration.options].some(option=>!option.disabled && Number(option.value)>24),false);
    assert.equal(JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan.months,48);
    setValue(w,duration,'24');assert.equal(duration.checkValidity(),true);
    assert.deepEqual(ctx.errors,[]);
});

test('complete trip action opens its saved route, survives language changes and returns to save after edits', async t => {
    let release, saves = 0;
    const ctx = await fixture('ru', {account:{ready:Promise.resolve(true), saveItem:() => { saves++; return new Promise(resolve => { release = resolve; }); }, saveChecklistItems:async () => true}});
    t.after(() => ctx.dom.window.close());
    const {document:d, window:w} = ctx;
    await completeTripSummary(ctx);
    const primary = () => d.querySelector('[data-result-next]');
    primary().click(); await tick();
    assert.equal(primary().disabled, true);
    primary().click(); assert.equal(saves, 1);
    // Replace the DOM while the request is still in flight.
    w.appI18n.changeLanguage('en');
    assert.equal(primary().disabled, true);
    release(true); await tick();
    for (const lang of ['en', 'jp', 'ru']) {
        w.appI18n.changeLanguage(lang);
        assert.equal(primary().textContent, w.JSGRouteLanguages.resultCopy[lang].openAccount);
        assert.equal(primary().disabled, false);
        assert.equal(d.querySelector('[data-save-route]').disabled, true);
        const link = d.querySelector('.route-login-link');
        assert.equal(link.getAttribute('href'), 'account.html?route=travel#overview');
        let opened = false;
        link.addEventListener('click', event => { event.preventDefault(); opened = true; }, {once:true});
        primary().click();
        assert.equal(opened, true);
        assert.equal(saves, 1);
    }
    setValue(w, d.getElementById('journey-housing'), 'hostel');
    assert.equal(primary().textContent, w.JSGRouteLanguages.resultCopy.ru.save);
    assert.equal(d.querySelector('[data-save-route]').disabled, false);
    assert.equal(d.querySelector('.route-login-link').hidden, true);
    primary().click(); await tick(); release(false); await tick();
    assert.equal(primary().disabled, false);
    assert.equal(primary().textContent, w.JSGRouteLanguages.resultCopy.ru.save);
    primary().click(); await tick(); release(true); await tick();
    assert.equal(primary().textContent, w.JSGRouteLanguages.resultCopy.ru.openAccount);
    assert.equal(saves, 3);
    assert.deepEqual(ctx.errors, []);
});

test('a guest or partially failed trip save never claims the plan was saved to the account', async t => {
    for (const signedIn of [false, true]) {
        let saves = 0;
        const ctx = await fixture('en', {account:{ready:Promise.resolve(signedIn), saveItem:async () => { saves++; return true; }, saveChecklistItems:async () => false}});
        t.after(() => ctx.dom.window.close());
        await completeTripSummary(ctx);
        const d = ctx.document;
        d.querySelector('[data-result-next]').click(); await tick();
        assert.equal(d.querySelector('[data-result-next]').textContent, 'Save this plan');
        assert.equal(d.querySelector('[data-result-next]').disabled, false);
        assert.equal(d.querySelector('.route-login-link').hasAttribute('data-route-saved'), false);
        if (!signedIn) {
            assert.equal(d.querySelector('.route-login-link').getAttribute('href'), 'account.html?continue=route');
            assert.equal(d.querySelector('.route-login-link').hidden, false);
        }
        assert.equal(saves, Number(signedIn));
        assert.deepEqual(ctx.errors, []);
    }
});

test('trip network errors remain retryable when language changes during saving', async t => {
    let reject;
    const ctx = await fixture('ru', {account:{ready:Promise.resolve(true), saveItem:() => new Promise((_, fail) => { reject = fail; })}});
    t.after(() => ctx.dom.window.close());
    await completeTripSummary(ctx);
    const d = ctx.document;
    d.querySelector('[data-result-next]').click(); await tick();
    ctx.window.appI18n.changeLanguage('en');
    reject(new Error('offline')); await tick();
    assert.equal(d.querySelector('[data-result-next]').textContent, 'Save this plan');
    assert.equal(d.querySelector('[data-result-next]').disabled, false);
    assert.equal(d.querySelector('[data-save-route]').disabled, false);
    assert.match(d.querySelector('.route-save-status').textContent, /could not|failed|couldn.t|unable/i);
    assert.equal(d.querySelector('.route-login-link').hidden, true);
    assert.deepEqual(ctx.errors, []);
});

test('move choice explains study versus work in every language without changing its goal', async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    const hints = {ru:/между учёбой и работой/, en:/between study and work/, jp:/留学か就職か/};
    assert.match(html, /data-route-copy="goalMoveHint">Хочу жить в Японии, но пока выбираю между учёбой и работой</);
    for (const lang of ['ru','en','jp']) {
        ctx.window.appI18n.changeLanguage(lang);
        const choice = ctx.document.querySelector('[name=goal][value=move]').closest('label');
        assert.match(choice.querySelector('small').textContent, hints[lang]);
        choice.querySelector('input').click();
        assert.equal(ctx.document.querySelector('[name=goal]:checked').value, 'move');
    }
    assert.deepEqual(ctx.errors, []);
});

test('compact study result uses existing totals, keeps details closed and survives updates and language changes', async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    await completeRoute(ctx, { city: 'kyoto', targetDate: '' });
    const d = ctx.document, w = ctx.window;
    w.JSGRouteFlow.go(2);
    const brief = d.querySelector('#route-overview [data-result-summary]');
    assert.deepEqual([...brief.querySelectorAll('[data-result-block]')].map(el => el.dataset.resultBlock), ['path','cost','pending','next']);
    assert.deepEqual([...brief.querySelectorAll('dd > span')].map(el => el.textContent), [...d.querySelectorAll('.overview-money dd')].map(el => el.textContent));
    const detail = d.querySelector('#route-overview > .result-details');
    assert.equal(detail.open, false);
    detail.open = true;
    setValue(w, d.querySelector('#study-flight'), '234567');
    assert.equal(detail.open, true);
    assert.deepEqual([...brief.querySelectorAll('dd > span')].map(el => el.textContent), [...d.querySelectorAll('.overview-money dd')].map(el => el.textContent));
    const state = JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1'));
    for (const lang of ['en','jp','ru']) {
        w.appI18n.changeLanguage(lang);
        assert.equal(d.querySelectorAll('[data-result-summary]').length, 1);
        const current = d.querySelector('[data-result-summary]');
        assert.equal(current.querySelectorAll('[data-result-next]').length, 1);
        if (lang !== 'ru') assert.doesNotMatch(current.textContent, /[А-Яа-яЁё]/);
        assert.deepEqual(JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan, state.studyPlan);
    }
    assert.deepEqual(ctx.errors, []);
});

test('summary currency controls reuse the converter without letting legacy decorators change React nodes', async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    await completeRoute(ctx, { city: 'kyoto' });
    const d=ctx.document, w=ctx.window;
    w.JSGRouteFlow.go(2);
    w.fetch=async()=>({ok:false});
    const brief=d.querySelector('[data-result-summary]'), markup=brief.innerHTML;
    runInContext(await read('assets/js/visitor-tools.js'), ctx.dom.getInternalVMContext());
    await new Promise(resolve=>setTimeout(resolve,25));
    assert.equal(brief.innerHTML,markup);
    const open = () => {
        const button=brief.querySelector('.visitor-price');
        const values=w.JSGVisitorTools.parseYen(button.closest('dd').querySelector('span').textContent);
        button.click();
        assert.equal(d.getElementById('currencyConverter').open,true);
        assert.equal(Number(d.querySelector('#currencyConverter [name=yen]').value),values.at(-1));
        d.getElementById('currencyConverter').close();
        assert.equal(d.activeElement,button);
    };
    open(); setValue(w,d.getElementById('study-flight'),'245678');
    await new Promise(resolve=>setTimeout(resolve,25));
    open();
    assert.equal(brief.querySelectorAll('.visitor-price').length,brief.querySelectorAll('dd').length);
    assert.deepEqual(ctx.errors,[]);
});

test('compact travel and work results guide to real controls without saving or replacing the plan', async t => {
    const trip = await fixture(); t.after(() => trip.dom.window.close());
    await completeRoute(trip, { goal: 'travel', tripDays: null, city: 'any', companions: 'unknown', budget: null, targetDate: '' });
    const d = trip.document;
    d.querySelector('.trip-tabs button:nth-child(2)').click();
    const host = d.querySelector('[data-summary-root]');
    assert.equal(host.hidden, false);
    assert.equal(host.querySelectorAll('[data-result-block]').length, 4);
    assert.equal(d.querySelector('.trip-plan > .result-details').open, false);
    assert.equal(host.nextElementSibling.className, 'route-result-actions');
    host.querySelector('[data-result-next]').click();
    assert.equal(d.querySelector('.trip-plan').dataset.tripStep, '0');
    assert.equal(d.activeElement.id, 'journey-days');
    assert.equal(JSON.parse(trip.window.localStorage.getItem('jsgPersonalRouteResultV1')).tripPlan.days, null);
    const work = await fixture(); t.after(() => work.dom.window.close());
    await completeRoute(work, { goal: 'work', workTarget: 'company', japanese: 'n2', education: 'unknown', educationReview: true, experience: 'unknown' });
    const wd = work.document;
    wd.querySelector('.work-plan .trip-tabs button:nth-child(3)').click();
    const wb = wd.querySelector('[data-result-summary]');
    assert.equal(wb.closest('.work-plan-screen').hidden, false);
    assert.equal(wb.querySelectorAll('[data-result-block]').length, 4);
    assert.match(wb.querySelector('[data-result-block=cost]').textContent, /расчёт ещё неполный/);
    wb.querySelector('[data-result-next]').click();
    assert.equal(wd.querySelector('.work-plan').dataset.workStep, '0');
    assert.equal(wd.activeElement.closest('details').open, true);
    assert.deepEqual(trip.errors, []); assert.deepEqual(work.errors, []);
});

test('uncertain education stays a preliminary study choice, saves and restores without picking a college', async t => {
    for (const lang of ['ru', 'en', 'jp']) {
        const saved = [], taskSets = [];
        const ctx = await fixture(lang, { account: { ready: Promise.resolve(true), saveItem: async item => { saved.push(item); return true; }, saveChecklistItems: async items => { taskSets.push(items); return true; } } });
        t.after(() => ctx.dom.window.close());
        await completeRoute(ctx, { age: 'unknown', education: 'other', japanese: 'unknown', studyTeaching: 'any', english: 'unknown', companions: 'unknown', budget: null, targetDate: '' });
        const d = ctx.document;
        assert.ok(d.querySelector('[data-study-choice]'));
        assert.equal(d.querySelector('.study-plan'), null);
        assert.equal(d.querySelectorAll('[data-study-school]').length, 0);
        assert.doesNotMatch(d.getElementById('routeResult').textContent, /undefined|NaN/);
        d.querySelector('[data-save-route]').click(); await tick();
        assert.equal(saved[0].metadata.planKey, 'studyExplore'); assert.equal(taskSets[0].length, 3);
        assert.equal(saved[0].metadata.studyBudget, undefined);
        assert.equal(saved[0].metadata.answers.age, 'unknown'); assert.equal(saved[0].metadata.answers.education, 'other');
        const restored = await fixture(lang, { url: 'https://guide.example/personal-route.html?saved=study#result', account: { loadPersonalRoute: async () => saved[0].metadata.answers } });
        t.after(() => restored.dom.window.close());
        assert.ok(restored.document.querySelector('[data-study-choice]'));
        restored.document.querySelector('[data-study-choice] [data-study-target=university]').click();
        assert.ok(restored.document.querySelector('.study-plan'));
        assert.ok([...restored.document.getElementById('study-school').options].every(option => !option.value || option.value.startsWith('university-')));
        assert.equal(restored.document.getElementById('study-school').value, '');
        assert.deepEqual(ctx.errors, []); assert.deepEqual(restored.errors, []);
    }
});

test('unknown work qualifications and experience are not treated as no degree or a skilled route', async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    await completeRoute(ctx, { goal: 'work', japanese: 'unknown', education: 'unknown', experience: 'unknown', age: 'unknown', companions: 'unknown' });
    assert.equal(ctx.document.querySelectorAll('.work-route-options .work-note').length, 0);
    const a = JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteResultV1'));
    const assessment = ctx.window.JSGWorkReadiness.assess({ ...a, workTarget: 'company' }, 'ru');
    assert.match(assessment.items[0].body, /Уровень пока неизвестен/);
    assert.match(assessment.items[1].body, /не означает отсутствие диплома/);
    assert.match(assessment.items[1].body, /не значит, что опыта нет/);
    assert.equal(ctx.document.getElementById('routeForm').elements.experience.querySelector('[value=up2]').textContent, 'Меньше 3 лет');
    assert.deepEqual(ctx.errors, []);
});

test('undecided travel duration, interest and group save without dates, a selected itinerary or fabricated totals', async t => {
    for (const lang of ['ru', 'en', 'jp']) {
        const saved = [];
        const ctx = await fixture(lang, { account: { ready: Promise.resolve(true), saveItem: async item => { saved.push(item); return true; }, saveChecklistItems: async () => true } });
        t.after(() => ctx.dom.window.close());
        assert.equal(ctx.document.getElementById('routeForm').elements.tripDays.value, '');
        await completeRoute(ctx, { goal: 'travel', travelStyle: 'any', tripDays: null, city: 'any', companions: 'unknown', targetDate: '', budget: null });
        const d = ctx.document;
        assert.equal(d.getElementById('journey-days').value, '');
        assert.equal(d.getElementById('journey-travelers').value, '');
        assert.equal(d.getElementById('journey-routeId').value, 'custom');
        assert.equal(d.getElementById('journey-start').value, '');
        assert.ok(d.querySelector('[data-trip-refine=days]'));
        d.querySelector('.trip-form button[type=submit]').click();
        assert.equal(d.querySelector('.trip-plan').dataset.tripStep, '1');
        d.querySelector('[data-save-route]').click(); await tick();
        assert.equal(saved.length, 1);
        assert.equal(saved[0].metadata.tripBudget.total, null);
        assert.equal(saved[0].metadata.tripBudget.complete, false);
        assert.equal(saved[0].metadata.answers.tripDays, null); assert.equal(saved[0].metadata.answers.tripDaysUnknown, true);
        const restored = await fixture(lang, { url: 'https://guide.example/personal-route.html?saved=travel#result', account: { loadPersonalRoute: async () => saved[0].metadata.answers } });
        t.after(() => restored.dom.window.close());
        assert.equal(restored.document.getElementById('journey-days').value, '');
        assert.equal(restored.document.querySelector('.trip-error'), null);
        setValue(restored.window, restored.document.getElementById('journey-days'), '10');
        let state = JSON.parse(restored.window.localStorage.getItem('jsgPersonalRouteResultV1')).tripPlan;
        assert.equal(state.days, 10);
        setValue(restored.window, restored.document.getElementById('journey-days'), '');
        state = JSON.parse(restored.window.localStorage.getItem('jsgPersonalRouteResultV1')).tripPlan;
        assert.equal(state.days, null);
        assert.doesNotMatch(d.querySelector('.trip-plan').textContent, /undefined|NaN/);
        assert.deepEqual(ctx.errors, []); assert.deepEqual(restored.errors, []);
    }
});

test('skipped duration can be edited and invalid known values are still rejected', async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    const d = ctx.document, f = d.getElementById('routeForm');
    d.querySelector('[name=goal][value=travel]').click(); d.getElementById('routeNext').click();
    d.querySelector('[data-quiz-options=travelStyle] [data-quiz-value=any]').click(); d.getElementById('routeNext').click();
    assert.equal(f.dataset.quizQuestion, 'tripDays');
    d.querySelector('[data-quiz-unknown=tripDays]').click();
    assert.equal(f.elements.tripDaysUnknown.value, 'true');
    setValue(ctx.window, f.elements.tripDays, '0'); d.getElementById('routeNext').click();
    assert.equal(f.elements.tripDaysUnknown.value, 'false'); assert.equal(f.dataset.quizQuestion, 'tripDays');
    assert.equal(d.getElementById('routeFormError').hidden, false);
    setValue(ctx.window, f.elements.tripDays, '9'); d.getElementById('routeNext').click();
    assert.equal(f.dataset.quizQuestion, 'city');
    d.querySelector('[data-quiz-edit=tripDays]').click();
    assert.equal(f.elements.tripDays.value, '9');
    assert.deepEqual(ctx.errors, []);
});

test('English preference, both proficiencies and exact-city programmes save and restore in every language', async t => {
    for (const lang of ['ru', 'en', 'jp']) {
        const saved = [], tasks = [];
        const account = { ready: Promise.resolve(true), saveItem: async item => { saved.push(item); return true; }, saveChecklistItems: async items => { tasks.push(items); return true; } };
        const ctx = await fixture(lang, { account }); t.after(() => ctx.dom.window.close());
        await completeRoute(ctx, { studyTarget: 'university', japanese: 'none', english: 'advanced', studyTeaching: 'english', city: 'kyoto' });
        const d = ctx.document, result = d.getElementById('routeResult');
        assert.equal(result.querySelector('.study-plan'), null);
        assert.equal(result.querySelectorAll('[data-result-block]').length, 4);
        assert.match(result.querySelector('[data-result-block=cost]').textContent, /Не рассчитано|Not calculated|未計算/);
        result.querySelector('[data-result-next]').click();
        assert.ok(d.activeElement.closest('[data-language-programmes]'));
        assert.deepEqual([...result.querySelectorAll('[data-english-programme]')].map(node => node.dataset.englishProgramme), ['ritsu-gs', 'doshisha-ila', 'kuas-engineering']);
        assert.equal(result.querySelectorAll('[data-study-school]').length, 0);
        assert.ok(result.querySelector('[data-language-programmes] a[href="https://en.ritsumei.ac.jp/e-ug/apply/howto.html/"]'));
        for (const nextLang of ['en', 'jp', 'ru']) {
            ctx.window.appI18n.changeLanguage(nextLang);
            const answers = JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteResultV1'));
            assert.equal(answers.studyTeaching, 'english'); assert.equal(answers.japanese, 'none'); assert.equal(answers.english, 'advanced');
            if (nextLang !== 'ru') assert.doesNotMatch(result.querySelector('[data-language-programmes]').textContent, /[А-Яа-яЁё]/);
        }
        d.querySelector('[data-save-route]').click(); await tick();
        assert.equal(saved.length, 1); assert.equal(tasks[0].length, 3);
        assert.equal(saved[0].metadata.studyBudget, undefined);
        assert.equal(saved[0].metadata.studyFees, undefined);
        assert.equal(saved[0].metadata.answers.studyPlan, undefined);
        assert.equal(saved[0].metadata.planKey, 'studyEnglish');
        const restored = await fixture(lang, { url: 'https://guide.example/personal-route.html#result', storage: { jsgPersonalRouteResultV1: saved[0].metadata.answers } });
        t.after(() => restored.dom.window.close());
        assert.ok(restored.document.querySelector('[data-english-programme="ritsu-gs"]'));
        assert.equal(restored.document.querySelector('.study-plan'), null);
        assert.deepEqual(ctx.errors, []); assert.deepEqual(restored.errors, []);
        const accountRestore = await fixture(lang, { url: 'https://guide.example/personal-route.html?saved=study#result', account: { ready: Promise.resolve(true), loadPersonalRoute: async () => saved[0].metadata.answers } });
        t.after(() => accountRestore.dom.window.close());
        assert.equal(accountRestore.document.getElementById('routeForm').elements.studyTeaching.value, 'english');
        assert.equal(accountRestore.document.getElementById('routeForm').elements.english.value, 'advanced');
        assert.ok(accountRestore.document.querySelector('[data-english-programme="ritsu-gs"]'));
        assert.equal(accountRestore.document.querySelector('.study-plan'), null);
        assert.deepEqual(accountRestore.errors, []);
    }
});

test('English is not inferred from proficiency; unknown levels work and language-school preparation remains opt-in', async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    await completeRoute(ctx, { studyTarget: 'university', japanese: 'unknown', english: 'beginner', studyTeaching: 'both', city: 'kyoto' });
    const d = ctx.document;
    assert.ok(d.querySelector('[data-english-programme="ritsu-gs"]'));
    d.querySelector('#routeResult [data-language-path=school]').click();
    assert.ok(d.querySelector('.study-plan'));
    assert.equal(d.querySelector('.study-continuation'), null);
    assert.equal(d.querySelector('[data-language-programmes]'), null);
    assert.ok([...d.getElementById('study-school').options].every(option => !option.value || option.value.startsWith('language-')));
    const choice = d.getElementById('study-school').options[1].value;
    setValue(ctx.window, d.getElementById('study-school'), choice);
    assert.equal(JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan.continuation.enabled, false);
    d.querySelector('#routeResult [data-language-path=skip]').click();
    assert.ok(d.querySelector('[data-english-programme="ritsu-gs"]'));
    const switchButton = [...d.querySelectorAll('[data-language-programmes] button')].find(button => button.textContent.includes('на японском'));
    switchButton.click();
    assert.equal(JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteResultV1')).studyTeaching, 'japanese');
    assert.equal(d.querySelector('[data-language-programmes]'), null);
    assert.ok(d.querySelector('.study-plan'));
    assert.deepEqual(ctx.errors, []);
    const japanese = await fixture(); t.after(() => japanese.dom.window.close());
    await completeRoute(japanese, { studyTarget: 'university', japanese: 'n5', english: 'advanced', studyTeaching: 'japanese', city: 'kyoto' });
    assert.equal(japanese.document.querySelector('[data-language-programmes]'), null);
    assert.ok(japanese.window.JSGRouteMatcher.languagePath(JSON.parse(japanese.window.localStorage.getItem('jsgPersonalRouteResultV1'))));
});

test('English empty states do not substitute a city or university for a vocational college', async t => {
    for (const answers of [{ studyTarget: 'college', city: 'kyoto' }, { studyTarget: 'university', city: 'nagano' }]) {
        const ctx = await fixture(); t.after(() => ctx.dom.window.close());
        await completeRoute(ctx, { ...answers, studyTeaching: 'english', japanese: 'n2', english: 'unknown' });
        assert.equal(ctx.document.querySelectorAll('[data-english-programme]').length, 0);
        assert.equal(ctx.document.querySelector('.study-plan'), null);
        assert.match(ctx.document.querySelector('[data-language-programmes] [role=status]').textContent, /нет подтверждённого совпадения/);
        assert.deepEqual(ctx.errors, []);
    }
});

test('map teaching preference is validated and consumed after route completion', async t => {
    const ctx = await fixture('ru', { url: 'https://guide.example/personal-route.html?mapCity=kyoto&mapPath=university&mapTeaching=english' });
    t.after(() => ctx.dom.window.close());
    assert.equal(ctx.document.getElementById('routeForm').elements.studyTeaching.value, 'english');
    await completeRoute(ctx, { city: 'kyoto', studyTarget: 'university', studyTeaching: 'english', english: 'unknown', japanese: 'none' });
    assert.equal(new URL(ctx.window.location.href).searchParams.has('mapTeaching'), false);
    assert.equal(new URL(ctx.window.location.href).searchParams.has('mapCity'), false);
});

test("English route opens the map with current preferences, including both languages and no chosen city", async t => {
    for (const teaching of ["english","both"]) for (const city of ["kyoto","any"]) {
        const ctx=await fixture(); t.after(()=>ctx.dom.window.close());
        await completeRoute(ctx,{studyTarget:"university",studyTeaching:teaching,japanese:"none",city,chooseSchool:false});
        const links=[...ctx.document.querySelectorAll('#routeResult a[href]')].filter(link=>new URL(link.href).pathname==="/map.html");
        assert.ok(links.length>0);
        for (const link of links) {
            const q=new URL(link.href).searchParams;
            assert.equal(q.get("teaching"),teaching); assert.equal(q.get("path"),"university"); assert.equal(q.get("city"),city==="any"?null:city);
            assert.equal(q.has("budget"),false);
        }
        assert.deepEqual(ctx.errors,[]);
    }
});

test("handoff with undecided city clears stale draft city but never writes saved results or accounts", async t => {
    let writes=0;
    const ctx=await fixture("ru",{url:"https://guide.example/personal-route.html?path=university&teaching=both", storage:{jsgPersonalRouteDraftV1:{city:"tokyo",studyTeaching:"japanese"}}, account:{ready:Promise.resolve(true), saveItem:()=>{writes++;}}});
    t.after(()=>ctx.dom.window.close());
    const form=ctx.document.getElementById("routeForm");
    assert.equal(form.elements.city.value,"any"); assert.equal(form.elements.studyTeaching.value,"both");
    assert.equal(form.elements.studyTarget.value,"university"); assert.equal(form.elements.languagePath.value,"skip");
    setValue(ctx.window,form.elements.japanese,"n5");
    assert.equal(form.elements.languagePath.value,"skip", "proficiency answer must not replace direct entry with preparation");
    const mapLink=[...ctx.document.querySelectorAll('#siteNavigation a')].find(link=>new URL(link.href).pathname==='/map.html');
    assert.equal(new URL(mapLink.href).searchParams.get('teaching'),'both');
    assert.equal(ctx.document.getElementById("routeResult").hidden,true);
    assert.equal(ctx.window.localStorage.getItem("jsgPersonalRouteResultV1"),null); assert.equal(writes,0);
});

test("updated calculator city is used in catalogue links and explicit work entry takes precedence", async t => {
    const ctx=await fixture(); t.after(()=>ctx.dom.window.close());
    await completeRoute(ctx,{studyTarget:"language",city:"tokyo",chooseSchool:false});
    setValue(ctx.window,ctx.document.getElementById("study-city"),"Kyoto"); await tick();
    for (const link of ctx.document.querySelectorAll('.route-catalog a[href*="move.html"]')) assert.equal(new URL(link.href).searchParams.get("city"),"kyoto");
    const work=await fixture("ru",{url:"https://guide.example/personal-route.html?path=university&teaching=english&city=kyoto&work=company"});
    t.after(()=>work.dom.window.close());
    assert.equal(work.document.getElementById("routeForm").elements.goal.value,"work");
});

test("map handoff prefills a validated city and study goal without saving a result or changing account data", async t => {
    for (const [city,path,target] of [["kyoto","language-university","university"],["yokohama","language-college","college"],["beppu","university","university"]]) {
        const context = await fixture("ru",{url:`https://guide.example/personal-route.html?mapCity=${city}&mapPath=${path}`});
        t.after(()=>context.dom.window.close());
        const form = context.document.getElementById("routeForm");
        assert.equal(form.elements.goal.value,"study"); assert.equal(form.elements.city.value,city);
        assert.equal(form.elements.studyTarget.value,target);
        assert.equal(form.dataset.quizQuestion,"japanese");
        assert.equal(context.document.getElementById("routeResult").hidden,true);
        assert.equal(context.window.localStorage.getItem("jsgPersonalRouteResultV1"),null);
    }
    const invalid = await fixture("ru",{url:"https://guide.example/personal-route.html?mapCity=not-a-city&mapPath=language-university"});
    t.after(()=>invalid.dom.window.close());
    assert.equal(invalid.document.getElementById("routeForm").dataset.quizQuestion,"goal");
});

test("new catalogue destinations and schools can be selected and restored in the personal route", async () => {
    for (const [city,type,id] of [
        ["sapporo","language","language-17"],["nagoya","college","college-17"],["higashihiroshima","university","university-17"],
        ["sendai","language","language-21"],["hiroshima","language","language-22"],["sapporo","language","language-23"],
        ["kyoto","university","university-19"],["kyoto","university","university-20"],["tokyo","university","university-21"],
        ["sendai","college","college-19"],["fukuoka","college","college-20"],["sapporo","college","college-21"]
    ]) {
        const ctx = await fixture();
        try {
            await completeRoute(ctx,{city,studyTarget:type,japanese:"n2",chooseSchool:false});
            const {window:w,document:d}=ctx;
            const school = d.getElementById("study-school");
            assert.ok([...school.options].some(option=>option.value===id));
            setValue(w,school,id);
            assert.equal(d.getElementById("study-city").value.toLowerCase(),city);
            const saved=JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
            assert.equal(saved.studyPlan.school,id);
            const restored=await fixture("ru",{url:"https://guide.example/personal-route.html#result",storage:{jsgPersonalRouteResultV1:saved}});
            try { assert.equal(restored.document.getElementById("study-school").value,id); } finally { restored.window.close(); }
        } finally { ctx.window.close(); }
    }
});

test("affordable route is opt-in, applies only to the draft, persists and translates", async () => {
    let writes = 0;
    const ctx = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem() { writes++; return true; } } });
    const { window:w, document:d } = ctx;
    try {
        await completeRoute(ctx, { city:"tokyo", targetDate:"2028-04", studyTarget:"language" });
        for (const [key,value] of Object.entries({ tuition:2000000, rent:100000, flight:100000, setup:200000, funds:1000000 })) setValue(w,d.querySelector(`#study-${key}`),String(value));
        const before = w.localStorage.getItem("jsgPersonalRouteResultV1");
        d.querySelector('[data-flow-step="2"]').click();
        assert.equal(d.querySelector('.afford-panel').hidden,true);
        d.querySelector('.afford-toggle').click();
        assert.equal(w.localStorage.getItem("jsgPersonalRouteResultV1"),before);
        for(const language of ['en','jp','ru']) {
            w.appI18n.changeLanguage(language);
            d.querySelector('.afford-toggle').click();
            assert.equal(d.querySelectorAll('.afford-card').length,3);
            if(language!=='ru')assert.doesNotMatch(d.querySelector('.route-affordability').textContent,/[А-Яа-яЁё]/);
        }
        d.querySelector('[data-afford-kind="city"] .afford-review').click();
        assert.equal(writes,0); assert.equal(w.localStorage.getItem("jsgPersonalRouteResultV1"),before);
        d.querySelector('.afford-confirm .btn-secondary').click();
        assert.equal(w.localStorage.getItem("jsgPersonalRouteResultV1"),before);
        d.querySelector('[data-afford-kind="city"] .afford-review').click();
        d.querySelector('.afford-confirm .btn-primary').click();
        const saved = JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
        assert.notEqual(saved.studyPlan.city,'Tokyo'); assert.equal(writes,0);
        assert.equal(saved.studyPlan.flight,null); assert.equal(saved.studyPlan.setup,null);
        assert.equal(saved.studyPlan.funds,1000000); assert.equal(saved.studyPlan.months,12);
        assert.equal(d.querySelector('#routeResult').dataset.flowStage,'2');
        assert.equal(d.activeElement.id,'route-overview-heading');
        assert.equal(d.querySelector('.afford-panel').hidden,true);
        assert.equal(saved.city,'tokyo'); // Preserve quiz answers; the chosen campus drives recommendations.
        const catalogue = [...d.querySelectorAll('.route-catalog-meta')];
        assert.ok(catalogue.length > 0);
        assert.ok(catalogue.every(item => item.textContent.includes(saved.studyPlan.city)));
        const restored=await fixture('ru',{url:'https://guide.example/personal-route.html#result',storage:{jsgPersonalRouteResultV1:saved}});
        assert.equal(restored.document.querySelector('#study-city').value,saved.studyPlan.city);
        assert.equal(restored.document.querySelector('#study-school').value,saved.studyPlan.school);
        const restoredCatalogue = [...restored.document.querySelectorAll('.route-catalog-meta')];
        assert.ok(restoredCatalogue.length > 0);
        assert.ok(restoredCatalogue.every(item => item.textContent.includes(saved.studyPlan.city)));
        restored.dom.window.close(); assert.deepEqual(ctx.errors,[]);
    } finally { ctx.dom.window.close(); }
});

test("work quiz branches into route and SSW field without leaking into travel", async () => {
    const ctx = await fixture(), {document:d,window:w}=ctx;
    try {
        const form=d.getElementById("routeForm"), next=d.getElementById("routeNext");
        d.querySelector('[name=goal][value=work]').click(); next.click();
        assert.equal(form.dataset.quizQuestion,"workTarget");
        assert.equal(d.getElementById("routeProgressBar").dataset.quizTotal,"10");
        d.querySelector('[data-quiz-options=workTarget] [data-quiz-value=ssw]').click(); next.click();
        assert.equal(form.dataset.quizQuestion,"workSector");
        assert.equal(d.getElementById("routeProgressBar").dataset.quizTotal,"11");
        d.querySelector('[data-quiz-options=workSector] [data-quiz-value=care]').click();
        for(const lang of ["en","jp","ru"]) {
            w.appI18n.changeLanguage(lang);
            assert.equal(form.elements.workSector.value,"care");
            assert.equal(d.querySelectorAll('[data-quiz-options]:not([hidden])').length,1);
            if(lang!=="ru")assert.doesNotMatch(d.querySelector('[data-quiz-options=workSector]').textContent,/[А-Яа-яЁё]/);
        }
        d.getElementById("routeBack").click();
        d.querySelector('[data-quiz-options=workTarget] [data-quiz-value=transfer]').click(); next.click();
        assert.equal(form.dataset.quizQuestion,"japanese");
        assert.equal(form.elements.workSector.value,"undecided");
        assert.equal(form.elements.workSector.disabled,true);
        await completeRoute(ctx,{goal:"travel"});
        const answers=JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
        assert.equal(answers.workTarget,"undecided"); assert.equal(answers.workSector,"undecided");
        assert.equal(d.querySelector(".work-guide"),null);
        assert.deepEqual(ctx.errors,[]);
    } finally {ctx.dom.window.close();}
});

test("beginners can read each work route before choosing without changing their plan", async () => {
    const ctx=await fixture(), {document:d,window:w}=ctx;
    try {
        d.querySelector('[name=goal][value=work]').click();d.getElementById("routeNext").click();
        const group=()=>d.querySelector('[data-quiz-options=workTarget]');
        assert.equal(group().querySelectorAll('.work-explorer-paths > details').length,5);
        assert.equal(group().querySelectorAll('details[open]').length,0);
        for(const id of ["company","ssw","transfer","hsp","baito"]) {
            const card=group().querySelector(`[data-work-option=${id}]`);
            assert.ok(card.querySelector('summary span').textContent.length>15);
            assert.equal(card.querySelectorAll('.work-explanation').length,4);
            card.open=true;card.dispatchEvent(new w.Event("toggle"));
            assert.equal(group().querySelectorAll('.work-explorer-paths > details[open]').length,1);
            assert.equal(d.querySelector('[name=workTarget]').value,"undecided");
        }
        const baito=group().querySelector('[data-work-option=baito]');
        baito.querySelector('[data-quiz-value=baito]').click();
        assert.equal(d.getElementById("routeForm").dataset.quizQuestion,"workTarget");
        assert.match(group().querySelector('[data-work-selection]').textContent,/Учёба с подработкой/);
        group().querySelector('[data-work-option=company]').open=true;
        group().querySelector('[data-work-option=company]').dispatchEvent(new w.Event("toggle"));
        for(const lang of ["en","jp","ru"]) {
            w.appI18n.changeLanguage(lang);await tick();
            assert.equal(d.querySelector('[name=workTarget]').value,"baito");
            assert.equal(group().querySelector('[data-work-option=company]').open,true);
            assert.equal(group().querySelectorAll('.work-explorer-paths > details[open]').length,1);
            assert.match(group().querySelector('.work-glossary').textContent,/COE/);
            if(lang!=="ru")assert.doesNotMatch(group().textContent,/[А-Яа-яЁё]/);
        }
        const style=d.createElement("style");style.textContent=await read("assets/css/work-guide.css");d.head.append(style);
        assert.ok(style.sheet.cssRules.length>30);
        assert.equal(w.getComputedStyle(group().querySelector('.work-explorer-card > summary')).overflowWrap,"anywhere");
        assert.deepEqual(ctx.errors,[]);
    } finally {ctx.dom.window.close();}
});

test("all 19 SSW fields are grouped, explained, selectable, translated and persist without invented availability", async () => {
    const saved=[],ctx=await fixture("ru",{account:{ready:Promise.resolve(true),saveItem:async item=>{saved.push(item);return true;},saveChecklistItems:async()=>true}});
    const {document:d,window:w}=ctx;
    try {
        d.querySelector('[name=goal][value=work]').click();d.getElementById("routeNext").click();
        d.querySelector('[data-quiz-options=workTarget] [data-quiz-value=ssw]').click();d.getElementById("routeNext").click();
        const group=()=>d.querySelector('[data-quiz-options=workSector]');
        assert.equal(w.JSGWorkExplorer.sectors.length,19);
        assert.equal(new Set(w.JSGWorkExplorer.sectors.map(f=>f.id)).size,19);
        assert.equal(group().querySelectorAll('.work-field-group').length,4);
        assert.equal(group().querySelectorAll('.work-field-group[open]').length,0);
        assert.equal(group().querySelectorAll('.work-field-list [data-quiz-value]').length,19);
        for(const field of w.JSGWorkExplorer.sectors) {
            const card=group().querySelector(`[data-work-option=${field.id}]`);
            assert.ok(card.querySelector('summary span').textContent);
            assert.equal(new URL(card.querySelector('a').href).hostname,"www.ssw.go.jp");
            if(field.pending) {
                assert.match(card.textContent,/ещё готовится/);
                assert.doesNotMatch(card.textContent,/N4\+/);
            }
            card.closest('.work-field-group').open=true;card.open=true;
            card.querySelector('[data-quiz-value]').click();
            assert.equal(d.querySelector('[name=workSector]').value,field.id);
            assert.equal(card.querySelector('button').getAttribute('aria-pressed'),"true");
        }
        assert.match(group().querySelector('[data-work-option=driving]').textContent,/Грузовики:.*N4\+.*Такси и автобусы:.*N3\+/s);
        assert.match(group().querySelector('[data-work-option=rail]').textContent,/N3\+.*остальных.*N4\+/s);
        assert.match(group().querySelector('[data-work-option=food]').textContent,/13 апреля 2026/);
        assert.doesNotMatch(group().querySelector('[data-work-option=foodproduction]').textContent,/приостановк/);
        for(const lang of ["en","jp","ru"]) {
            w.appI18n.changeLanguage(lang);
            assert.equal(group().querySelectorAll('.work-field-list [data-quiz-value]').length,19);
            if(lang!=="ru")assert.doesNotMatch(group().textContent,/[А-Яа-яЁё]/);
        }
        await completeRoute(ctx,{goal:"work",workTarget:"ssw",workSector:"warehouse",japanese:"n3"});
        assert.match(d.querySelector('.work-selected-field').textContent,/ещё готовится/);
        d.querySelector('[data-save-route]').click();await tick();
        assert.equal(saved[0].metadata.answers.workSector,"warehouse");
        const fresh=await fixture("jp",{url:"https://guide.example/personal-route.html?saved=work#result",account:{loadPersonalRoute:async()=>saved[0].metadata.answers}});
        try {
            assert.equal(fresh.document.querySelector('[data-work-sector]').value,"warehouse");
            assert.match(fresh.document.querySelector('.work-selected-field').textContent,/準備中/);
            assert.deepEqual(fresh.errors,[]);
        } finally {fresh.dom.window.close();}
        assert.deepEqual(ctx.errors,[]);
    } finally {ctx.dom.window.close();}
});

test("SSW gives field-specific requirements, sources, family warning and usable action links", async () => {
    const ctx=await fixture(), {document:d,window:w}=ctx;
    try {
        await completeRoute(ctx,{goal:"work",workTarget:"ssw",workSector:"care",japanese:"n3",city:"kyoto",companions:"family"});
        assert.match(d.querySelector('.route-result-head h2').textContent,/特定技能/);
        assert.equal(d.querySelector(".study-plan"),null);
        assert.equal(d.querySelector(".route-catalog"),null);
        assert.equal(w.JSGRouteMatcher.needsLanguage({goal:"work",workTarget:"ssw",japanese:"n3"}),false);
        let requirements=d.getElementById("work-requirements");
        assert.match(requirements.textContent,/N4\+/); assert.match(requirements.textContent,/N3\+/);
        assert.ok(requirements.querySelector('a[href*="nursing_care_1"]'));
        assert.match(requirements.textContent,/супруга или детей/);
        d.querySelectorAll('.work-plan .trip-tabs button')[2].click();
        d.getElementById("work-search").querySelector("summary").click();
        assert.equal(d.getElementById("work-search").open,true);
        assert.equal(d.getElementById("work-search").closest(".work-plan-screen").hidden,false);
        assert.match(d.getElementById("work-search").textContent,/Киото/);
        setValue(w,d.querySelector('[data-work-sector]'),"food");
        assert.match(d.getElementById("work-requirements").textContent,/COE.*13 апреля 2026/);
        setValue(w,d.querySelector('[data-work-sector]'),"driving");
        assert.ok(d.querySelector('a[href*="automobile_transportation_business_1"]'));
        assert.doesNotMatch(d.getElementById("work-requirements").textContent,/13 апреля 2026/);
        for(const a of d.querySelectorAll('.work-guide a')) {
            assert.equal(new URL(a.href).protocol,"https:"); assert.match(a.rel,/noopener/);
        }
        for(const lang of ["en","jp"]) {
            w.appI18n.changeLanguage(lang);
            assert.doesNotMatch(d.querySelector('.work-guide').textContent,/[А-Яа-яЁё]/);
            assert.equal(d.querySelector('[data-work-sector]').value,"driving");
        }
        assert.deepEqual(ctx.errors,[]);
    } finally {ctx.dom.window.close();}
});

test("work comparison is explicit, saves its path once requested, and restores from account", async () => {
    const saved=[],tasks=[],ctx=await fixture("ru",{account:{ready:Promise.resolve(true),saveItem:async item=>{saved.push(item);return true;},saveChecklistItems:async items=>{tasks.push(items);return true;}}});
    const {document:d,window:w}=ctx;
    try {
        await completeRoute(ctx,{goal:"work",japanese:"n5",education:"school",budget:null,targetDate:""});
        assert.equal(d.querySelectorAll('[data-work-choose]').length,5);
        d.querySelector('[data-work-choose=company]').click();
        assert.match(d.getElementById("work-requirements").textContent,/3\+ года/);
        d.querySelector('[data-work-choose=ssw]').click();
        setValue(w,d.querySelector('[data-work-sector]'),"care");
        d.querySelector('[data-work-choose=ssw]').click();
        assert.equal(d.querySelector('[data-work-sector]').value,"care");
        assert.equal(saved.length,0);
        d.querySelector('[data-save-route]').click(); await tick();
        assert.equal(saved.length,1); assert.equal(tasks[0].length,6);
        assert.ok(tasks[0].every(t=>t.itemKey.includes(":ssw:")));
        const answers=saved[0].metadata.answers;
        assert.equal(answers.workTarget,"ssw");assert.equal(answers.workSector,"care");
        assert.equal(answers.budget,null);assert.equal(answers.targetDate,"");
        assert.equal(saved[0].metadata.recommendations.length,0);
        for(const [target,pattern] of [["transfer",/HR/],["hsp",/70/],["baito",/28/]]) {
            d.querySelector(`[data-work-choose=${target}]`).click();
            assert.match(d.getElementById("work-requirements").textContent,pattern);
            assert.equal(d.querySelector(".study-plan"),null);
        }
        for(const lang of ["ru","en","jp"]) {
            const fresh=await fixture(lang,{url:"https://guide.example/personal-route.html?saved=work#result",account:{loadPersonalRoute:async()=>answers}});
            try {
                assert.equal(fresh.document.querySelector('[data-work-sector]').value,"care");
                assert.equal(fresh.document.querySelector(".study-plan"),null);
                assert.deepEqual(fresh.errors,[]);
            } finally {fresh.dom.window.close();}
        }
        assert.deepEqual(ctx.errors,[]);
    } finally {ctx.dom.window.close();}
});

test("changing the work destination preserves an explicitly chosen language preparation budget", async () => {
    const ctx=await fixture(),{document:d,window:w}=ctx;
    try {
        await completeRoute(ctx,{goal:"work",workTarget:"company",japanese:"n5",languagePath:"school",languageSchool:"language-10:Kyoto",city:"kyoto",targetDate:"2027-10"});
        setValue(w,d.getElementById("study-school"),"language-10");
        setValue(w,d.getElementById("study-rent"),"73000");
        assert.ok(d.querySelector('.work-guide').classList.contains("flow-off"));
        w.JSGRouteFlow.go(2);
        assert.equal(d.querySelector('.work-guide').classList.contains("flow-off"),false);
        d.querySelector('[data-work-choose=ssw]').click();
        assert.equal(d.getElementById("study-school").value,"language-10");
        assert.equal(d.getElementById("study-rent").value,"73000");
        assert.equal(d.querySelector('.work-guide').classList.contains("flow-off"),false);
        const answers=JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
        assert.equal(answers.languagePath,"school");assert.equal(answers.workTarget,"ssw");
        assert.equal(d.querySelector('.route-academic-calendar').hidden,true);
        assert.deepEqual(ctx.errors,[]);
    } finally {ctx.dom.window.close();}
});

test("work entry links start inside the quiz and unrecognized values cannot become a work option", async () => {
    for(const target of ["ssw","company","transfer","hsp","baito"]) {
        const ctx=await fixture("en",{url:`https://guide.example/personal-route.html?work=${target}`});
        try {
            const form=ctx.document.getElementById("routeForm");
            assert.equal(form.elements.goal.value,"work");assert.equal(form.elements.workTarget.value,target);
            assert.equal(form.dataset.quizQuestion,target==="ssw"?"workSector":"workTarget");
            assert.equal(ctx.document.getElementById("routeResult").hidden,true);
            assert.equal(ctx.window.JSGWorkGuide.normalize({workTarget:"<img>",workSector:"care"}).workTarget,"undecided");
            const card=ctx.document.createElement("div");ctx.window.JSGWorkGuide.entry(card,target,"en");
            assert.equal(new URL(card.querySelector("a").href).searchParams.get("work"),target);
            if(target==="ssw")assert.match(card.textContent,/COE/);
            assert.deepEqual(ctx.errors,[]);
        } finally {ctx.dom.window.close();}
    }
});

test("housing rent is explicit, survives route normalization, and leaves tuition and living budgets unchanged", async () => {
    const context = await fixture("ru"), {window:w,document:d,dom}=context;
    w.Date.now = () => Date.parse("2026-09-13T12:00:00Z");
    try {
        await completeRoute(context,{city:"kyoto"});
        w.JSGRouteFlow.go(2);
        const school = d.getElementById("study-school").value;
        const living = d.getElementById("study-living").value, setup = d.getElementById("study-setup").value;
        const host = d.querySelector(".housing-guide");
        assert.ok(host.closest("[data-flow-housing]"));
        assert.equal(host.closest("[data-flow-expenses]"),null);
        host.querySelector('[data-housing-type="apartment"]').click();
        assert.equal(d.getElementById("study-rent").value,"41000");
        host.querySelector("[data-housing-apply]").click();
        assert.equal(d.getElementById("study-rent").value,"41000");
        host.querySelector(".housing-confirm button").click();
        assert.equal(d.getElementById("study-rent").value,"68800");
        assert.equal(d.getElementById("study-housing").value,"apartment");
        assert.equal(d.getElementById("study-school").value,school);
        assert.equal(d.getElementById("study-living").value,living);
        assert.equal(d.getElementById("study-setup").value,setup);
        const normalized=w.JSGStudyPlan.normalize({school,city:"Kyoto",rent:68800,housing:"apartment",housingReference:{id:"kyoto-apartment",rent:68800}}, {city:"kyoto",targetDate:"2028-01"},w.JSGGuideCatalog);
        assert.equal(normalized.housingReference.id,"kyoto-apartment");
        w.appI18n.changeLanguage("jp");
        assert.equal(d.getElementById("study-rent").value,"68800");
        assert.doesNotMatch(d.querySelector(".housing-guide").textContent,/[А-Яа-яЁё]/);
        assert.deepEqual(context.errors,[]);
    } finally { dom.window.close(); }
});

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

test("legacy saved work guidance opens relevant hidden content and missing costs without changing answers",async()=>{
    const legacy={goal:"work",workTarget:"company",japanese:"n5",education:"school",experience:"3plus",city:"kyoto",age:"20-29",companions:"solo",budget:1500000,targetDate:"2027-12",languagePath:"skip"};
    const ctx=await fixture("ru",{url:"https://guide.example/personal-route.html?saved=work#result",account:{loadPersonalRoute:async()=>legacy}});const {window:w,document:d}=ctx;
    try{
        const tab=i=>d.querySelectorAll(".work-plan .trip-tabs button")[i].click();
        const before=JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));
        assert.equal(d.querySelectorAll("[data-work-check]").length,3);
        assert.equal(d.querySelector(".work-guide").parentElement.open,false);
        d.querySelector('[data-work-open="language"]').click();assert.equal(d.querySelector(".work-plan .route-path-advice").parentElement.open,true);
        d.querySelector('[data-work-open="requirements"]').click();assert.equal(d.querySelector(".work-guide").parentElement.open,true);assert.equal(d.activeElement.id,"work-requirements");
        d.querySelector('[data-work-open="search"]').click();assert.equal(d.querySelector(".work-plan").dataset.workStep,"2");assert.equal(d.getElementById("work-search").open,true);
        d.querySelector('.work-plan-screen:not([hidden]) [data-work-refine="flight"]').click();assert.equal(d.querySelector(".work-plan").dataset.workStep,"1");assert.equal(d.activeElement.id,"work-plan-flight");
        setValue(w,d.getElementById("work-plan-flight"),"-1");tab(2);assert.equal(d.querySelector(".work-plan > [role=alert]").hidden,false);assert.equal(d.querySelector(".work-plan").dataset.workStep,"1");setValue(w,d.getElementById("work-plan-flight"),"100000");
        tab(2);assert.equal(d.querySelector("[data-work-first]").dataset.workFirst,"language");d.querySelector("[data-work-first]").click();assert.equal(d.querySelector(".work-plan").dataset.workStep,"0");
        for(const lang of ["en","jp","ru"]){w.appI18n.changeLanguage(lang);if(lang!=="ru")assert.doesNotMatch(d.querySelector(".work-readiness").textContent,/[А-Яа-яЁё]/);assert.equal(d.getElementById("work-plan-flight").value,"100000");}
        const after=JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1"));assert.equal(after.workTarget,before.workTarget);assert.equal(after.japanese,before.japanese);assert.equal(after.education,before.education);assert.deepEqual(ctx.errors,[]);
    }finally{ctx.dom.window.close();}
});

test("integrated work plan uses three screens, preserves quotes, guards invalid costs and round-trips all languages",async()=>{
    const saved=[],taskSets=[],ctx=await fixture("ru",{account:{ready:Promise.resolve(true),saveItem:async item=>{saved.push(item);return true;},saveChecklistItems:async items=>{taskSets.push(items);return true;}}});
    const {document:d,window:w}=ctx;
    try{
        await completeRoute(ctx,{goal:"work",workTarget:"company",city:"kyoto",targetDate:"2027-04",japanese:"n2",education:"bachelor",experience:"3plus",budget:1000000});
        const set=(key,value)=>setValue(w,d.getElementById(`work-plan-${key}`),String(value));
        const stage=i=>d.querySelectorAll(".work-plan .trip-tabs button")[i].click();
        assert.equal(d.querySelector(".work-plan").dataset.workStep,"0");assert.equal(d.getElementById("work-plan-city").value,"Kyoto");
        assert.equal(d.querySelectorAll(".work-plan-screen:not([hidden])").length,1);
        assert.match(d.querySelector(".work-plan-profile").textContent,/N2|N1/);stage(1);
        set("flight",120000);set("documents",50000);set("insurance",20000);set("months",4);
        set("housingMode","manual");for(const [key,value]of Object.entries({rent:70000,utilities:15000,management:5000,fees:180000,deposit:70000}))set(key,value);
        stage(0);d.querySelector('[data-work-choose=ssw]').click();assert.equal(d.getElementById("work-plan-rent").value,"70000");
        setValue(w,d.querySelector('[data-work-sector]'),"hotel");stage(1);
        w.appI18n.changeLanguage("en");assert.equal(d.querySelector(".work-plan").dataset.workStep,"1");assert.equal(d.getElementById("work-plan-flight").value,"120000");w.appI18n.changeLanguage("ru");
        set("flight",-1);stage(2);assert.equal(d.querySelector(".work-plan").dataset.workStep,"1");d.querySelector('[data-save-route]').click();await tick();assert.equal(saved.length,0);
        set("flight",120000);stage(2);d.querySelector('[data-save-route]').click();await tick();assert.equal(saved.length,1);assert.equal(saved[0].metadata.workBudget.complete,true);assert.equal(taskSets[0].length,6);
        const keys=taskSets[0].map(x=>x.itemKey);assert.equal(new Set(keys).size,6);
        for(const lang of ["ru","en","jp"]){
            const restored=await fixture(lang,{url:"https://guide.example/personal-route.html?saved=work#result",account:{loadPersonalRoute:async()=>saved[0].metadata.answers}});
            try{const el=restored.document;assert.equal(el.querySelector(".work-plan").dataset.workStep,"2");assert.equal(el.getElementById("work-plan-months").value,"4");assert.equal(el.getElementById("work-plan-rent").value,"70000");if(lang!=="ru")assert.doesNotMatch(el.querySelector(".work-plan").textContent,/[А-Яа-яЁё]/);assert.deepEqual(restored.errors,[]);}finally{restored.dom.window.close();}
        }
        stage(1);set("city","Tokyo");assert.equal(d.getElementById("work-plan-rent").value,"");assert.match(d.getElementById("work-search").textContent,/Токио/);assert.equal(d.getElementById("work-plan-flight").value,"120000");
        set("housing","employer");assert.equal(d.getElementById("work-plan-housingMode").value,"manual");assert.equal(d.getElementById("work-plan-housingMode").disabled,true);
        assert.deepEqual(ctx.errors,[]);
    }finally{ctx.dom.window.close();}
});

test("integrated trip preserves answers, recalculates edits, saves one route and restores five tasks in all languages",async()=>{
    const saved=[],taskSets=[];
    const ctx=await fixture("ru",{account:{ready:Promise.resolve(true),saveItem:async item=>{saved.push(item);return true;},saveChecklistItems:async items=>{taskSets.push(items);return true;}}});
    try{
        await completeRoute(ctx,{goal:"travel",city:"kyoto",targetDate:"2027-04",tripDays:7,budget:200000,companions:"partner"});
        const {document:d,window:w}=ctx;const set=(name,value)=>setValue(w,d.getElementById(`journey-${name}`),String(value));
        assert.equal(d.getElementById("journey-city").value,"kyoto");assert.equal(d.getElementById("journey-start").value,"");assert.equal(d.getElementById("journey-travelers").value,"2");
        assert.equal(d.getElementById("journey-country").value,"");assert.equal(d.querySelector(".trip-form").hidden,false);
        set("start","2027-04-05");assert.equal(d.getElementById("journey-end").value,"2027-04-11");
        set("country","russia");set("origin","moscow");set("extra",0);
        const before=w.JSGTripBudget.calculate(JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1")).tripPlan);
        set("housing","hostel");const after=w.JSGTripBudget.calculate(JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1")).tripPlan);assert.ok(after.total<before.total);
        w.appI18n.changeLanguage("en");assert.equal(d.querySelector(".trip-plan").dataset.tripStep,"0");assert.equal(d.getElementById("journey-housing").value,"hostel");w.appI18n.changeLanguage("ru");
        set("reserve",-2);d.querySelector("[data-save-route]").click();await tick();assert.equal(saved.length,0);assert.match(d.querySelector(".route-save-status").textContent,/Исправь/);set("reserve",30000);
        d.querySelector(".trip-form").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));assert.equal(d.querySelector(".trip-plan").dataset.tripStep,"1");
        d.querySelector("[data-save-route]").click();await tick();assert.equal(saved.length,1);assert.equal(saved[0].itemKey,"personal:travel");assert.equal(saved[0].metadata.tripBudget.complete,true);
        assert.equal(taskSets[0].length,5);assert.equal(new Set(taskSets[0].map(t=>t.itemKey)).size,5);assert.equal(d.querySelector(".route-login-link").getAttribute("href"),"account.html?route=travel#overview");
        for(const lang of ["en","jp","ru"]){
            const restored=await fixture(lang,{url:"https://guide.example/personal-route.html?saved=travel#result",account:{ready:Promise.resolve(true),loadPersonalRoute:async()=>saved[0].metadata.answers}});
            try{const el=restored.document;assert.equal(el.querySelector(".trip-plan").dataset.tripStep,"1");assert.equal(el.getElementById("journey-city").value,"kyoto");assert.equal(el.getElementById("journey-end").value,"2027-04-11");assert.equal(el.getElementById("journey-housing").value,"hostel");assert.equal(restored.window.JSGTripBudget.calculate(saved[0].metadata.answers.tripPlan).total,saved[0].metadata.tripBudget.total);if(lang!=="ru")assert.doesNotMatch(el.querySelector(".trip-plan").textContent,/[А-Яа-яЁё]/);assert.deepEqual(restored.errors,[]);}finally{restored.dom.window.close();}
        }
        set("end","2027-04-01");d.querySelector("[data-save-route]").click();await tick();assert.equal(saved.length,1);
        assert.deepEqual(ctx.errors,[]);
    }finally{ctx.dom.window.close();}
});

test("study resumes at its summary with the same school, month, fees and visible insurance explanation", async () => {
    const source = await fixture();
    await completeRoute(source, { goal: "study", japanese: "none", city: "kyoto", targetDate: "2027-04", chooseSchool: false });
    setValue(source.window, source.document.getElementById("study-school"), "language-5");
    setValue(source.window, source.document.getElementById("study-months"), "12");
    const answers = JSON.parse(source.window.localStorage.getItem("jsgPersonalRouteResultV1"));
    source.dom.window.close();
    for (const language of ["ru", "en", "jp"]) {
        const fresh = await fixture(language, { url: "https://guide.example/personal-route.html#result", storage: { jsgPersonalRouteResultV1: answers } });
        try {
            assert.equal(fresh.document.getElementById("routeResult").dataset.flowStage, "2");
            assert.equal(fresh.document.getElementById("study-school").value, "language-5");
            assert.equal(fresh.document.getElementById("study-city").value, "Kyoto");
            assert.equal(fresh.document.getElementById("study-start").value, "2027-04");
            assert.equal(fresh.document.getElementById("study-months").value, "12");
            assert.ok(fresh.document.querySelector(".overview-insurance-note"));
            assert.equal(fresh.document.querySelector(".tuition-insurance-note").closest(".flow-details"), null);
            if (language !== "ru") assert.doesNotMatch(fresh.document.querySelector(".overview-insurance-note").textContent, /[А-Яа-яЁё]/);
        } finally { fresh.dom.window.close(); }
    }
    const edited = await fixture("ru", { url: "https://guide.example/personal-route.html?saved=study&edit=study#result", account: { async loadPersonalRoute() { return answers; } } });
    assert.equal(edited.document.getElementById("routeResult").dataset.flowStage, "0");
    edited.dom.window.close();
});

test("seasonal routes respect the chosen month without claiming a foliage forecast", async () => {
    const context = await fixture();
    try {
        const { window:w } = context;
        const answers = { goal:"travel", city:"kyoto", tripDays:7, budget:200000, travelStyle:"culture" };
        const match = targetDate => w.JSGRouteMatcher.match({...answers,targetDate},w.JSGGuideCatalog).items;
        assert.ok(match("2027-04").every(item=>item.id!=="autumn-gardens"));
        assert.equal(match("2027-11")[0].id,"autumn-gardens");
        assert.equal(match("2027-11")[0].season,true);
        assert.equal(match("").find(item=>item.id==="autumn-gardens").season,null);
        assert.equal(match("2027-99").find(item=>item.id==="autumn-gardens").season,null);
        await completeRoute(context, {...answers,targetDate:"2027-04"});
        assert.doesNotMatch(context.document.querySelector(".route-next").textContent,/Осень/);
        assert.ok(context.document.querySelector(".trip-plan .route-result-actions"));
    } finally { context.dom.window.close(); }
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
    assert.match(fresh.document.querySelector(".route-result-head h2").textContent, /Sapporo/);
    fresh.document.querySelector("[data-restart-route]").click();
    fresh.document.querySelector("[data-confirm-reset]").click();
    assert.equal(fresh.document.querySelector('[name=goal]:checked').value, "travel");
    assert.equal(fresh.document.querySelector('[name=budget]').value, "345678");
    assert.equal(fresh.document.querySelector('[name=city]').value, "sapporo");
    fresh.dom.window.close();
});

test("short trips avoid multi-region recommendations in every language", async () => {
    for (const language of ["ru", "en", "jp"]) {
        const context = await fixture(language);
        await completeRoute(context, { goal: "travel", tripDays: 2, city: "tokyo" });
        assert.doesNotMatch(context.document.querySelector('.route-result-head h2').textContent, /Киото|Kyoto|京都/);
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

test("Kyoto starts without a selected school, excludes Tokyo-only options and cannot save silently", async () => {
    let writes = 0;
    const context = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem() { writes++; return true; } } });
    await completeRoute(context, { city: "kyoto", chooseSchool: false });
    const { document: d, window: w } = context;
    assert.equal(d.getElementById("study-city").value, "Kyoto");
    assert.equal(d.getElementById("study-school").value, "");
    assert.equal(d.querySelector(".study-config fieldset:nth-child(2)").hidden, true);
    assert.ok([...d.getElementById("study-school").options].some(option => option.textContent === "ARC Kyoto Japanese Language School"));
    assert.ok([...d.getElementById("study-school").options].every(option => !option.textContent.includes("ARC Tokyo")));
    const schools = w.JSGStudyPlan.schools(w.JSGGuideCatalog);
    for (const option of [...d.getElementById("study-school").options].filter(option => option.value)) {
        assert.ok(w.JSGStudyPlan.cities(schools.find(school => school.id === option.value)).includes("Kyoto"));
    }
    d.querySelector("[data-save-route]").click(); await tick();
    assert.equal(writes, 0);
    assert.match(d.querySelector(".route-save-status").textContent, /выбери и подтверди/);
    assert.match(d.querySelector(".route-catalog").textContent, /ARC Kyoto/);
    assert.doesNotMatch(d.querySelector(".route-catalog").textContent, /ARC Tokyo/);
    context.dom.window.close();
});

test("explicit Kyoto ARC choice selects only Kyoto fees and retains campus through RU EN JP", async () => {
    let saved;
    const context = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem(item) { saved = item; return true; }, async saveChecklistItems() { return true; } } });
    await completeRoute(context, { city: "kyoto", targetDate: "2028-01", chooseSchool: false });
    const { document: d, window: w } = context;
    setValue(w, d.getElementById("study-school"), "language-10");
    setValue(w, d.getElementById("study-feeOption"), "arc-kyoto-culture");
    for (const lang of ["ru", "en", "jp"]) {
        w.appI18n.changeLanguage(lang);
        assert.equal(d.getElementById("study-city").value, "Kyoto");
        assert.equal(d.getElementById("study-school").selectedOptions[0].textContent, "ARC Kyoto Japanese Language School");
        assert.ok([...d.getElementById("study-feeOption").options].every(option => option.value.startsWith("arc-kyoto")));
        assert.equal(d.querySelector(".study-school-link").href, "https://arc.ac.jp/Kyoto/en/");
        assert.doesNotMatch(d.querySelector(".study-budget").textContent, /ARC Tokyo/);
        if (lang !== "ru") assert.doesNotMatch(d.querySelector(".study-selection-status").textContent, /[А-Яа-яЁё]/);
    }
    d.querySelector("[data-save-route]").click(); await tick();
    assert.match(saved.title, /ARC Kyoto/);
    assert.equal(saved.metadata.answers.studyPlan.city, "Kyoto");
    assert.equal(saved.metadata.answers.studyPlan.confirmed, true);
    assert.equal(saved.metadata.answers.studyPlan.feeOption, "arc-kyoto-culture");
    setValue(w, d.getElementById("study-city"), "Tokyo");
    assert.equal(d.getElementById("study-school").value, "");
    assert.equal(d.getElementById("study-tuition").value, "");
    assert.equal(d.getElementById("study-feeOption").options.length, 0);
    assert.ok([...d.querySelectorAll(".route-catalog-meta")].every(item => item.textContent.endsWith("Tokyo")));
    assert.ok([...d.getElementById("study-school").options].some(option => option.textContent === w.JSGSchoolFeesUI.schoolLabel("ARC Tokyo Japanese Language School", "jp")));
    w.appI18n.changeLanguage("en");
    assert.ok([...d.querySelectorAll(".route-catalog-meta")].every(item => item.textContent.endsWith("Tokyo")));
    assert.equal(d.getElementById("study-school").value, "");
    context.dom.window.close();
});

test("legacy saved campus requires explicit confirmation without discarding manual costs", async () => {
    const source = await fixture();
    await completeRoute(source, { city: "kyoto" });
    const answers = JSON.parse(source.window.localStorage.getItem("jsgPersonalRouteResultV1"));
    answers.studyPlan = { ...answers.studyPlan, school: "language-10", city: "Kyoto", tuition: 900000, feeMode: "manual" };
    delete answers.studyPlan.confirmed;
    source.dom.window.close();
    let writes = 0;
    const context = await fixture("en", { url: "https://guide.example/personal-route.html?saved=study#result", account: { ready: Promise.resolve(true), async loadPersonalRoute() { return answers; }, async saveItem() { writes++; return true; }, async saveChecklistItems() { return true; } } });
    const d = context.document;
    assert.equal(d.getElementById("study-tuition").value, "900000");
    d.querySelector("[data-save-route]").click(); await tick();
    assert.equal(writes, 0);
    const confirm = [...d.querySelectorAll(".study-config button")].find(button => button.textContent === "Confirm this school and city");
    assert.equal(confirm.hidden, false);
    confirm.click();
    assert.equal(d.getElementById("study-tuition").value, "900000");
    d.querySelector("[data-save-route]").click(); await tick();
    assert.equal(writes, 1);
    context.dom.window.close();
});

test("city matching uses whole locations and never substitutes another city", async () => {
    const context = await fixture();
    const { JSGRouteMatcher: matcher, JSGGuideCatalog: catalog } = context.window;
    assert.equal(matcher.match({ goal: "study", city: "kyo", japanese: "none", budget: 2000000 }, catalog).items.length, 0);
    const result = matcher.match({ goal: "study", city: "okinawa", japanese: "n2", education: "bachelor", budget: 2000000 }, catalog);
    assert.equal(result.items.length, 0);
    await completeRoute(context, { city: "any", chooseSchool: false });
    assert.equal(context.document.getElementById("study-city").value, "");
    assert.equal(context.document.getElementById("study-school").value, "");
    context.dom.window.close();
});

function addComparison(context, id) {
    const select = context.document.querySelector('#schoolCompare [data-compare-focus="add"]');
    setValue(context.window, select, id);
}

test("tuition is only inside the chosen route, never a standalone panel on the landing or travel path", async () => {
    let writes = 0;
    const context = await fixture("ru",{ account:{ ready:Promise.resolve(true),async saveItem(){ writes++; return true; } } });
    const { document:d,window:w } = context;
    assert.equal(d.getElementById("quickTuition"),null);
    assert.equal(d.querySelector(".tuition-receipt"),null);
    assert.equal(d.querySelector('[name="goal"]:checked'),null);
    assert.equal(d.getElementById("routeResult").hidden,true);
    await completeRoute(context,{ city:"kyoto",chooseSchool:false });
    assert.ok(d.querySelector("#routeApp #study-school"));
    assert.equal(d.querySelector(".study-quick-receipt").hidden,true);
    setValue(w,d.getElementById("study-school"),"language-5");
    assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"987000");
    assert.ok(d.querySelector('.study-quick-receipt a[href="https://kyotominsai.co.jp/s/2025A_202504-sakm.pdf"]'));
    assert.equal(writes,0);
    for (const lang of ["en","jp","ru"]) {
        w.appI18n.changeLanguage(lang);
        assert.equal(d.getElementById("study-city").value,"Kyoto");
        assert.equal(d.getElementById("study-school").value,"language-5");
        assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"987000");
        if (lang !== "ru") assert.doesNotMatch(d.querySelector(".study-quick-receipt").textContent,/[А-Яа-яЁё]/);
    }
    setValue(w,d.getElementById("study-months"),"24");
    assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"1815000");
    setValue(w,d.getElementById("study-city"),"Tokyo");
    assert.equal(d.getElementById("study-school").value,"");
    assert.equal(d.querySelector(".study-quick-receipt").hidden,true);
    d.querySelector("[data-restart-route]").click();
    d.querySelector("[data-confirm-reset]").click();
    assert.equal(d.querySelector(".tuition-receipt"),null);
    await completeRoute(context,{goal:"travel"});
    assert.equal(d.querySelector(".tuition-receipt"),null);
    assert.equal(d.getElementById("quickTuition"),null);
    assert.deepEqual(context.errors,[]);
    context.dom.window.close();
});

test("school links wait for the chosen route, respect its city and preserve embedded ARC pricing", async () => {
    const direct = await fixture("en",{url:"https://guide.example/personal-route.html?quickCity=Kyoto&quickSchool=language-10&quickMonths=12#quickTuition"});
    assert.equal(direct.document.querySelector(".tuition-receipt"),null);
    await completeRoute(direct,{city:"kyoto",chooseSchool:false});
    assert.equal(direct.document.getElementById("study-school").value,"language-10");
    assert.equal(direct.document.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"947340");
    setValue(direct.window,direct.document.getElementById("study-city"),"Tokyo");
    assert.equal(direct.document.getElementById("study-school").value,"");
    direct.window.appI18n.changeLanguage("jp");
    assert.equal(direct.document.getElementById("study-school").value,"");
    direct.dom.window.close();
    const pending = await fixture("en",{url:"https://guide.example/personal-route.html?quickSchool=language-10&quickCity=#quickTuition"});
    assert.equal(pending.document.querySelector(".tuition-receipt"),null);
    await completeRoute(pending,{city:"kyoto",chooseSchool:false});
    assert.equal(pending.document.getElementById("study-school").value,"language-10");
    pending.dom.window.close();
    const wrong = await fixture("en",{url:"https://guide.example/personal-route.html?quickCity=Tokyo&quickSchool=language-5&quickMonths=999#quickTuition"});
    await completeRoute(wrong,{city:"kyoto",chooseSchool:false});
    assert.equal(wrong.document.getElementById("study-school").value,"");
    assert.equal(wrong.document.getElementById("study-months").value,"12");
    wrong.dom.window.close();
    const context = await fixture();
    await completeRoute(context,{city:"kyoto",targetDate:"2028-01",chooseSchool:false});
    const {document:d,window:w} = context;
    setValue(w,d.getElementById("study-school"),"language-10");
    assert.equal(d.getElementById("study-feeOption").value,"arc-kyoto-culture");
    assert.equal(d.getElementById("study-tuition").value,"947340");
    assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"947340");
    setValue(w,d.getElementById("study-school"),"language-0");
    assert.equal(d.querySelector('.study-quick-receipt .tuition-amount').textContent.replace(/\D/g,""),"1015000");
    assert.equal(d.getElementById("study-tuition").value,"");
    assert.match(d.querySelector('.study-quick-receipt').textContent,/не подтверждение отдельного годового курса/);
    context.dom.window.close();
});

test("comparison shows sourced Kyoto conditions and editable whole-stay budgets in every language", async () => {
    const context = await fixture();
    await completeRoute(context, { city:"kyoto", targetDate:"2027-04", chooseSchool:false });
    const { document:d, window:w } = context;
    setValue(w, d.getElementById("study-months"), "24");
    addComparison(context,"language-0"); addComparison(context,"language-10"); addComparison(context,"language-5");
    d.querySelector('[data-compare-focus="open"]').click();
    setValue(w, d.querySelector('[data-comparison-school="language-0"] select'), "isi-kyoto");
    setValue(w, d.querySelector('[data-comparison-school="language-10"] select'), "arc-kyoto");
    setValue(w, d.querySelector('[data-comparison-school="language-5"] select'), "minsai-reference-academic");
    const total = id => Number(d.querySelector(`[data-comparison-school="${id}"] .compare-total strong`).textContent.replace(/\D/g, ""));
    assert.equal(total("language-0"),5359000);
    assert.equal(total("language-5"),5231350);
    assert.match(d.querySelector('[data-comparison-school="language-5"]').textContent,/2025/);
    assert.ok(d.querySelectorAll('.compare-school-details a[href^="https://"]').length >= 12);
    assert.ok([...d.querySelectorAll('.compare-school-details')].every(el => !el.open));
    setValue(w,d.querySelector('[data-compare-focus="expense-rent"]'),"60000");
    setValue(w,d.querySelector('[data-compare-focus="expense-flight"]'),"80000");
    assert.equal(total("language-0"),5860400);
    assert.equal(d.getElementById("study-school").value,"");
    for (const language of ["en","jp","ru"]) {
        w.appI18n.changeLanguage(language);
        assert.equal(total("language-0"),5860400);
        assert.equal(d.querySelector('[data-compare-focus="expense-rent"]').value,"60000");
        assert.doesNotMatch(d.getElementById("schoolCompare").textContent,/undefined|NaN/);
        if (language !== "ru") assert.doesNotMatch(d.getElementById("schoolCompare").textContent,/[А-Яа-яЁё]/);
    }
    d.querySelector('[data-compare-choose="language-0"]').click();
    assert.equal(d.getElementById("study-rent").value,"60000");
    assert.equal(d.getElementById("study-flight").value,"80000");
    assert.equal(d.getElementById("study-setup").value,"150000");
    assert.equal(d.getElementById("study-tuition").value,"1890000");
    assert.match(d.querySelector('.route-budget-total:last-child strong').textContent.replace(/\D/g,""),/^5860400$/);
    setValue(w,d.getElementById("study-rent"),"75000");
    assert.equal(d.querySelector('[data-compare-focus="expense-rent"]').value,"75000");
    setValue(w,d.querySelector('[data-compare-focus="expense-flight"]'),"");
    assert.ok([...d.querySelectorAll('.compare-total strong')].every(el => el.textContent === "—"));
    assert.ok([...d.querySelectorAll('[data-compare-choose]')].every(el => el.disabled));
    assert.deepEqual(context.errors,[]);
    context.dom.window.close();
});

test("reference Minsai tuition is not silently copied as current or inherited from another school", async () => {
    const context = await fixture();
    await completeRoute(context, { city:"kyoto",targetDate:"2027-04",chooseSchool:false });
    const { document:d,window:w } = context;
    setValue(w,d.getElementById("study-months"),"24");
    addComparison(context,"language-0"); addComparison(context,"language-5");
    d.querySelector('[data-compare-focus="open"]').click();
    setValue(w,d.querySelector('[data-comparison-school="language-5"] select'),"minsai-reference-academic");
    d.querySelector('[data-compare-choose="language-5"]').click();
    assert.equal(d.getElementById("study-school").value,"language-5");
    assert.equal(d.getElementById("study-tuition").value,"");
    assert.match(d.querySelector('.compare-status').textContent,/Справочную цену/);
    assert.match(d.querySelector('.study-budget').textContent,/часть расходов/);
    assert.equal(d.getElementById("study-flight").value,"100000");
    context.dom.window.close();
});

test("comparison requires two schools, limits selection to three and never changes the route on selection", async () => {
    const context = await fixture();
    await completeRoute(context, { city: "kyoto", chooseSchool: false });
    const { document: d, window: w } = context;
    assert.equal(d.querySelector('#schoolCompare [data-compare-focus="open"]').disabled, true);
    const check = d.querySelector('[data-compare-school="language-10"]');
    check.click();
    addComparison(context, "language-0");
    assert.equal(d.querySelector('#schoolCompare [data-compare-focus="open"]').disabled, false);
    addComparison(context, "language-5");
    assert.equal(d.querySelectorAll(".compare-selected button").length, 3);
    assert.equal(d.querySelector('#schoolCompare [data-compare-focus="add"]').disabled, true);
    assert.equal(d.getElementById("study-school").value, "");
    d.querySelector('[data-compare-focus="open"]').click();
    assert.equal(d.querySelectorAll(".compare-card").length, 3);
    assert.equal(d.querySelector(".compare-grid").hidden, false);
    const ids = [...d.querySelectorAll("[id]")].map(node => node.id);
    assert.equal(ids.length, new Set(ids).size);
    const style = d.createElement("style"); style.textContent = await read("assets/css/school-compare.css"); d.head.append(style);
    assert.ok(style.sheet.cssRules.length > 20);
    assert.equal(w.getComputedStyle(d.querySelector(".compare-card .btn")).whiteSpace, "normal");
    assert.equal(w.getComputedStyle(d.querySelector(".compare-card select")).minWidth, "0px");
    d.querySelector(".compare-selected button").click();
    assert.equal(d.querySelectorAll(".compare-card").length, 2);
    assert.equal(d.querySelector('#schoolCompare [data-compare-focus="add"]').disabled, false);
    assert.deepEqual(context.errors, []);
    context.dom.window.close();
});

test("comparison quotes the exact campus programme and transfers it without writing to an account", async () => {
    let writes = 0;
    const context = await fixture("ru", { account: { ready: Promise.resolve(true), async saveItem() { writes++; return true; } } });
    await completeRoute(context, { city: "kyoto", targetDate: "2028-01", chooseSchool: false });
    addComparison(context, "language-10"); addComparison(context, "language-5");
    const { document: d, window: w } = context;
    d.querySelector('[data-compare-focus="open"]').click();
    let arc = d.querySelector('[data-comparison-school="language-10"]');
    assert.equal(arc.querySelector("[data-compare-choose]").disabled, true);
    setValue(w, arc.querySelector("select"), "arc-kyoto-culture");
    arc = d.querySelector('[data-comparison-school="language-10"]');
    const state = JSON.parse(w.localStorage.getItem("jsgPersonalRouteResultV1")).studyPlan;
    const quoted = w.JSGSchoolFees.quote("ARC Tokyo Japanese Language School", { ...state, feeOption: "arc-kyoto-culture" });
    const number = Number(arc.querySelector(".compare-price dd").textContent.replace(/\D/g, ""));
    assert.equal(number, quoted.total);
    assert.match(arc.textContent, /2026-09-05/);
    assert.ok(arc.querySelector('a[href="https://arc.ac.jp/Kyoto/en/"]'));
    const unknown = d.querySelector('[data-comparison-school="language-5"]');
    assert.equal(unknown.querySelector(".compare-price dd").textContent, "Уточнить у школы");
    for (const language of ["en", "jp", "ru"]) {
        w.appI18n.changeLanguage(language);
        assert.equal(d.querySelectorAll(".compare-card").length, 2);
        assert.equal(d.querySelector('[data-comparison-school="language-10"] select').value, "arc-kyoto-culture");
        if (language !== "ru") assert.doesNotMatch(d.getElementById("schoolCompare").textContent, /[А-Яа-яЁё]/);
    }
    d.querySelector('[data-compare-choose="language-10"]').click();
    assert.equal(d.getElementById("study-school").value, "language-10");
    assert.equal(d.getElementById("study-city").value, "Kyoto");
    assert.equal(d.getElementById("study-feeOption").value, "arc-kyoto-culture");
    assert.equal(Number(d.getElementById("study-tuition").value), quoted.total);
    assert.equal(writes, 0);
    context.dom.window.close();
});

test("comparison rechecks date and duration, clears on city change, and is absent for work", async () => {
    const context = await fixture();
    await completeRoute(context, { city: "kyoto", targetDate: "2028-01", chooseSchool: false });
    addComparison(context, "language-10"); addComparison(context, "language-0");
    const { document: d, window: w } = context;
    d.querySelector('[data-compare-focus="open"]').click();
    setValue(w, d.querySelector('[data-comparison-school="language-10"] select'), "arc-kyoto-culture");
    setValue(w, d.getElementById("study-start"), "2030-01");
    assert.equal(d.querySelector('[data-comparison-school="language-10"] .compare-price dd').textContent, "Уточнить у школы");
    assert.match(d.querySelector('[data-comparison-school="language-10"]').textContent, /вне периода/);
    setValue(w, d.getElementById("study-start"), "2028-01");
    setValue(w, d.getElementById("study-months"), "18");
    assert.match(d.querySelector('[data-comparison-school="language-10"]').textContent, /программа не подтверждена/);
    setValue(w, d.getElementById("study-city"), "Tokyo");
    assert.equal(d.querySelectorAll(".compare-selected button").length, 0);
    assert.equal(d.querySelectorAll(".compare-card").length, 0);
    d.querySelector("[data-restart-route]").click();
    d.querySelector("[data-confirm-reset]").click();
    await completeRoute(context, { goal: "work" });
    assert.equal(d.getElementById("schoolCompare"), null);
    assert.deepEqual(context.errors, []);
    context.dom.window.close();
});
