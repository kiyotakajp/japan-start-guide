import assert from 'node:assert/strict';
import {readStudyFixtureFile as readFile} from './study-budget-source.js';
import {JSDOM} from 'jsdom';

const html = await readFile(new URL("../../account.html", import.meta.url), "utf8");
const sources = await Promise.all(["script", "planner-model", "guide-catalog", "institution-data", "college-data", "school-fees", "school-profiles", "tuition-estimate", "housing-data", "housing-guide", "study-plan", "route-budget", "study-continuation", "work-explorer", "work-guide", "study-career", "account-visuals", "trip-rates", "trip-budget", "trip-plan", "work-budget", "work-plan", "account-route", "account-housing", "account-dashboard", "account-planner", "saved-notes", "account"].map((name) => readFile(new URL(`../../assets/js/${name}.js`, import.meta.url), "utf8")));
export const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const arrivalSources = await Promise.all(["arrival-model", "account-arrival"].map(name => readFile(new URL(`../../assets/js/${name}.js`, import.meta.url), "utf8")));
const neighborhoodSources = await Promise.all(["campus-access", "school-neighborhood-model", "account-neighborhood"].map(name => readFile(new URL(`../../assets/js/${name}.js`, import.meta.url), "utf8")));
const admissionSources = await Promise.all(["admissions-model", "account-admissions"].map(name => readFile(new URL(`../../assets/js/${name}.js`, import.meta.url), "utf8")));

export async function fixture(t, { signedIn = true, empty = false, failLoad = false, savedItems, url = "https://guide.example/account.html", fixedNow, plainReadings = false, beforeStart } = {}) {
    const dom = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true });
    const w = dom.window;
    t.after(() => {
        try {
            w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));
            for (const api of [w.JSGAccountRoute,w.JSGAccountAdmissions,w.JSGAccountNeighborhood,w.JSGAccountArrival]) api?.retire?.();
        } finally { w.close(); }
    });
    if (fixedNow) {
        const RealDate=w.Date;
        w.Date=class extends RealDate {
            constructor(...args) { if(args.length)super(...args);else super(fixedNow); }
            static now() { return RealDate.parse(fixedNow); }
        };
    }
    w.HTMLElement.prototype.scrollIntoView = function () {};
    w.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    w.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
    w.confirm = () => true;
    const calls = [];
    const errors = [];
    w.addEventListener("error", (event) => errors.push(event.error));
    const user = { id: "user-1", displayName: "Аня", email: "anya@example.com", language: "ru", emailVerified: true };
    const data = {
        plans: empty ? [] : [{ id: "plan-1", name: "Учёба в Киото", planType: "study", currency: "JPY", targetAmount: 800000, savedTotal: 200000, expenseTotal: 35000, incomeTotal: 90000, targetDate: "2027-09-03", startDate: null }, { id: "plan-2", name: "Поездка", planType: "travel", currency: "USD", targetAmount: 2000, savedTotal: 0, expenseTotal: 0, incomeTotal: 0 }],
        entries: { "plan-1": [{ id: "entry-1", entryType: "expense", amount: 35000, category: "Жильё", note: "Киото", occurredOn: "2026-09-02" }, { id: "entry-2", entryType: "saving", amount: 200000, category: "Накопления", note: "", occurredOn: "2026-09-01" }], "plan-2": [] },
        savedItems: empty ? [] : [{ id: "saved-1", itemType: "school", title: "Kyoto School", metadata: { city: "Kyoto", url: "https://school.example/" } }, { id: "saved-2", itemType: "place", title: "<img src=x onerror=alert(1)>", metadata: { url: "javascript:alert(1)", note: "<script>alert(1)</script>" } }],
        checklistItems: empty ? [] : [{ id: "task-1", title: "Уточнить сроки школы", completed: false, dueDate: "2026-01-01" }, { id: "task-2", title: "Выбрать город", completed: true, dueDate: null }]
    };
    if (savedItems) data.savedItems = savedItems;
    let nextId = 3;
    let failure = failLoad;
    w.fetch = async (path, options = {}) => {
        const body = options.body ? JSON.parse(options.body) : undefined;
        const method = options.method || "GET";
        calls.push({ path, ...options, body });
        let status = 200;
        let result = {};
        if (path === "/api/auth/me") { status = signedIn ? 200 : 401; result = signedIn ? { user, csrfToken: "csrf-test" } : { error: { code: "AUTH_REQUIRED" } }; }
        else if (path === "/api/auth/login") { signedIn = true; result = { user, csrfToken: "csrf-test" }; }
        else if (path === "/api/auth/register") result = { verificationRequired: true, email: body.email };
        else if (path === "/api/auth/logout") { signedIn = false; status = 204; }
        else if (path === "/api/budget-plans" && method === "GET") { if (failure) { status = 503; } else result = { plans: data.plans }; }
        else if (path === "/api/saved-items" && method === "GET") result = { savedItems: data.savedItems };
        else if (path.startsWith("/api/saved-items/") && method === "PATCH") {
            const item = data.savedItems.find((item) => path.endsWith(item.id));
            if (!item) { status = 404; result = { error: { code: "NOT_FOUND" } }; }
            else if ((item.noteVersion || 0) !== body.noteVersion) { status = 409; result = { error: { code: "SAVED_ITEM_CONFLICT" }, savedItem: item }; }
            else { Object.assign(item, { personalNote: body.personalNote.trim(), progressStatus: body.progressStatus, noteVersion: body.noteVersion + 1 }); result = { savedItem: item }; }
        }
        else if (path === "/api/checklist-items" && method === "GET") result = { checklistItems: data.checklistItems };
        else if (path === "/api/checklist-items/import") {
            let imported = 0;
            for (const item of body.items) if (!data.checklistItems.some((task) => task.category === item.category && task.itemKey === item.itemKey)) { data.checklistItems.push({ ...item, id: `task-${nextId++}` }); imported++; }
            result = { imported };
        } else if (path === "/api/checklist-items" && method === "POST") { data.checklistItems.push({ ...body, id: `task-${nextId++}` }); }
        else if (path.startsWith("/api/checklist-items/") && method === "PATCH") { Object.assign(data.checklistItems.find((task) => path.split("/").pop() === task.id), body); }
        else if (path.startsWith("/api/checklist-items/") && method === "DELETE") data.checklistItems = data.checklistItems.filter((task) => !path.endsWith(task.id));
        else if (path.startsWith("/api/saved-items/") && method === "DELETE") data.savedItems = data.savedItems.filter((item) => !path.endsWith(item.id));
        else if (/\/api\/budget-plans\/[^/]+\/entries/.test(path)) {
            const planId = path.split("/")[3];
            if (method === "GET") result = { entries: data.entries[planId] || [] };
            else { (data.entries[planId] ||= []).unshift({ ...body, id: `entry-${nextId++}` }); result = { entry: data.entries[planId][0] }; }
        } else if (/^\/api\/budget-plans\/[^/]+\/route$/.test(path) && method === "PATCH") {
            const plan = data.plans.find(p => p.id === path.split("/")[3]);
            plan.routeKey = body.routeKey; result = {routeKey:body.routeKey};
        } else if (path.startsWith("/api/budget-plans") && ["POST", "PATCH"].includes(method)) {
            const plan = method === "POST" ? { id: `plan-${nextId++}`, ...body } : Object.assign(data.plans.find((p) => path.endsWith(p.id)), body);
            if (method === "POST") data.plans.push(plan);
            result = { plan };
        } else if (path === "/api/profile") { Object.assign(user, body); result = { user }; }
        else if (!path.startsWith("/api/auth/")) throw new Error(`Unexpected API request: ${method} ${path}`);
        return { ok: status < 400, status, json: async () => structuredClone(result) };
    };
    // Production installs the shared account runtime before planner/saved/core.
    const ordered=[...sources.slice(0,-3),...arrivalSources,...neighborhoodSources,...admissionSources,...sources.slice(-3)];
    beforeStart?.(w);
    w.eval(ordered.join("\n;\n") + "\nwindow.testAccount = { get state() { return accountState; }, get translations() { return translations; }, changeLanguage, renderAccount, loadAccountData, setPlannerView, exportPlannerEntries, requestedAccountContinuation };\n");
    // Original DOM captures precede the optional visitor enhancement. Only those
    // tests supply an identity display-text port. The actual React modules,
    // controller, models and all DOM structure remain the production path;
    // independent enhancement tests and browser QA use the real reading port.
    if (plainReadings && w.JSGAccountReact) w.JSGAccountReact=Object.freeze({...w.JSGAccountReact,readText:value=>value});
    await tick();
    assert.deepEqual(errors, []);
    return { w, document: w.document, calls, data, user, errors, retry: () => { failure = false; }, submit: async (id) => { w.document.getElementById(id).dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await tick(); } };
}

export function addPersonalRoute(context, { missing = false } = {}) {
    const state = { school: "language-5", city: "Kyoto", months: 12, start: "2028-04", housing: "share", tuition: missing ? null : 800000, rent: 41000, living: 64000, flight: 80000, setup: 100000, funds: 500000, reserve: 15 };
    const route = { id: "route-1", itemType: "route", itemKey: "personal:study", title: "Kyoto Minsai · 12", metadata: { goal: "study", planKey: "studyLanguage", answers: { goal: "study", studyPlan: state }, studyBudget: { total: 1, complete: true } } };
    const tasks = Array.from({ length: 6 }, (_, i) => ({ id: `route-task-${i}`, category: "personal-route", itemKey: `personal-route:study:language-5:stage:${i + 1}`, title: `Stage ${i + 1}`, completed: i === 0, dueDate: null }));
    tasks.push({ id: "old-school", category: "personal-route", itemKey: "personal-route:study:language-6:stage:1", title: "Old school", completed: true });
    context.w.testAccount.state.savedItems.push(route);
    context.w.testAccount.state.checklistItems.push(...structuredClone(tasks));
    context.data.savedItems.push(structuredClone(route));
    context.data.checklistItems.push(...structuredClone(tasks));
    context.w.testAccount.renderAccount();
    return route;
}
