import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './study-budget-source.js';
import { browserFixtures, runBrowserScript as runInContext } from "./browser-fixtures.js";
import { JSDOM } from "jsdom";

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), "utf8");
const [html, sharedSource, routeSource, accountSyncSource, css] = await Promise.all([
    read("personal-route.html"), read("assets/js/script.js"), read("assets/js/personal-route.js"), read("assets/js/account-sync.js"), read("assets/css/personal-route.css")
]);
const tick = async () => { for (let index = 0; index < 4; index += 1) await new Promise(setImmediate); };
const pages = browserFixtures();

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

const delayedTravelAnswers = { goal: 'travel', city: 'tokyo', companions: 'solo', travelStyle: 'classic', tripDays: 7, budget: 350000, targetDate: '2027-04' };

function addComparison(context, id) {
    const select = context.document.querySelector('#schoolCompare [data-compare-focus="add"]');
    setValue(context.window, select, id);
}

export const closeFixtures = () => pages.closeAll();
export { read, html, routeSource, accountSyncSource, css, tick, fixture, setValue, completeRoute, completeTripSummary, delayedTravelAnswers, addComparison };
