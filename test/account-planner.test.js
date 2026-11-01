import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { JSDOM } from "jsdom";

const html = await readFile(new URL("../account.html", import.meta.url), "utf8");
const sources = await Promise.all(["script", "planner-model", "guide-catalog", "institution-data", "college-data", "school-fees", "school-profiles", "tuition-estimate", "housing-data", "housing-guide", "study-plan", "route-budget", "study-continuation", "work-explorer", "work-guide", "study-career", "account-visuals", "trip-rates", "trip-budget", "trip-plan", "work-budget", "work-plan", "account-route", "account-housing", "account-dashboard", "account-planner", "saved-notes", "account"].map((name) => readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8")));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const arrivalSources = await Promise.all(["arrival-model", "account-arrival"].map(name => readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8")));
const neighborhoodSources = await Promise.all(["campus-access", "school-neighborhood-model", "account-neighborhood"].map(name => readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8")));
const admissionSources = await Promise.all(["admissions-model", "account-admissions"].map(name => readFile(new URL(`../assets/js/${name}.js`, import.meta.url), "utf8")));

test("an empty account can choose and save a catalogue campus directly inside the application editor", async t => {
    const ctx=await fixture(t,{empty:true}),{w,document:d}=ctx, original=w.fetch, requests=[];let cards=[];
    w.fetch=async(path,options={})=> {
        if(!path.startsWith("/api/admissions"))return original(path,options);
        requests.push({path,...options});
        if(options.method === "POST") {const body=JSON.parse(options.body);assert.equal(options.headers["X-CSRF-Token"],"csrf-test");cards=[{id:body.id,details:body.details,version:0}];return {ok:true,status:201,json:async()=>({admission:cards[0]})};}
        return {ok:true,status:200,json:async()=>({admissions:cards})};
    };
    const before=JSON.stringify(w.testAccount.state);
    d.querySelector('[data-view="admissions"]').click();await tick();d.querySelector('[data-admission-focus="add"]').click();
    const choose=(key,value)=>{const input=d.querySelector(`[data-admission-focus="catalogue-${key}"]`);input.value=value;input.dispatchEvent(new w.Event("change"));};
    choose("type","university");choose("city","Kyoto");
    const picker=d.querySelector('[data-admission-focus="catalogue-school"]');assert.ok(picker.options.length>1);
    const selected=picker.options[1].value, choice=w.JSGAdmissions.catalogue(w.JSGGuideCatalog,w.JSGStudyPlan.schools(w.JSGGuideCatalog)).find(item=>item.key === selected);
    choose("school",selected);assert.equal(d.querySelector('[name="schoolName"]').value,choice.schoolName);assert.equal(d.querySelector('[name="city"]').value,"Kyoto");
    d.querySelector('#accountAdmissions form').dispatchEvent(new w.Event("submit",{cancelable:true}));await tick();
    assert.equal(cards[0].details.schoolUrl,choice.schoolUrl);assert.equal(cards[0].details.deadlineDate,null);assert.equal(JSON.stringify(w.testAccount.state),before);
    assert.equal(requests.filter(item=>item.method === "POST").length,1);
    d.querySelector('[data-admission-focus="refresh"]').click();await tick();d.querySelector('[data-admission-focus^="edit:"]').click();
    assert.equal(d.querySelector('[data-admission-focus="catalogue-school"]').value,selected);assert.deepEqual(ctx.errors,[]);
});

test("admissions integrate with real desktop/mobile navigation, route stages, account CSRF and logout", async t => {
    const ctx = await fixture(t,{empty:true}); const {w,document:d} = ctx;
    const route = addPersonalRoute(ctx); route.metadata.answers.studyPlan.continuation={enabled:true,type:"college",school:"college-2",city:"Osaka",months:24,start:"2029-04"};
    const original = w.fetch, requests = []; let cards = [];
    w.fetch = async (path, options={}) => {
        if (!path.startsWith("/api/admissions")) return original(path,options);
        requests.push({path,...options});
        if (options.method === "POST") { const body=JSON.parse(options.body); assert.equal(options.headers["X-CSRF-Token"],"csrf-test"); cards=[{id:body.id,details:body.details,version:0}]; return {ok:true,status:201,json:async()=>({admission:cards[0]})}; }
        return {ok:true,status:200,json:async()=>({admissions:cards})};
    };
    const before = JSON.stringify(w.testAccount.state);
    d.querySelector('[data-view="admissions"]').click();await tick();
    assert.equal(d.getElementById("view-admissions").hidden,false);assert.equal(d.getElementById("plannerViewTitle").textContent,"Моё поступление");assert.equal(w.location.hash,"#admissions");assert.equal(d.getElementById("plannerSectionSelect").value,"admissions");
    const picker=d.querySelector('[data-admission-focus="source"]'); assert.ok(picker.textContent.includes("HAL Osaka"));
    picker.value="1";picker.dispatchEvent(new w.Event("change"));assert.equal(d.querySelector('[name="schoolName"]').value,"HAL Osaka");
    d.querySelector("#accountAdmissions form").dispatchEvent(new w.Event("submit",{cancelable:true}));await tick();assert.equal(cards.length,1);
    assert.equal(JSON.stringify(w.testAccount.state),before);assert.equal(requests.filter(item=>["POST","PATCH","DELETE"].includes(item.method)).length,1);
    w.testAccount.setPlannerView("tasks"); const mobile=d.getElementById("plannerSectionSelect");mobile.value="admissions";mobile.dispatchEvent(new w.Event("change"));assert.equal(d.getElementById("view-admissions").hidden,false);
    for(const lang of ["en","jp"]) {w.testAccount.changeLanguage(lang);assert.doesNotMatch(d.getElementById("accountAdmissions").textContent,/[А-Яа-яЁё]/);assert.notEqual(d.getElementById("plannerViewTitle").textContent,"Моё поступление");}
    d.querySelector('[data-admission-focus^="edit:"]').click();
    const draft = d.querySelector('#accountAdmissions textarea');draft.value="Unsaved application note";draft.dispatchEvent(new w.Event("input"));
    w.confirm=()=>false;d.getElementById("logoutBtn").click();await tick();assert.equal(d.getElementById("accountDashboard").hidden,false);assert.equal(d.querySelector('#accountAdmissions textarea').value,"Unsaved application note");
    w.confirm=()=>true;d.getElementById("logoutBtn").click();await tick();assert.equal(d.getElementById("accountAdmissions").textContent,"");assert.deepEqual(ctx.errors,[]);
});

test("school neighbourhood integrates with account navigation, saved stages, arrival mode and sign-out without writes", async t => {
    const ctx=await fixture(t,{empty:true});const {w,document:d,calls}=ctx;
    const route=addPersonalRoute(ctx);
    route.metadata.answers.studyPlan.continuation={enabled:true,type:"college",school:"college-2",city:"Osaka",months:24,start:"2029-04"};
    route.arrivalState={enabled:true,arrivalDate:"2026-10-20",accommodationAddress:"Shinsaibashi Station, Osaka, Japan",schoolAddress:"",contactNote:""};
    w.testAccount.renderAccount();
    const before=JSON.stringify(w.testAccount.state),writes=calls.filter(call=>["POST","PATCH","DELETE"].includes(call.method)).length;
    const entry=d.querySelector('[data-route-focus="neighborhood"]');assert.equal(entry.getAttribute("href"),"#neighborhood");
    await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(new Error("Neighbourhood navigation did not update the hash")),3000);
        w.addEventListener("hashchange",()=>{clearTimeout(timeout);resolve();},{once:true});entry.click();
    });
    assert.equal(d.getElementById("view-neighborhood").hidden,false);
    w.testAccount.setPlannerView("overview");
    d.querySelector('[data-arrival-focus="neighborhood"]').click();
    assert.equal(d.getElementById("view-neighborhood").hidden,false);assert.equal(d.getElementById("plannerViewTitle").textContent,"Район школы");
    assert.equal(d.getElementById("plannerMore").open,true);assert.equal(d.getElementById("plannerSectionSelect").value,"neighborhood");
    assert.equal(d.querySelector('[data-view="neighborhood"]').getAttribute("aria-current"),"page");assert.equal(w.location.hash,"#neighborhood");
    const campus=d.querySelector('[data-neighborhood-focus="campus"]');assert.equal(campus.value,"");
    campus.value="minsai-tenjingawa";campus.dispatchEvent(new w.Event("change"));
    assert.equal(d.querySelector('[data-neighborhood-focus="campus-map"]').disabled,false);
    const stage=d.querySelector('[data-neighborhood-focus="stage"]');stage.value="next:college-2:Osaka";stage.dispatchEvent(new w.Event("change"));
    assert.match(d.getElementById("schoolNeighborhood").textContent,/HAL Osaka/);assert.equal(d.querySelector('[data-neighborhood-focus="campus"]').value,"hal-osaka");
    d.querySelector('[data-neighborhood-focus="import-housing"]').click();assert.equal(d.querySelector('[data-neighborhood-focus="origin"]').value,"Shinsaibashi Station, Osaka, Japan");
    for(const lang of ["en","jp"]) {w.testAccount.changeLanguage(lang);assert.doesNotMatch(d.getElementById("schoolNeighborhood").textContent,/[А-Яа-яЁё]/);assert.notEqual(d.getElementById("plannerViewTitle").textContent,"Район школы");}
    assert.equal(JSON.stringify(w.testAccount.state),before);assert.equal(calls.filter(call=>["POST","PATCH","DELETE"].includes(call.method)).length,writes);
    d.getElementById("logoutBtn").click();await tick();assert.equal(d.getElementById("schoolNeighborhood").textContent,"");assert.equal(d.getElementById("accountDashboard").hidden,true);assert.deepEqual(ctx.errors,[]);
});

test("arrival mode integrates with the real account runtime, route selector, checklist and logout", async t => {
    const ctx = await fixture(t,{empty:true}); const {w,document:d,data,calls} = ctx;
    addPersonalRoute(ctx);
    const route = w.testAccount.state.savedItems.find(item=>item.itemKey === "personal:study");
    const originalMetadata = JSON.stringify(route.metadata);
    const originalFetch = w.fetch;
    let stored = {enabled:false,arrivalDate:null,accommodationAddress:"",schoolAddress:"",contactNote:""}, version = 0;
    w.fetch = async (path,options={}) => {
        if (path.endsWith("/arrival") && options.method === "PATCH") {
            const body=JSON.parse(options.body); assert.equal(body.arrivalVersion,version); assert.equal(options.headers["X-CSRF-Token"],"csrf-test");
            stored=body.arrivalState;version++;
            return {ok:true,status:200,json:async()=>({savedItem:{arrivalState:structuredClone(stored),arrivalVersion:version}})};
        }
        return originalFetch(path,options);
    };
    w.testAccount.renderAccount();
    d.querySelector('[data-arrival-focus="mode"]').click();await tick();
    assert.equal(d.getElementById("view-overview").dataset.arrived,"true");assert.equal(d.getElementById("plannerViewTitle").textContent,"Я уже в Японии");
    assert.ok(d.querySelector('.arrival-route-bar a[href^="https:"]'));
    const input = d.querySelector('[name="accommodationAddress"]');input.value="Confirmed Osaka address";input.dispatchEvent(new w.Event("input"));
    d.querySelector(".arrival-details").dispatchEvent(new w.Event("submit",{cancelable:true}));await tick();
    assert.equal(stored.accommodationAddress,"Confirmed Osaka address");assert.equal(JSON.stringify(route.metadata),originalMetadata);
    d.querySelector('[data-arrival-focus="add-tasks"]').click();await tick();
    assert.equal(data.checklistItems.filter(task=>task.category === "arrival").length,7);
    d.querySelector('[data-arrival-task="settle"]').click();await tick();
    assert.equal(data.checklistItems.find(task=>task.itemKey === `arrival-v1:${route.id}:settle`).completed,true);
    d.querySelector('[data-arrival-focus="all-tasks"]').click();assert.equal(d.getElementById("view-tasks").hidden,false);
    w.testAccount.setPlannerView("overview");assert.equal(d.getElementById("plannerViewTitle").textContent,"Я уже в Японии");
    for(const lang of ["en","jp"]) {w.testAccount.changeLanguage(lang);assert.doesNotMatch(d.querySelector(".arrival-hero").textContent,/[А-Яа-яЁё]/);}
    assert.equal(calls.filter(call=>call.path.includes("budget") && call.method === "PATCH").length,0);
    d.getElementById("logoutBtn").click();await tick();assert.equal(d.getElementById("accountArrival").textContent,"");assert.equal(d.getElementById("accountDashboard").hidden,true);
    assert.deepEqual(ctx.errors,[]);
});

test('existing guide checklists appear as shared documents, count once and keep their original identities', async t => {
    const ctx=await fixture(t,{empty:true,url:'https://guide.example/account.html?documents=general#documents'});
    const {w,document:d,data,calls}=ctx;
    addPersonalRoute(ctx);
    const tasks=[
        {id:'guide-passport',category:'guide-tools',itemKey:'documents-admission:passport',title:'Guide passport',completed:true},
        {id:'guide-photo',category:'guide-tools',itemKey:'documents-student-visa:photo',title:'Guide photo',completed:false},
        {id:'calendar',category:'guide-tools',itemKey:'calendar:passport',title:'Calendar task',completed:false},
        {id:'lookalike',category:'personal',itemKey:'documents-admission:fake',title:'Personal task',completed:false}
    ];
    data.checklistItems.push(...structuredClone(tasks)); w.testAccount.state.checklistItems.push(...structuredClone(tasks));
    w.testAccount.renderAccount();
    assert.equal(d.getElementById('documentRouteSelect').value,'general');
    assert.equal(d.getElementById('view-documents').hidden,false);
    assert.equal(d.getElementById('documentsCount').textContent,'1/2');
    assert.equal(d.getElementById('addDocumentsBtn').hidden,true); // do not offer a generic duplicate of the guide list
    assert.equal(d.querySelectorAll('#documentsList input[type=checkbox]').length,2);
    assert.doesNotMatch(d.getElementById('documentsList').textContent,/Calendar task|Personal task/);
    assert.equal(d.getElementById('dashboardStageDocuments').value,0); // shared marks do not complete a route
    d.querySelector('[data-task-scope="all"]').click();
    assert.equal(d.getElementById('dashboardStageDocuments').value,50);
    assert.equal(calls.filter(c=>['POST','PATCH','DELETE'].includes(c.method)).length,0);
    d.querySelector('#documentsList input[aria-label="Guide photo"]').click(); await tick();
    assert.equal(d.getElementById('dashboardStageDocuments').value,100);
    assert.equal(data.checklistItems.find(t=>t.id==='guide-photo').category,'guide-tools');
    assert.equal(data.checklistItems.find(t=>t.id==='guide-photo').completed,true);
    assert.equal(calls.filter(c=>c.method==='PATCH').length,1);
    await w.testAccount.loadAccountData();
    assert.equal(d.getElementById('documentsCount').textContent,'2/2');
    for(const lang of ['en','jp']) {
        w.testAccount.changeLanguage(lang);
        assert.doesNotMatch(d.getElementById('documentRouteHint').textContent,/[А-Яа-яЁё]/);
    }
    w.testAccount.state.savedItems=[]; w.testAccount.renderAccount();
    assert.match(d.getElementById('dashboardDocuments').textContent,/Guide passport/);
    assert.equal(d.querySelectorAll('#dashboardDocuments [data-state="done"]').length,2);
});

test("dashboard scopes route tasks and exact housing keys without borrowing shared or old-school progress", async t => {
    const ctx = await fixture(t, {empty:true}); const {w,document:d,calls} = ctx;
    addPersonalRoute(ctx);
    w.testAccount.state.checklistItems.push(
        {id:"own-home",category:"housing",itemKey:"personal:study:housing-v1:1",title:"Housing",completed:true},
        {id:"other-home",category:"housing",itemKey:"personal:travel:housing-v1:1",title:"Other housing",completed:true},
        {id:"docs",category:"documents",itemKey:"preparation-v1-passport",title:"Shared passport",completed:true},
        {id:"fake-home",category:"personal",itemKey:"personal:study:housing-v1:2",title:"Personal",completed:true}
    );
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("dashboardDone").textContent, "2 / 7");
    assert.equal(d.getElementById("dashboardStageArrival").value, 100);
    assert.equal(d.getElementById("dashboardStageDocuments").value, 0);
    assert.doesNotMatch(d.getElementById("overviewTasks").textContent, /Other housing|Shared passport|Old school/);
    const state = JSON.stringify(w.testAccount.state);
    d.querySelector('[data-task-scope="all"]').click();
    assert.equal(d.getElementById("dashboardDone").textContent, "6 / 11");
    assert.equal(d.querySelector('[data-task-scope="all"]').getAttribute("aria-pressed"), "true");
    assert.equal(JSON.stringify(w.testAccount.state), state);
    d.querySelector('[data-task-scope="route"]').click();
    assert.equal(d.getElementById("dashboardDone").textContent, "2 / 7");
    assert.equal(calls.filter(c => ["POST","PATCH","DELETE"].includes(c.method)).length, 0);
});

test("route selection refreshes progress and next action; removal and a new user cannot retain stale scope", async t => {
    const ctx = await fixture(t, {empty:true}); const {w,document:d} = ctx;
    addPersonalRoute(ctx);
    w.testAccount.state.savedItems.push({id:"work-route",itemType:"route",itemKey:"personal:work",title:"Work",metadata:{goal:"work",planKey:"workDirect",answers:{}}});
    w.testAccount.state.checklistItems.push({id:"work-task",category:"personal-route",itemKey:"personal-route:work:workDirect:1",title:"Work task",completed:true});
    w.testAccount.renderAccount();
    const select = d.querySelector('#accountRoute select');
    select.value = "personal:work"; select.dispatchEvent(new w.Event("change"));
    assert.equal(d.getElementById("dashboardDone").textContent, "1 / 3");
    assert.equal(d.getElementById("dashboardMissingSteps").hidden, false);
    assert.match(d.querySelector("#overviewRecommendation a").getAttribute("href"), /saved=work/);
    assert.doesNotMatch(d.getElementById("overviewTasks").textContent, /Stage/);
    d.querySelector('[data-task-scope="all"]').click();
    w.testAccount.state.user = {...w.testAccount.state.user,id:"different-user"};
    w.testAccount.renderAccount();
    assert.equal(d.querySelector('[data-task-scope="route"]').getAttribute("aria-pressed"), "true");
    w.testAccount.state.savedItems = [];
    w.testAccount.renderAccount();
    assert.equal(d.querySelector('[data-task-scope="route"]').disabled, true);
    assert.equal(d.querySelector('[data-task-scope="all"]').getAttribute("aria-pressed"), "true");
    assert.equal(d.getElementById("dashboardDone").textContent, "3 / 8");
});

test("next step identifies missing housing or tuition, accepts zero, and keeps missing route tasks pending", async t => {
    const ctx = await fixture(t, {empty:true}); const {w,document:d,calls} = ctx;
    const route = addPersonalRoute(ctx), state = route.metadata.answers.studyPlan;
    state.rent = null; w.testAccount.renderAccount();
    assert.match(d.querySelector("#overviewRecommendation h3").textContent, /стоимость жилья/);
    assert.equal(d.querySelector("#overviewRecommendation a").getAttribute("href"), "personal-route.html?saved=study&edit=study#result");
    for (const lang of ["en","jp"]) {
        w.testAccount.changeLanguage(lang); await tick();
        assert.doesNotMatch(d.getElementById("overviewRecommendation").textContent, /[А-Яа-яЁё]/);
        assert.doesNotMatch(d.getElementById("dashboardTaskScope").textContent, /[А-Яа-яЁё]/);
    }
    w.testAccount.changeLanguage("ru"); state.rent = 0; w.testAccount.renderAccount();
    assert.equal(d.getElementById("overviewRecommendation").dataset.kind, "task");
    state.tuition = null; w.testAccount.renderAccount();
    assert.match(d.querySelector("#overviewRecommendation h3").textContent, /стоимость обучения/);
    state.tuition = 800000;
    w.testAccount.state.checklistItems = w.testAccount.state.checklistItems.filter(task => task.id !== "route-task-1");
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("overviewRecommendation").dataset.kind, "missing");
    assert.equal(d.getElementById("dashboardDone").textContent, "1 / 6");
    assert.equal(calls.filter(c => ["POST","PATCH","DELETE"].includes(c.method)).length, 0);
});

test("overdue route task outranks an incomplete estimate and opens its exact row without changing data", async t => {
    const ctx = await fixture(t, {empty:true}); const {w,document:d,calls} = ctx;
    addPersonalRoute(ctx, {missing:true});
    const task = w.testAccount.state.checklistItems.find(task => task.id === "route-task-2");
    task.dueDate = "2000-01-01";
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("overviewRecommendation").dataset.kind, "task");
    assert.match(d.getElementById("overviewRecommendation").textContent, /Срок этого дела прошёл/);
    assert.equal(d.querySelector("#overviewTasks input").getAttribute("aria-label"), task.title);
    d.getElementById("taskFilter").value = "done";
    d.querySelector("#overviewRecommendation button").click();
    assert.equal(d.getElementById("view-tasks").hidden, false);
    assert.equal(d.activeElement.dataset.taskId, task.id);
    assert.equal(d.getElementById("taskFilter").value, "all");
    assert.equal(calls.filter(c => ["POST","PATCH","DELETE"].includes(c.method)).length, 0);
});

test("completing a scoped next task updates all progress and recommendations without completing missing steps", async t => {
    const ctx = await fixture(t, {empty:true}); const {w,document:d,calls} = ctx;
    addPersonalRoute(ctx);
    d.querySelector('#overviewTasks input[aria-label="Stage 2"]').click(); await tick();
    assert.equal(d.getElementById("dashboardDone").textContent, "2 / 6");
    assert.equal(d.getElementById("dashboardProgressBar").value, 33);
    assert.equal(d.querySelector("#overviewTasks input").getAttribute("aria-label"), "Stage 3");
    w.testAccount.state.checklistItems.forEach(task => { task.completed = true; });
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("overviewRecommendation").dataset.kind, "done");
    assert.equal(d.getElementById("dashboardProgressBar").value, 100);
    w.testAccount.state.checklistItems.pop(); // remove the old-school task only
    w.testAccount.state.checklistItems.pop(); // a missing step is not a completed step
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("dashboardDone").textContent, "5 / 6");
    assert.equal(d.getElementById("overviewRecommendation").dataset.kind, "missing");
    assert.equal(calls.filter(c => c.method === "PATCH").length, 1);
});

test("dashboard stage bars partition actual tasks and update after completion without invented progress", async t => {
    const { w, document: d, calls, data } = await fixture(t, {empty:true});
    const categories = ["personal-route", "starter", "documents", "documents", "arrival", "housing", "personal", "saved", "unknown", undefined];
    const tasks = categories.map((category, i) => ({ id:`stage-${i}`, title:`Task ${i}`, category, completed:i % 2 === 0, dueDate:null }));
    w.testAccount.state.checklistItems = tasks;
    data.checklistItems = tasks;
    w.testAccount.renderAccount();
    const rows = [...d.querySelectorAll(".dashboard-stage-row")];
    assert.equal(rows.length, 4);
    assert.deepEqual(rows.map(row => row.querySelector("span").textContent), ["1 / 2", "1 / 2", "1 / 2", "2 / 4"]);
    assert.equal(d.getElementById("dashboardDone").textContent, "5 / 10");
    for (const row of rows) {
        const progress = row.querySelector("progress");
        assert.equal(progress.value, 50); assert.equal(progress.max, 100);
        assert.equal(row.querySelector("label").htmlFor, progress.id);
        assert.match(progress.getAttribute("aria-valuetext"), /50%/);
    }
    assert.equal(calls.filter(c => ["POST","PATCH","DELETE"].includes(c.method)).length, 0);
    // Use the real checklist action: a successful update refreshes the overview too.
    d.querySelector('#overviewTasks input[aria-label="Task 1"]').click(); await tick();
    assert.equal(d.getElementById("dashboardStagePreparation").value, 100);
    assert.equal(d.getElementById("dashboardProgressBar").value, 60);
    assert.equal(calls.filter(c => c.method === "PATCH").length, 1);
    for (const lang of ["en", "jp"]) {
        w.testAccount.changeLanguage(lang); await tick();
        assert.doesNotMatch(d.querySelector(".dashboard-stage-section").textContent, /[А-Яа-яЁё]/);
        assert.equal(d.getElementById("dashboardStagePreparation").value, 100);
    }
});

test("empty stage groups stay honest and do not count savings or saved items as readiness", async t => {
    const ctx = await fixture(t, {empty:true}); const { w, document: d, calls } = ctx;
    addPersonalRoute(ctx);
    w.testAccount.state.checklistItems = [];
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("dashboardDone").textContent, "0 / 6");
    assert.equal(d.getElementById("dashboardMissingSteps").hidden, false);
    d.querySelector('[data-task-scope="all"]').click();
    assert.equal(d.querySelectorAll('.dashboard-stage-row[data-empty="true"]').length, 4);
    for (const bar of d.querySelectorAll("#dashboardStageProgress progress")) {
        assert.equal(bar.value, 0);
        assert.equal(bar.getAttribute("aria-valuetext"), "Пока нет дел");
    }
    assert.equal(d.getElementById("dashboardDone").textContent, "0 / 0");
    assert.equal(calls.filter(c => ["POST","PATCH","DELETE"].includes(c.method)).length, 0);
});

test("empty saved panel offers distinct illustrated shortcuts and yields to real saves", async t => {
    const ctx = await fixture(t, {empty:true}); const {w,document:d,calls} = ctx;
    addPersonalRoute(ctx);
    const empty = d.getElementById("overviewSavedEmpty");
    assert.equal(empty.hidden, false); // A route has its own card, not a saved-school placeholder.
    const images = [...empty.querySelectorAll("img")];
    assert.equal(images.length, 3);
    assert.equal(new Set(images.map(img => img.getAttribute("src"))).size, 3);
    for (const img of images) {
        assert.equal(img.alt, ""); assert.equal(img.getAttribute("loading"), "lazy");
        assert.ok((await readFile(new URL(`../${img.getAttribute("src")}`, import.meta.url))).length > 0);
    }
    assert.equal(empty.querySelector("a").getAttribute("href"), "map.html");
    for (const view of ["housing", "documents"]) {
        empty.querySelector(`[data-go-view="${view}"]`).click();
        assert.equal(d.getElementById(`view-${view}`).hidden, false);
        assert.equal(d.activeElement.id, "plannerViewTitle");
    }
    for (const lang of ["en", "jp"]) {
        w.testAccount.changeLanguage(lang); await tick();
        assert.doesNotMatch(empty.textContent, /[А-Яа-яЁё]/);
        assert.doesNotMatch(empty.querySelector('[role="group"]').getAttribute("aria-label"), /[А-Яа-яЁё]/);
    }
    w.testAccount.state.savedItems.push({id:"actual-save",itemType:"school",itemKey:"school-1",title:"My school",metadata:{}});
    w.testAccount.renderAccount();
    assert.equal(empty.hidden, true);
    assert.match(d.getElementById("overviewSaved").textContent, /My school/);
    w.testAccount.state.savedItems.pop(); w.testAccount.renderAccount();
    assert.equal(empty.hidden, false);
    assert.equal(calls.filter(c => ["POST","PATCH","DELETE"].includes(c.method)).length, 0);
});

test("reference dashboard shows real totals and useful empty states without writes", async t => {
    const { w, document: d, calls } = await fixture(t);
    assert.equal(d.getElementById("dashboardDone").textContent, "1 / 2");
    assert.equal(d.getElementById("dashboardProgressBar").value, 50);
    assert.equal(d.getElementById("dashboardSaved").textContent, "2");
    assert.equal(d.getElementById("dashboardVideos").textContent, "0");
    assert.equal(d.getElementById("dashboardDeadlines").textContent, "1");
    assert.equal(d.getElementById("dashboardSavingsProgress").value, 25);
    assert.match(d.getElementById("dashboardExpenseTotal").textContent, /800/);
    assert.equal(d.querySelectorAll('#dashboardDocuments [data-state="missing"]').length, 4);
    assert.equal(d.getElementById("documentsCount").textContent, "0/0");
    assert.equal(d.querySelectorAll('input[type="file"]').length, 0);
    w.testAccount.state.entries = [{entryType:"expense",amount:10,category:"<img src=x onerror=alert(1)>"}, {entryType:"income",amount:500,category:"Income"}];
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("dashboardSavingsProgress").value, 25);
    assert.equal(d.querySelectorAll(".dashboard-budget img").length, 0);
    assert.match(d.getElementById("dashboardExpenseTotal").textContent, /800/); // expenses are not the goal
    assert.equal(calls.filter(c => ["POST","PATCH","DELETE"].includes(c.method)).length, 0);
    const empty = await fixture(t, {empty:true});
    assert.equal(empty.document.getElementById("dashboardExpenseTotal").textContent, "—");
    assert.equal(empty.document.getElementById("dashboardBudgetEmpty").hidden, false);
    assert.equal(empty.document.getElementById("dashboardDone").textContent, "0 / 0");
    assert.equal(empty.document.getElementById("dashboardProgressBar").value, 0);
});

test("route budget links explicitly, uses confirmed savings once and survives a reload", async t => {
    const ctx=await fixture(t); const route=addPersonalRoute(ctx);
    const {w,document:d,calls,data}=ctx;
    const number=id=>Number(d.getElementById(id).textContent.replace(/[^\d]/g,""));
    const total=w.JSGAccountRoute.currentBudget().budget.total;
    assert.equal(number("dashboardExpenseTotal"),total);
    assert.notEqual(total,route.metadata.studyBudget.total); // recomputed, not the saved client total
    assert.equal(d.getElementById("dashboardSavings").hidden,true);
    assert.equal(calls.filter(c=>c.method==="PATCH").length,0);
    d.getElementById("dashboardLinkBudget").click(); await tick();
    const write=calls.find(c=>c.path.endsWith("/route")&&c.method==="PATCH");
    assert.deepEqual(write.body,{routeKey:"personal:study"});
    assert.equal(write.headers["X-CSRF-Token"],"csrf-test");
    assert.equal(number("dashboardSavedMoney"),200000); // NOT +500000 from the questionnaire
    assert.equal(number("dashboardRemainingMoney"),total-200000);
    assert.equal(data.plans[0].targetAmount,800000);
    assert.equal(data.entries["plan-1"].length,2);
    assert.equal(d.getElementById("dashboardSavings").hidden,false);
    await w.testAccount.loadAccountData();
    assert.equal(number("dashboardRemainingMoney"),total-200000);
    w.testAccount.state.plans[0].savedTotal=total+100;
    w.testAccount.renderAccount();
    assert.equal(number("dashboardRemainingMoney"),0);
    assert.equal(d.getElementById("dashboardSavingsProgress").value,100);
    d.getElementById("dashboardUnlinkBudget").click(); await tick();
    assert.equal(data.plans[0].routeKey,null);
    assert.equal(d.getElementById("dashboardSavings").hidden,true);
    assert.equal(data.entries["plan-1"].length,2);
});

test("partial routes never show a false remaining amount and route selection refreshes the card", async t => {
    const ctx=await fixture(t); addPersonalRoute(ctx,{missing:true});
    const {w,document:d}=ctx;
    w.testAccount.state.plans[0].routeKey="personal:study";
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("dashboardRemainingMoney").textContent,"—");
    assert.equal(d.getElementById("dashboardSavingsProgress").hidden,true);
    assert.match(d.getElementById("dashboardBudgetStatus").textContent,/неполный/);
    w.testAccount.state.savedItems.push({id:"other-route",itemType:"route",itemKey:"personal:work",title:"Other route",metadata:{goal:"work",answers:{city:"Tokyo"}}});
    w.testAccount.renderAccount();
    const select=d.querySelector("#accountRoute select"); select.value="personal:work"; select.dispatchEvent(new w.Event("change"));
    assert.equal(d.getElementById("dashboardBudgetCaption").textContent,"Other route");
    assert.equal(d.getElementById("dashboardExpenseTotal").textContent,"—");
    assert.equal(d.getElementById("dashboardSavings").hidden,true);
    assert.equal(d.getElementById("dashboardLinkBudget").disabled,true); // remaining budget is USD
    assert.match(d.getElementById("dashboardRouteBudgetLink").href,/saved=work#result$/);
    for(const lang of ["en","jp"]) { w.testAccount.changeLanguage(lang); assert.doesNotMatch(d.querySelector(".dashboard-budget").textContent,/[А-Яа-яЁё]/); }
});

test("budget links ignore failed or late writes and block double clicks", async t => {
    const ctx=await fixture(t); addPersonalRoute(ctx);
    const {w,document:d}=ctx; const original=w.fetch;
    let release,count=0;
    w.fetch=(path,options)=>path.endsWith("/route") ? (++count,new Promise(resolve=>{release=resolve;})) : original(path,options);
    const button=d.getElementById("dashboardLinkBudget"); button.click(); button.click();
    assert.equal(count,1); assert.equal(button.disabled,true);
    release({ok:false,status:503,json:async()=>({})}); await tick();
    assert.equal(button.disabled,false); assert.equal(w.testAccount.state.plans[0].routeKey,undefined);
    assert.equal(d.getElementById("dashboardSavings").hidden,true);
    button.click(); d.getElementById("logoutBtn").click(); await tick();
    release({ok:true,status:200,json:async()=>({routeKey:"personal:study"})}); await tick();
    assert.equal(w.testAccount.state.user,null); assert.equal(w.testAccount.state.plans.length,0);
});

test("opening a linked budget selects its ledger and non-JPY plans are never offered for linking", async t => {
    const ctx=await fixture(t); addPersonalRoute(ctx);
    const {w,document:d,data}=ctx;
    assert.deepEqual([...d.querySelectorAll("#dashboardBudgetSelect option")].map(o=>o.value),["plan-1"]);
    d.getElementById("dashboardLinkBudget").click(); await tick();
    d.getElementById("planSelect").value="plan-2";
    d.getElementById("planSelect").dispatchEvent(new w.Event("change")); await tick();
    assert.equal(w.testAccount.state.selectedPlanId,"plan-2");
    d.getElementById("dashboardBudgetOpen").click(); await tick();
    assert.equal(w.testAccount.state.selectedPlanId,"plan-1");
    assert.equal(d.getElementById("view-budget").hidden,false);
    assert.equal(w.testAccount.state.entries.length,data.entries["plan-1"].length);
});

test("travel and work cards use their own estimates, currency and upper-range funding gap", async t => {
    const {w,document:d}=await fixture(t);
    const number=id=>Number(d.getElementById(id).textContent.replace(/[^\d]/g,""));
    const tripPlan={city:"kyoto",routeId:"culture-kyoto-nara",month:"2027-04",days:7,start:"2027-04-05",end:"2027-04-11",travelers:2,country:"russia",origin:"moscow",arrival:"osaka",housing:"business",style:"standard",transport:"regional",reserve:30000,extra:0,funds:200000};
    const workPlan={city:"Kyoto",months:2,housingMode:"manual",rent:60000,utilities:10000,management:5000,fees:80000,deposit:60000,living:40000,transport:5000,insurance:20000,flight:100000,documents:20000,reserve:50000};
    w.testAccount.state.savedItems=[{id:"t",itemType:"route",itemKey:"personal:travel",title:"Travel",metadata:{goal:"travel",answers:{tripPlan}}},{id:"w",itemType:"route",itemKey:"personal:work",title:"Work",metadata:{goal:"work",answers:{workPlan}}}];
    w.testAccount.state.plans[0].routeKey="personal:travel";
    w.testAccount.renderAccount();
    const trip=w.JSGTripBudget.calculate(tripPlan,{tripPlan});
    assert.equal(number("dashboardExpenseTotal"),trip.total);
    assert.equal(number("dashboardRemainingMoney"),Math.max(0,trip.total-200000));
    assert.equal(d.getElementById("dashboardRemainingLabel").textContent,w.testAccount.translations.ru.dashboardRangeRemaining);
    const select=d.querySelector("#accountRoute select"); select.value="personal:work"; select.dispatchEvent(new w.Event("change"));
    assert.equal(number("dashboardExpenseTotal"),w.JSGWorkBudget.calculate(workPlan,{workPlan}).total);
    assert.equal(d.getElementById("dashboardSavings").hidden,true);
    w.testAccount.state.plans[0].routeKey="personal:work"; w.testAccount.renderAccount();
    assert.equal(number("dashboardRemainingMoney"),Math.max(0,w.JSGWorkBudget.calculate(workPlan,{workPlan}).total-200000));
    assert.equal(w.testAccount.state.plans[0].targetAmount,800000);
});

test("dashboard links open actual filtered views and counts reflect loaded saves", async t => {
    const { w, document: d } = await fixture(t);
    w.testAccount.state.savedItems.push({id:"v",itemType:"video",itemKey:"student-budget",title:"Video",metadata:{}});
    w.testAccount.state.savedCursor = "next";
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("dashboardVideos").textContent, "1");
    assert.equal(d.getElementById("dashboardCountScope").hidden, false);
    d.querySelector('[data-saved-filter="videos"]').click();
    assert.equal(d.getElementById("view-saved").hidden, false);
    assert.equal(d.getElementById("savedFilter").value, "videos");
    assert.equal(d.querySelectorAll("#savedList article").length, 1);
    d.querySelector('.dashboard-metrics [data-go-view="saved"]:not([data-saved-filter])').click();
    assert.equal(d.getElementById("savedFilter").value, "all");
    assert.equal(d.querySelectorAll("#savedList article").length, 3);
    d.querySelector('.dashboard-documents [data-go-view="documents"]').click();
    assert.equal(w.location.hash, "#documents");
    assert.equal(d.getElementById("view-documents").hidden, false);
    assert.deepEqual([...d.querySelectorAll('.dashboard-material-grid a')].map(a=>a.getAttribute('href')), ['guide.html#admission','guide.html#arrival','videos.html']);
    for (const language of ["ru","en","jp"]) {
        w.testAccount.changeLanguage(language);
        assert.equal(d.getElementById("plannerViewTitle").textContent, w.testAccount.translations[language].viewDocuments);
        for (const element of d.querySelectorAll('#view-overview [data-i18n^="dashboard"]')) assert.equal(element.textContent, w.testAccount.translations[language][element.dataset.i18n]);
    }
});

test("route documents are explicitly created, isolated from shared marks, counted and restored", async t => {
    const ctx = await fixture(t, {empty:true}), {w,document:d,calls,data} = ctx;
    const route = addPersonalRoute(ctx);
    const legacy = {id:"legacy-passport",category:"documents",itemKey:"preparation-v1-passport",title:"My passport",completed:true};
    data.checklistItems.push(legacy); w.testAccount.state.checklistItems.push(structuredClone(legacy)); w.testAccount.renderAccount();
    assert.equal(d.getElementById("documentRouteSelect").value,"personal:study");
    assert.equal(d.getElementById("documentsCount").textContent,"0/4");
    assert.equal(d.querySelectorAll('#dashboardDocuments [data-state="done"]').length,0);
    d.querySelector('.dashboard-document-action').click();
    assert.equal(d.getElementById("view-documents").hidden,false);
    assert.equal(d.activeElement.id,"addDocumentsBtn");
    assert.equal(d.querySelectorAll('#documentPreview li').length,4);
    assert.equal(calls.filter(c=>c.method === "POST").length,0);
    d.getElementById("addDocumentsBtn").click(); d.getElementById("addDocumentsBtn").click(); await tick();
    const write = calls.filter(c=>c.path.endsWith('/import'));
    assert.equal(write.length,1); assert.equal(write[0].headers['X-CSRF-Token'],'csrf-test');
    assert.ok(write[0].body.items.every(item=>item.itemKey.startsWith('personal:study:documents-v1:study-language-5-kyoto:') && item.completed === false));
    assert.equal(d.getElementById('dashboardDone').textContent,'1 / 10');
    d.querySelector('#documentsList input').click(); await tick();
    assert.equal(d.getElementById('dashboardStageDocuments').value,25);
    assert.equal(d.getElementById('dashboardDone').textContent,'2 / 10');
    await w.testAccount.loadAccountData();
    assert.equal(d.querySelector('#documentsList input').checked,true);
    assert.equal(d.getElementById('documentsCount').textContent,'1/4');
    assert.deepEqual(data.checklistItems.find(item=>item.id==='legacy-passport'),legacy);
    const select=d.getElementById('documentRouteSelect'); select.value='general';select.dispatchEvent(new w.Event('change'));
    assert.equal(d.getElementById('documentsCount').textContent,'1/1');
    assert.match(d.getElementById('documentsList').textContent,/My passport/);
    assert.equal(d.getElementById('dashboardStageDocuments').value,25,'general view never changes route progress');
    select.value='all';select.dispatchEvent(new w.Event('change'));
    assert.equal(d.getElementById('documentsCount').textContent,'2/5');
    assert.equal(d.getElementById('addDocumentsBtn').hidden,true);
    assert.deepEqual(ctx.errors,[]);
});

test("document route picker shares route selection and school/work/travel lists never borrow progress", async t => {
    const ctx=await fixture(t,{empty:true}),{w,document:d,data,calls}=ctx;
    const study=addPersonalRoute(ctx);
    for(const goal of ['work','travel','move']) {
        const route={id:`route-${goal}`,itemType:'route',itemKey:`personal:${goal}`,title:`Route ${goal}`,metadata:{goal,planKey:goal,answers:{goal,workTarget:'company',workSector:'undecided'}}};
        w.testAccount.state.savedItems.push(route);data.savedItems.push(structuredClone(route));
    }
    w.testAccount.renderAccount();
    const pick = key=>{const select=d.getElementById('documentRouteSelect');select.value=key;select.dispatchEvent(new w.Event('change'));};
    pick('personal:work');
    assert.equal(d.getElementById('accountRoute').dataset.routeKey,'personal:work');
    assert.match(d.getElementById('documentPreview').textContent,/резюме|Резюме/);
    assert.doesNotMatch(d.getElementById('documentPreview').textContent,/школ/);
    assert.equal(d.getElementById('documentRouteGuide').getAttribute('href'),'guide.html#visa-work');
    d.getElementById('addDocumentsBtn').click();await tick();d.querySelector('#documentsList input').click();await tick();
    pick('personal:travel');
    assert.equal(d.getElementById('dashboardStageDocuments').value,0);
    assert.match(d.getElementById('documentPreview').textContent,/Брони|брони|проживания/);
    assert.doesNotMatch(d.getElementById('documentPreview').textContent,/работодател|школ/);
    d.getElementById('addDocumentsBtn').click();await tick();
    assert.equal(data.checklistItems.filter(item=>item.category==='documents').length,8);
    pick('personal:work');assert.equal(d.getElementById('documentsCount').textContent,'1/4');
    const work=w.testAccount.state.savedItems.find(item=>item.itemKey==='personal:work');
    work.metadata.answers.languagePath='school';work.metadata.answers.studyPlan={school:'language-10',city:'Kyoto'};
    w.testAccount.renderAccount();
    assert.equal(d.getElementById('documentsCount').textContent,'0/4');
    assert.match(d.getElementById('documentPreview').textContent,/школ/);
    pick('personal:study');d.getElementById('addDocumentsBtn').click();await tick();
    assert.equal(d.querySelectorAll('#documentsList input').length,4);
    const keys=w.JSGAccountDashboard.documentModel(study).steps.map(step=>step.key);
    study.metadata.answers.studyPlan.city='Tokyo';
    assert.ok(w.JSGAccountDashboard.documentModel(study).steps.every(step=>!keys.includes(step.key)));
    for(const lang of ['ru','en','jp']) {
        w.testAccount.changeLanguage(lang);await tick();pick('personal:move');
        assert.equal(d.querySelectorAll('#documentPreview li').length,4);
        if(lang!=='ru') assert.doesNotMatch(d.getElementById('documentPreview').textContent+d.getElementById('documentRouteHint').textContent,/[А-Яа-яЁё]/);
    }
    assert.equal(calls.filter(c=>c.path.endsWith('/import')).length,3);
    assert.deepEqual(ctx.errors,[]);
});

test("partially removed route documents cannot show 100 percent and restoring preserves edits and marks", async t => {
    const ctx=await fixture(t,{empty:true}),{w,document:d,data,calls}=ctx;addPersonalRoute(ctx);
    d.getElementById('addDocumentsBtn').click();await tick();
    const docs=data.checklistItems.filter(item=>item.category==='documents');
    docs.forEach(item=>{item.completed=true;});docs[0].title='My edited item';
    data.checklistItems=data.checklistItems.filter(item=>item.id!==docs[3].id);
    await w.testAccount.loadAccountData();
    assert.equal(d.getElementById('dashboardStageDocuments').value,75);
    assert.equal(d.getElementById('documentsCount').textContent,'3/4');
    assert.equal(d.getElementById('overviewRecommendation').dataset.kind,'documents');
    d.querySelector('#overviewRecommendation button').click();
    assert.equal(d.getElementById('view-documents').hidden,false);
    d.getElementById('addDocumentsBtn').click();await tick();
    assert.equal(calls.filter(c=>c.path.endsWith('/import')).at(-1).body.items.length,1);
    assert.equal(data.checklistItems.find(item=>item.id===docs[0].id).title,'My edited item');
    assert.equal(data.checklistItems.find(item=>item.id===docs[0].id).completed,true);
    assert.equal(d.getElementById('documentsCount').textContent,'3/4');
    assert.deepEqual(ctx.errors,[]);
});

test("route document imports stay bound to the clicked route while selection changes and never return after logout", async t => {
    const ctx=await fixture(t,{empty:true}),{w,document:d}=ctx;addPersonalRoute(ctx);
    const original=w.fetch;let release;
    w.fetch=(path,options)=>path.endsWith('/import') ? new Promise(resolve=>{release=()=>original(path,options).then(resolve);}) : original(path,options);
    d.getElementById('addDocumentsBtn').click();
    assert.equal(d.getElementById('documentRouteSelect').disabled,true);
    w.testAccount.state.savedItems.push({id:'travel',itemType:'route',itemKey:'personal:travel',title:'Travel',metadata:{goal:'travel',answers:{}}});
    w.JSGAccountRoute.selectRoute('personal:travel');
    release();await tick();
    assert.equal(d.getElementById('documentRouteSelect').value,'personal:travel');
    assert.equal(d.getElementById('documentsCount').textContent,'0/4');
    assert.ok(w.testAccount.state.checklistItems.filter(item=>item.category==='documents').every(item=>item.itemKey.startsWith('personal:study:')));
    d.getElementById('addDocumentsBtn').click();d.getElementById('logoutBtn').click();await tick();release();await tick();
    assert.equal(w.testAccount.state.checklistItems.length,0);
    assert.equal(w.testAccount.state.user,null);
    assert.deepEqual(ctx.errors,[]);
});

test("document preparation is explicit, idempotent, editable and persists through the checklist API", async t => {
    const { w, document: d, calls, data } = await fixture(t);
    const button = d.getElementById("addDocumentsBtn");
    assert.equal(calls.filter(c=>c.path.includes("/import")).length, 0);
    button.click(); button.click(); await tick();
    const writes = calls.filter(c=>c.path === "/api/checklist-items/import");
    assert.equal(writes.length, 1);
    assert.equal(writes[0].headers["X-CSRF-Token"], "csrf-test");
    assert.equal(writes[0].body.items.length, 4);
    assert.equal(button.hidden, true);
    assert.equal(d.getElementById("documentsCount").textContent, "0/4");
    const checkbox = d.querySelector('#documentsList input[type="checkbox"]');
    checkbox.checked = true; checkbox.dispatchEvent(new w.Event("change")); await tick();
    assert.equal(d.querySelectorAll('#dashboardDocuments [data-state="done"]').length, 1);
    assert.equal(d.getElementById("documentsCount").textContent, "1/4");
    assert.equal(d.getElementById("dashboardDone").textContent, "2 / 6");
    await w.testAccount.loadAccountData();
    assert.equal(d.querySelector('#documentsList input[type="checkbox"]').checked, true);
    const edited = data.checklistItems.find(task=>task.category === "documents");
    edited.title = "My own wording";
    data.checklistItems = data.checklistItems.filter(task=>task.itemKey !== "preparation-v1-photo");
    await w.testAccount.loadAccountData();
    assert.equal(button.hidden, false);
    button.click(); await tick();
    assert.equal(calls.filter(c=>c.path === "/api/checklist-items/import").at(-1).body.items.length, 1);
    assert.equal(data.checklistItems.find(task=>task.id === edited.id).title, "My own wording");
    assert.equal(data.checklistItems.find(task=>task.id === edited.id).completed, true);
});

test("failed document imports retry without fake completion and ignore responses after logout", async t => {
    const {w,document:d} = await fixture(t);
    const original = w.fetch;
    let release, requests=0;
    w.fetch = (path, options) => path === "/api/checklist-items/import" ? (++requests,new Promise(resolve=>{release=resolve;})) : original(path, options);
    const button=d.getElementById("addDocumentsBtn");
    button.click(); button.click();
    assert.equal(requests,1); assert.equal(button.disabled,true);
    release({ok:false,status:503,json:async()=>({})}); await tick();
    assert.equal(button.disabled,false); assert.equal(d.getElementById("documentsCount").textContent,"0/0");
    button.click();
    d.getElementById("logoutBtn").click(); await tick();
    release({ok:true,status:200,json:async()=>({imported:4})}); await tick();
    assert.equal(w.testAccount.state.user,null);
    assert.equal(w.testAccount.state.checklistItems.length,0);
    assert.equal(d.getElementById("accountDashboard").hidden,true);
});

test("document toggle failures restore confirmed state in the rail and overview", async t => {
    const {w,document:d} = await fixture(t);
    d.getElementById("addDocumentsBtn").click(); await tick();
    const original=w.fetch;
    w.fetch=async(path,options)=>options?.method === "PATCH" ? {ok:false,status:503,json:async()=>({})} : original(path,options);
    const checkbox=d.querySelector('#documentsList input[type="checkbox"]');
    checkbox.checked=true; checkbox.dispatchEvent(new w.Event("change")); await tick();
    assert.equal(d.querySelector('#documentsList input[type="checkbox"]').checked,false);
    assert.equal(d.querySelectorAll('#dashboardDocuments [data-state="done"]').length,0);
    assert.equal(d.getElementById("dashboardDone").textContent,"1 / 6");
});

test("saved guides have a localized dedicated filter and allowlisted links without changing records", async (t) => {
    const { w, document: d, calls } = await fixture(t);
    for (const id of ["admission", "job-search", "resume", "job-offer", "money-from-russia"]) w.testAccount.state.savedItems.push({
        id: "guide-" + id, itemType: "study", itemKey: "guide:" + id, title: id,
        metadata: { kind: "guide", url: "javascript:alert(1)" }
    });
    w.testAccount.renderAccount();
    const filter = d.getElementById("savedFilter");
    filter.value = "guides"; filter.dispatchEvent(new w.Event("change"));
    for (const [language, label] of [["ru", "Памятки"], ["en", "Guides"], ["jp", "ガイド"]]) {
        w.testAccount.changeLanguage(language); await tick();
        assert.equal(filter.value, "guides");
        assert.equal(filter.querySelectorAll('option[value="guides"]').length, 1);
        assert.equal(filter.querySelector('option[value="guides"]').textContent, label);
        assert.equal(d.querySelectorAll("#savedList .account-list-item").length, 5);
        for (const id of ["admission", "job-search", "resume", "job-offer", "money-from-russia"]) assert.ok(d.querySelector('#savedList a[href="guide.html#' + id + '"]'));
    }
    filter.value = "schools"; filter.dispatchEvent(new w.Event("change"));
    assert.equal(d.querySelector('#savedList a[href^="guide.html#"]'), null);
    assert.equal(calls.filter(call => ["POST", "PATCH", "DELETE"].includes(call.method)).length, 0);
});

test("saved notes are collapsed, save explicitly with CSRF, and survive a fresh account load", async (t) => {
    const { w, document: d, calls, data } = await fixture(t);
    const panel = d.querySelector('[data-saved-note-id="saved-1"]');
    assert.equal(panel.open, false);
    assert.equal(panel.querySelector("textarea").maxLength, 2000);
    const field = panel.querySelector("textarea");
    field.value = "Уточнить общежитие\nСпросить о сроках";
    field.dispatchEvent(new w.Event("input", { bubbles: true }));
    const select = panel.querySelector("select");
    select.value = "contacted";
    select.dispatchEvent(new w.Event("change", { bubbles: true }));
    assert.equal(calls.filter((call) => call.method === "PATCH").length, 0);
    assert.equal(w.JSGSavedNotes.hasUnsaved(), true);
    panel.querySelector("form").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    await tick();
    const write = calls.find((call) => call.method === "PATCH");
    assert.equal(write.path, "/api/saved-items/saved-1");
    assert.equal(write.headers["X-CSRF-Token"], "csrf-test");
    assert.deepEqual(write.body, { personalNote: field.value, progressStatus: "contacted", noteVersion: 0 });
    assert.equal(w.JSGSavedNotes.hasUnsaved(), false);
    assert.match(d.querySelector('[data-saved-note-id="saved-1"] .saved-notes-feedback').textContent, /Сохранено в аккаунте/);
    const fresh = await fixture(t, { savedItems: structuredClone(data.savedItems) });
    const reopened = fresh.document.querySelector('[data-saved-note-id="saved-1"]');
    assert.equal(reopened.open, false);
    assert.equal(reopened.querySelector("textarea").value, field.value);
    assert.equal(reopened.querySelector("select").value, "contacted");
    assert.match(reopened.querySelector("summary").textContent, /Связался/);
});

test("note drafts survive filtering and language changes, and clear safely on logout", async (t) => {
    const { w, document: d } = await fixture(t);
    const find = () => d.querySelector('[data-saved-note-id="saved-1"]');
    let field = find().querySelector("textarea");
    field.value = "My private draft";
    field.dispatchEvent(new w.Event("input", { bubbles: true }));
    const filter = d.getElementById("savedFilter");
    filter.value = "videos"; filter.dispatchEvent(new w.Event("change"));
    assert.equal(find(), null);
    filter.value = "all"; filter.dispatchEvent(new w.Event("change"));
    for (const lang of ["en", "jp", "ru"]) {
        w.testAccount.changeLanguage(lang); await tick();
        assert.equal(find().querySelector("textarea").value, "My private draft");
        if (lang !== "ru") assert.doesNotMatch(find().textContent, /[А-Яа-яЁё]/);
    }
    const event = new w.Event("beforeunload", { cancelable: true });
    w.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    w.confirm = () => false;
    d.getElementById("logoutBtn").click(); await tick();
    assert.ok(w.testAccount.state.user);
    w.confirm = () => true;
    d.getElementById("logoutBtn").click(); await tick();
    assert.equal(w.testAccount.state.user, null);
    assert.equal(w.JSGSavedNotes.hasUnsaved(), false);
    assert.equal(d.querySelectorAll(".saved-notes").length, 0);
});

test("notes handle failed requests and double submits without losing text", async (t) => {
    const { w, document: d, data } = await fixture(t);
    const originalFetch = w.fetch;
    let release, pending = 0;
    w.fetch = (path, options) => options?.method === "PATCH" ? (++pending, new Promise((resolve) => { release = resolve; })) : originalFetch(path, options);
    let panel = d.querySelector('[data-saved-note-id="saved-1"]');
    panel.querySelector("textarea").value = "Keep this draft";
    panel.querySelector("textarea").dispatchEvent(new w.Event("input"));
    const submit = () => panel.querySelector("form").dispatchEvent(new w.Event("submit", { cancelable: true }));
    submit(); submit();
    assert.equal(pending, 1);
    assert.equal(panel.querySelector("textarea").disabled, true);
    release({ ok: false, status: 503, json: async () => ({}) }); await tick();
    panel = d.querySelector('[data-saved-note-id="saved-1"]');
    assert.equal(panel.querySelector("textarea").value, "Keep this draft");
    assert.equal(panel.querySelector("textarea").disabled, false);
    assert.equal(panel.querySelector('[type="submit"]').disabled, false);
    assert.match(panel.querySelector('[role="alert"]').textContent, /Не удалось сохранить/);
    w.fetch = originalFetch;
    submit(); await tick();
    assert.equal(data.savedItems[0].personalNote, "Keep this draft");
});

test("a stale note prompts for a version, keeps the draft and requires explicit saving", async (t) => {
    const { w, document: d, data } = await fixture(t);
    let panel = d.querySelector('[data-saved-note-id="saved-1"]');
    const field = panel.querySelector("textarea");
    field.value = "My version"; field.dispatchEvent(new w.Event("input"));
    Object.assign(data.savedItems[0], { personalNote: "Other tab", progressStatus: "replied", noteVersion: 2 });
    panel.querySelector("form").dispatchEvent(new w.Event("submit", { cancelable: true })); await tick();
    panel = d.querySelector('[data-saved-note-id="saved-1"]');
    assert.equal(panel.querySelector("textarea").value, "My version");
    assert.equal(panel.querySelector('[type="submit"]').disabled, true);
    assert.match(panel.querySelector(".saved-notes-conflict").textContent, /Other tab/);
    panel.querySelector(".saved-notes-conflict button:last-child").click();
    assert.equal(data.savedItems[0].personalNote, "Other tab");
    assert.equal(panel.querySelector('[type="submit"]').disabled, false);
    panel.querySelector("form").dispatchEvent(new w.Event("submit", { cancelable: true })); await tick();
    assert.equal(data.savedItems[0].personalNote, "My version");
    assert.equal(data.savedItems[0].noteVersion, 3);
});

test("personal notes stay plain text, separate from catalogue notes, and searchable", async (t) => {
    const text = '<img src=x onerror=alert(1)>\n<script>attack()</script>';
    const { w, document: d } = await fixture(t, { savedItems: [{ id: "note-xss", itemType: "school", title: "Example", personalNote: text, metadata: { note: "Catalogue description" }, progressStatus: "chosen", noteVersion: 1 }] });
    const card = d.querySelector("#savedList article");
    assert.equal(card.querySelector("textarea").value, text);
    assert.equal(card.querySelector(".planner-saved-note").textContent, "Catalogue description");
    assert.equal(card.querySelectorAll("script, [onerror]").length, 0);
    const search = d.getElementById("savedSearch");
    search.value = "attack"; search.dispatchEvent(new w.Event("input"));
    assert.equal(d.querySelectorAll("#savedList article").length, 1);
    search.value = "missing"; search.dispatchEvent(new w.Event("input"));
    assert.equal(d.querySelectorAll("#savedList article").length, 0);
});

test("users can clear notes or discard a draft; videos do not offer contact statuses", async (t) => {
    const { w, document: d, data } = await fixture(t, { savedItems: [{ id: "video-note", itemType: "video", title: "Video", itemKey: "start", personalNote: "Old note", progressStatus: "exploring", noteVersion: 3, metadata: {} }] });
    const panel = d.querySelector(".saved-notes");
    assert.deepEqual([...panel.querySelectorAll("option")].map((option) => option.value), ["saved", "exploring", "chosen"]);
    const field = panel.querySelector("textarea");
    field.value = "Unsaved"; field.dispatchEvent(new w.Event("input"));
    panel.querySelector('button[type="button"]').click();
    assert.equal(field.value, "Old note");
    field.value = ""; field.dispatchEvent(new w.Event("input"));
    panel.querySelector("form").dispatchEvent(new w.Event("submit", { cancelable: true })); await tick();
    assert.equal(data.savedItems[0].personalNote, "");
    assert.equal(data.savedItems[0].noteVersion, 4);
});

async function fixture(t, { signedIn = true, empty = false, failLoad = false, savedItems, url = "https://guide.example/account.html" } = {}) {
    const dom = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true });
    const w = dom.window;
    t.after(() => w.close());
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
    w.eval(sources.join("\n;\n") + "\n;\n" + arrivalSources.join("\n;\n") + "\n;\n" + neighborhoodSources.join("\n;\n") + "\n;\n" + admissionSources.join("\n;\n") + "\nwindow.testAccount = { get state() { return accountState; }, get translations() { return translations; }, changeLanguage, renderAccount, loadAccountData, setPlannerView, exportPlannerEntries, requestedAccountContinuation };\n");
    await tick();
    assert.deepEqual(errors, []);
    return { w, document: w.document, calls, data, user, errors, retry: () => { failure = false; }, submit: async (id) => { w.document.getElementById(id).dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true })); await tick(); } };
}

test("older saved pages load once, preserve drafts on refresh and remain retryable on failure", async (t) => {
    const { w, document: d, data } = await fixture(t);
    const original = w.fetch;
    const first = structuredClone(data.savedItems);
    const older = { id: "older", title: "Older school", itemType: "school", metadata: {} };
    let release, pending = 0;
    w.testAccount.state.savedCursor = "older-cursor";
    w.testAccount.renderAccount();
    w.fetch = (path, options) => path.includes("?cursor=") ? (++pending, new Promise((resolve) => { release = resolve; })) : original(path, options);
    const button = d.getElementById("savedLoadMore");
    button.click(); button.click();
    assert.equal(pending, 1);
    assert.equal(button.disabled, true);
    release({ ok: false, status: 503, json: async () => ({}) }); await tick();
    assert.equal(w.testAccount.state.savedItems.length, first.length);
    assert.equal(w.testAccount.state.savedCursor, "older-cursor");
    assert.equal(button.disabled, false);
    button.click();
    release({ ok: true, status: 200, json: async () => ({ savedItems: [first[0], older], nextCursor: null }) }); await tick();
    assert.equal(w.testAccount.state.savedItems.length, first.length + 1);
    assert.equal(button.hidden, true);
    const field = d.querySelector('[data-saved-note-id="older"] textarea');
    field.value = "Keep my older-page draft"; field.dispatchEvent(new w.Event("input"));
    w.fetch = async (path, options) => {
        if (path === "/api/saved-items") return { ok: true, status: 200, json: async () => ({ savedItems: structuredClone(first), nextCursor: "older-cursor" }) };
        if (path.includes("?cursor=")) return { ok: true, status: 200, json: async () => ({ savedItems: [older], nextCursor: null }) };
        return original(path, options);
    };
    await w.testAccount.loadAccountData();
    assert.equal(d.querySelector('[data-saved-note-id="older"] textarea').value, "Keep my older-page draft");
    assert.equal(w.JSGSavedNotes.hasUnsaved(), true);
});

test("a saved-page response cannot restore private records after logout", async (t) => {
    const { w, document: d } = await fixture(t);
    const original = w.fetch;
    let release;
    w.fetch = (path, options) => path.includes("?cursor=") ? new Promise((resolve) => { release = resolve; }) : original(path, options);
    w.testAccount.state.savedCursor = "older";
    w.testAccount.renderAccount();
    d.getElementById("savedLoadMore").click();
    d.getElementById("logoutBtn").click(); await tick();
    release({ ok: true, status: 200, json: async () => ({ savedItems: [{ id: "private", title: "Private", metadata: {} }] }) }); await tick();
    assert.equal(w.testAccount.state.user, null);
    assert.equal(w.testAccount.state.savedItems.length, 0);
    assert.doesNotMatch(d.getElementById("savedList").textContent, /Private/);
});

test("saved work recalculates from inputs, keeps six own tasks and prefills a relocation goal without writes",async t=>{
    const ctx=await fixture(t,{url:"https://guide.example/account.html?route=work#overview"});const {w,document:d,calls}=ctx;
    const workPlan=w.JSGWorkBudget.normalize({city:"Kyoto",start:"2027-04",flight:100000,documents:50000,insurance:20000});
    const answers={goal:"work",city:"tokyo",workTarget:"ssw",workSector:"hotel",japanese:"n3",workPlan};
    const route={id:"saved-work",itemType:"route",itemKey:"personal:work",title:"Работа · Киото",metadata:{goal:"work",planKey:"work",answers,workBudget:{total:1,complete:true}}};
    w.testAccount.state.savedItems.push(route);w.testAccount.state.checklistItems.push(...w.JSGWorkPlan.tasks(answers,"ru").map((item,index)=>({...item,id:`work-task-${index}`})));
    const writes=()=>calls.filter(call=>call.method&&call.method!=="GET").length;const before=writes();w.JSGAccountRoute.render();
    const host=d.getElementById("accountRoute"),data=w.JSGWorkBudget.calculate(workPlan);
    assert.equal(host.dataset.routeKey,"personal:work");assert.match(host.querySelector(".account-destination-city").textContent,/Киото.*2027/);assert.equal(host.querySelectorAll("[data-route-task]").length,6);
    const housing=w.JSGAccountHousing.model(route,"ru",[]);assert.equal(housing.city,"Kyoto");assert.equal(housing.start,"2027-04");assert.equal(housing.work.months,3);
    assert.equal(w.JSGAccountRoute.routeTasks(route,w.testAccount.state.checklistItems).expected,6);
    host.querySelector('[data-route-focus="goal"]').click();const form=d.getElementById("planForm");assert.equal(form.elements.planType.value,"move");assert.equal(Number(form.elements.targetAmount.value),data.total);assert.equal(form.elements.targetDate.value,"2027-04-01");assert.equal(writes(),before);
    const original = JSON.stringify(route);
    for(const lang of ["en","jp","ru"]){
        w.testAccount.changeLanguage(lang);
        const expected = `${w.JSGWorkExplorer.pathLabel('ssw',lang)} · ${w.JSGGuideCatalog.cityLabel('Kyoto',lang)}`;
        assert.equal(host.querySelector('.account-destination-copy h3').textContent, expected);
        assert.ok([...d.querySelectorAll('#savedList .account-list-copy > strong')].some(el => el.textContent === expected));
        const search = d.getElementById('savedSearch');
        search.value = expected; search.dispatchEvent(new w.Event('input', {bubbles:true}));
        assert.equal(d.querySelectorAll('#savedList > article').length, 1);
        search.value = ''; search.dispatchEvent(new w.Event('input', {bubbles:true}));
        if (lang !== 'ru') assert.doesNotMatch(host.querySelector('.work-plan-summary').textContent,/[А-Яа-яЁё]/);
        assert.equal(JSON.stringify(route), original);
        assert.equal(writes(), before);
    }
    assert.equal(w.JSGAccountRoute.displayTitle({...route,itemKey:'custom-work',title:'Мой собственный заголовок'},'en'),'Мой собственный заголовок');
    assert.equal(w.JSGAccountRoute.displayTitle({...route,metadata:{...route.metadata,answers:{...answers,languagePath:'school'}}},'en'),route.title);
    answers.workPlan.flight=null;w.JSGAccountRoute.render();assert.equal(host.querySelector('[data-route-focus="goal"]'),null);assert.deepEqual(ctx.errors,[]);
});

test("saved trip recalculates from owned inputs, shows five tasks and creates only a prefilled travel savings form", async t=>{
    const ctx=await fixture(t,{url:"https://guide.example/account.html?route=travel#overview"});const {w,document:d,calls}=ctx;
    const tripPlan={version:1,city:"kyoto",routeId:"culture-kyoto-nara",days:7,month:"2027-04",start:"2027-04-05",end:"2027-04-11",travelers:2,country:"russia",origin:"moscow",arrival:"osaka",housing:"hostel",style:"standard",transport:"regional",reserve:30000,extra:0,funds:300000};
    const route={id:"saved-trip",itemType:"route",itemKey:"personal:travel",title:"Поездка",metadata:{goal:"travel",planKey:"travelCulture",tripBudget:{total:1,complete:true},answers:{goal:"travel",city:"tokyo",tripDays:3,budget:999,tripPlan}}};
    w.testAccount.state.savedItems.push(route);w.testAccount.state.checklistItems.push(...w.JSGTripPlan.tasks("ru").map((item,index)=>({...item,id:`trip-task-${index}`})));
    const writes=()=>calls.filter(call=>call.method&&call.method!=="GET").length;const before=writes();
    w.JSGAccountRoute.render();const host=d.getElementById("accountRoute");const result=w.JSGTripBudget.calculate(tripPlan);
    assert.equal(host.dataset.routeKey,"personal:travel");assert.match(host.querySelector(".account-destination-city").textContent,/2027/);assert.match(host.querySelector("h3").textContent,/Киото/);
    assert.match(host.querySelector(".trip-total").textContent,new RegExp(new Intl.NumberFormat("ru-RU").format(result.total).replace(/[\s\u00a0\u202f]/g,"\\s")));
    assert.equal(w.JSGAccountRoute.routeTasks(route,w.testAccount.state.checklistItems).expected,5);assert.equal(host.querySelectorAll("[data-route-task]").length,5);
    assert.equal(host.querySelector('[data-route-focus="edit"]').getAttribute("href"),"personal-route.html?saved=travel#result");
    host.querySelector('[data-route-focus="goal"]').click();assert.equal(d.getElementById("planForm").elements.planType.value,"travel");assert.equal(d.getElementById("planForm").elements.targetDate.value,"2027-04-05");assert.equal(Number(d.getElementById("planForm").elements.targetAmount.value),result.total);assert.equal(writes(),before);
    for(const lang of ["en","jp"]){w.testAccount.changeLanguage(lang);assert.doesNotMatch(host.querySelector(".trip-estimate").textContent,/[А-Яа-яЁё]/);}
    route.metadata.answers.tripPlan.start="bad";w.JSGAccountRoute.render();assert.equal(host.querySelector('[data-route-focus="goal"]'),null);assert.deepEqual(ctx.errors,[]);
});

test("account housing uses the saved city and duration without writes and sends editing to the existing route", async (t) => {
    const context=await fixture(t,{url:"https://guide.example/account.html#housing"});
    addPersonalRoute(context);
    const {w,document:d,calls}=context;
    const host=d.querySelector("#housingPreparation .housing-guide");
    // Select the saved route through the account's normal route picker.
    const select=d.querySelector('[data-housing-focus="route"]'); select.value="personal:study"; select.dispatchEvent(new w.Event("change"));
    const current=d.querySelector("#housingPreparation .housing-guide");
    assert.ok(current); assert.equal(current.querySelector("[data-housing-city]").value,"Kyoto");
    assert.equal(current.querySelector('[data-housing-input="months"]').value,"12");
    assert.equal(current.querySelector("[data-housing-apply]"),null);
    assert.ok([...current.querySelectorAll("a")].some(a=>a.getAttribute("href")==="personal-route.html?saved=study&edit=study#result"));
    assert.equal(calls.filter(call=>["POST","PATCH","DELETE"].includes(call.method)).length,0);
    w.testAccount.changeLanguage("en");
    assert.doesNotMatch(d.querySelector("#housingPreparation .housing-guide").textContent,/[А-Яа-яЁё]/);
});

test("housing preparation saves six steps once, advances and keeps independent route progress", async (t) => {
    const ctx=await fixture(t,{url:"https://guide.example/account.html#housing"});
    const {w,document:d,calls,data}=ctx;
    addPersonalRoute(ctx);
    let select=d.querySelector("#housingPreparation select");select.value="personal:study";select.dispatchEvent(new w.Event("change"));
    const host=d.getElementById("housingPreparation");
    assert.equal(d.getElementById("view-housing").hidden,false);
    assert.match(host.textContent,/Kyoto/);
    assert.match(host.querySelector("a").href,/saved=study&edit=study#result$/);
    assert.equal(host.querySelector("details[data-housing-all]").open,false);
    assert.equal(calls.filter(x=>x.method==="POST"&&x.path.includes("checklist")).length,0);
    host.querySelector('[data-housing-focus="add"]').click();await tick();
    assert.equal(data.checklistItems.filter(x=>x.category==="housing").length,6);
    let input=host.querySelector('[data-housing-focus="next"]');input.checked=true;input.dispatchEvent(new w.Event("change"));await tick();
    assert.equal(host.querySelector("progress").value,1);
    assert.equal(data.checklistItems.filter(x=>x.category==="housing"&&x.completed).length,1);
    w.testAccount.renderAccount();
    assert.equal(host.querySelector("progress").value,1);
    assert.equal(host.querySelector('[data-housing-focus="add"]'),null);
    const travel={id:"route-travel",itemType:"route",itemKey:"personal:travel",title:"Osaka trip",metadata:{goal:"travel",answers:{city:"Osaka",targetDate:"2028-04"}}};
    w.testAccount.state.savedItems.push(travel);w.testAccount.renderAccount();
    select=host.querySelector("select");select.value="personal:travel";select.dispatchEvent(new w.Event("change"));
    assert.equal(host.querySelector("progress").value,0);
    assert.match(host.textContent,/Сравнить варианты проживания/);
    assert.doesNotMatch(host.textContent,/муниципалитете/);
    host.querySelector('[data-housing-focus="add"]').click();await tick();
    assert.equal(data.checklistItems.filter(x=>x.category==="housing").length,12);
    select=host.querySelector("select");select.value="personal:study";select.dispatchEvent(new w.Event("change"));
    assert.equal(host.querySelector("progress").value,1);
    assert.equal(calls.filter(x=>x.method==="POST"&&x.path==="/api/checklist-items/import").length,2);
});

test("housing guide translates, renders untrusted values as text, and recovers from save failures", async (t) => {
    const ctx=await fixture(t);const {w,document:d,data}=ctx;
    const route=addPersonalRoute(ctx);route.title='<img src=x onerror=alert(1)>';
    route.metadata.answers.studyPlan.rent=null;
    w.testAccount.renderAccount();
    const host=d.getElementById("housingPreparation");
    const select=host.querySelector("select");select.value="personal:study";select.dispatchEvent(new w.Event("change"));
    assert.equal(host.querySelectorAll("img").length,1);
    assert.equal(host.querySelector("img").getAttribute("src"),"assets/images/travel/kyoto-card.webp");
    assert.equal(host.querySelector("[onerror],script"),null);
    assert.match(host.querySelector("select").textContent,/<img src=x onerror=alert\(1\)>/);
    for(const language of ["en","jp"]){w.testAccount.changeLanguage(language);await tick();assert.doesNotMatch(host.textContent,/[А-Яа-яЁё]/);}
    const original=w.fetch;
    w.fetch=async(path,options)=>path==="/api/checklist-items/import"?{ok:false,status:503,json:async()=>({error:{code:"INTERNAL_ERROR"}})}:original(path,options);
    host.querySelector('[data-housing-focus="add"]').click();await tick();
    assert.equal(host.querySelector("progress").value,0);
    assert.equal(data.checklistItems.filter(x=>x.category==="housing").length,0);
    assert.equal(host.querySelector('[data-housing-focus="add"]').disabled,false);
    w.fetch=original;host.querySelector('[data-housing-focus="add"]').click();await tick();
    assert.equal(data.checklistItems.filter(x=>x.category==="housing").length,6);
    w.fetch=async(path,options)=>options?.method==="PATCH"?{ok:false,status:503,json:async()=>({error:{code:"INTERNAL_ERROR"}})}:original(path,options);
    const check=host.querySelector('[data-housing-focus="next"]');check.checked=true;check.dispatchEvent(new w.Event("change"));await tick();
    assert.equal(host.querySelector("progress").value,0);
    assert.equal(host.querySelector('[data-housing-focus="next"]').checked,false);
    assert.equal(host.querySelector('[data-housing-focus="next"]').disabled,false);
});

test("login continuation only accepts the fixed local route, never arbitrary redirect URLs", async (t) => {
    const {w}=await fixture(t,{signedIn:false,url:"https://guide.example/account.html?continue=route"});
    assert.equal(w.testAccount.requestedAccountContinuation(),"personal-route.html#result");
    w.history.replaceState(null,"","?continue=trip");
    assert.equal(w.testAccount.requestedAccountContinuation(),"travel.html#tripBudgetCalculator");
    for (const value of ["https://external.example", "//external.example", "javascript:alert(1)", "route/../../", "__proto__", "constructor", ""]) {
        w.history.replaceState(null,"",`?continue=${encodeURIComponent(value)}`);
        assert.equal(w.testAccount.requestedAccountContinuation(),null);
    }
});

test("account opens the just-saved route and preserves a later manual choice", async (t) => {
    const {w,document:d,calls}=await fixture(t,{url:"https://guide.example/account.html?route=travel#overview"});
    w.testAccount.state.savedItems.push(...["study","work","travel"].map(goal=>({id:`route-${goal}`,itemType:"route",itemKey:`personal:${goal}`,title:goal,metadata:{goal,answers:{goal,city:goal==="travel"?"kyoto":"osaka",tripDays:7,budget:200000,targetDate:"2027-04"}}})));
    w.testAccount.renderAccount();
    assert.equal(d.getElementById("accountRoute").dataset.routeKey,"personal:travel");
    const picker=d.querySelector('[data-route-focus="select"]');
    picker.value="personal:work"; picker.dispatchEvent(new w.Event("change"));
    w.testAccount.changeLanguage("en");
    assert.equal(d.getElementById("accountRoute").dataset.routeKey,"personal:work");
    assert.equal(calls.filter(c=>["POST","PATCH","DELETE"].includes(c.method)).length,0);
});

test("older preparation links open tasks instead of silently falling back to overview", async (t) => {
    const {document:d,w}=await fixture(t,{url:"https://guide.example/account.html#preparation"});
    assert.equal(d.getElementById("view-tasks").hidden,false);
    assert.equal(w.location.hash,"#tasks");
});

test("account markup has unique IDs, labelled controls and valid assets", async (t) => {
    const { document: d, w } = await fixture(t);
    const ids = [...d.querySelectorAll("[id]")].map((node) => node.id);
    assert.equal(ids.length, new Set(ids).size);
    for (const input of d.querySelectorAll("input,select")) assert.ok(input.closest("label") || input.getAttribute("aria-label") || input.name === "email" || input.name === "password", `Unlabelled ${input.id || input.name}`);
    for (const node of d.querySelectorAll("[data-i18n]")) for (const language of ["ru", "en", "jp"]) assert.ok(w.testAccount.translations[language][node.dataset.i18n], `${language}: ${node.dataset.i18n}`);
    for (const script of d.querySelectorAll("script[src]")) {
        const path = script.getAttribute("src").split("?")[0].replace(/^\/react-assets\//, 'dist/client/');
        await readFile(new URL(`../${path}`, import.meta.url));
    }
});
test("authenticated account shows overview and switches accessible sections", async (t) => {
    const { document: d } = await fixture(t);
    assert.equal(d.getElementById("accountAuth").hidden, true);
    assert.equal(d.getElementById("accountGuestIntro").hidden, true);
    assert.equal(d.getElementById("accountDashboard").hidden, false);
    assert.equal(d.getElementById("goalProgressBar").value, 25);
    assert.match(d.getElementById("plannerViewDescription").textContent, /ближайший шаг/);
    assert.equal(d.getElementById("accountUserName").textContent, "Аня");
    d.querySelector('[data-view="budget"]').click();
    assert.equal(d.getElementById("view-overview").hidden, true);
    assert.equal(d.getElementById("view-budget").hidden, false);
    assert.equal(d.querySelector('[aria-current="page"][data-view]').dataset.view, "budget");
});

test("account visuals reflect real savings and expense entries without creating financial operations", async (t) => {
    const {w, document: d, calls} = await fixture(t);
    const ring = d.getElementById("goalProgressRing"), bar = d.getElementById("spendingVisualBar");
    assert.equal(ring.hidden, false);
    assert.equal(ring.style.getPropertyValue("--goal-progress"), "25%");
    assert.equal(ring.getAttribute("aria-hidden"), "true");
    assert.equal(d.getElementById("goalProgressBar").value, 25);
    assert.equal(bar.hidden, false);
    assert.equal(bar.children.length, 1);
    assert.equal(Number(bar.firstElementChild.style.flexGrow), 35000);
    const state = w.testAccount.state;
    state.entries.push({id:"another-expense",entryType:"expense",amount:5000,category:"<script>expense</script>",note:"",occurredOn:"2026-09-03"});
    w.testAccount.renderAccount();
    assert.equal([...bar.children].reduce((sum, child) => sum + Number(child.style.flexGrow), 0), 40000);
    assert.equal(d.querySelectorAll("#expenseBreakdown script").length, 0);
    assert.match(d.getElementById("expenseBreakdown").textContent, /<script>expense<\/script>/);
    assert.equal(d.getElementById("summarySaved").textContent.replace(/\D/g,""), "200000");
    const plan = state.plans.find(plan => plan.id === state.selectedPlanId);
    plan.savedTotal = 900000; w.testAccount.renderAccount();
    assert.equal(ring.style.getPropertyValue("--goal-progress"), "100%");
    plan.targetAmount = 0; w.testAccount.renderAccount();
    assert.equal(ring.hidden, true);
    state.entries = []; w.testAccount.renderAccount();
    assert.equal(bar.hidden, true); assert.equal(bar.children.length, 0);
    assert.equal(d.getElementById("spendingEmpty").hidden, false);
    assert.equal(calls.filter(call => ["POST","PATCH","DELETE"].includes(call.method)).length, 0);
});

test("destination images and step markers are scoped, localized and use only local trusted assets", async (t) => {
    const ctx = await fixture(t), {w, document:d, calls} = ctx;
    const route = addPersonalRoute(ctx);
    const hub = d.getElementById("accountRoute");
    assert.equal(hub.querySelector(".account-city-image").getAttribute("src"), "assets/images/travel/kyoto-card.webp");
    assert.equal(hub.querySelectorAll('.account-step-rail [data-state="done"]').length, 1);
    assert.equal(hub.querySelector('.account-step-rail [data-state="next"]').textContent, "02");
    assert.equal(hub.querySelectorAll(".account-step-rail > span").length, 6);
    const housingSelect = d.querySelector('[data-housing-focus="route"]');
    housingSelect.value = "personal:study"; housingSelect.dispatchEvent(new w.Event("change"));
    assert.equal(d.querySelector(".housing-city-image").getAttribute("src"), "assets/images/travel/kyoto-card.webp");
    assert.equal(d.querySelectorAll('#housingPreparation .account-step-rail [data-state="done"]').length, 0);
    for (const lang of ["en","jp","ru"]) {
        w.testAccount.changeLanguage(lang);
        assert.equal(hub.querySelector(".account-city-image").alt, "");
        const month = new w.Intl.DateTimeFormat({ru:"ru-RU",en:"en-US",jp:"ja-JP"}[lang], {year:"numeric",month:"long"}).format(new w.Date("2028-04-01T12:00:00"));
        assert.equal(hub.querySelector(".account-destination-city").textContent, `${{ru:"Киото",en:"Kyoto",jp:"京都"}[lang]} · ${month}`);
        assert.equal(hub.querySelectorAll('.account-step-rail [data-state="done"]').length, 1);
        assert.equal(d.querySelector('#overviewSaved img').getAttribute('src'), 'assets/images/travel/kyoto-card.webp');
    }
    for (const input of [null, {}, "../tokyo", "https://example.com/tracker", '<img src=x onerror=alert(1)>', "Tokyo / Kyoto"]) {
        assert.equal(w.JSGAccountVisuals.cityImage(input), null);
    }
    route.metadata.answers.studyPlan.city = "Tokyo"; w.testAccount.renderAccount();
    assert.equal(hub.querySelector(".account-city-image").getAttribute("src"), "assets/images/travel/tokyo-card.webp");
    const missing = w.testAccount.state.checklistItems.findIndex(task => task.id === "route-task-1");
    w.testAccount.state.checklistItems.splice(missing,1); w.testAccount.renderAccount();
    assert.equal(hub.querySelectorAll('.account-step-rail [data-state="done"]').length,1);
    assert.equal(hub.querySelector('.account-step-rail [data-state="next"]').textContent,"03");
    for (const img of d.querySelectorAll("#accountDashboard img")) {
        assert.match(img.getAttribute("src"), /^assets\/images\//);
        await readFile(new URL(`../${img.getAttribute("src")}`, import.meta.url));
        assert.equal(img.alt, ""); assert.equal(img.hasAttribute("onerror"), false);
    }
    assert.equal(calls.filter(call => ["POST","PATCH","DELETE"].includes(call.method)).length, 0);
    assert.deepEqual(ctx.errors, []);
});

test("saved videos have a dedicated filter and reopen the right FAQ safely", async (t) => {
    const { w, document: d, data } = await fixture(t);
    data.savedItems.push({ id: "video-save", itemType: "video", itemKey: "student-budget", title: "Расходы студента", metadata: { url: "javascript:alert(1)", note: "Видео Max in Japan" } });
    w.testAccount.state.savedItems = data.savedItems;
    w.testAccount.renderAccount();
    d.getElementById("savedFilter").value = "videos";
    d.getElementById("savedFilter").dispatchEvent(new w.Event("change"));
    assert.equal(d.querySelectorAll("#savedList article").length, 1);
    assert.match(d.querySelector("#savedList a").href, /videos\.html#student-budget$/);
    assert.equal(d.querySelector("#savedList .planner-saved-actions a").textContent, "Открыть видео →");
    assert.equal(d.querySelector("#savedList .planner-saved-media").getAttribute("aria-label"), "Открыть: Расходы студента");
});
test("personal routes reopen the selected account record instead of the travel catalogue", async (t) => {
    const { w, document: d, data } = await fixture(t);
    data.savedItems = [{ id: "route-save", itemType: "route", itemKey: "personal:study", title: "Мой маршрут", metadata: { url: "personal-route.html#result" } }];
    w.testAccount.state.savedItems = data.savedItems;
    w.testAccount.renderAccount();
    assert.equal(d.querySelector("#savedList a").getAttribute("href"), "personal-route.html?saved=study#result");
    assert.equal(d.querySelector("#savedList a").hasAttribute("target"), false);
});

test("guest can switch auth tabs, request recovery and register", async (t) => {
    const { document: d, submit, calls } = await fixture(t, { signedIn: false });
    assert.equal(d.getElementById("accountAuth").hidden, false);
    assert.equal(d.getElementById("registerForm").hidden, true);
    d.getElementById("registerTab").click();
    assert.equal(d.getElementById("loginForm").hidden, true);
    const form = d.getElementById("registerForm");
    form.elements.displayName.value = "Новый студент";
    form.elements.email.value = "new@example.com";
    form.elements.password.value = "a-long-unique-password";
    await submit("registerForm");
    assert.equal(d.getElementById("verificationResendForm").hidden, false);
    assert.ok(calls.some((call) => call.path === "/api/auth/register" && call.body.language === "ru"));
    d.getElementById("cancelVerificationResendBtn").click();
    d.getElementById("loginTab").click();
    d.getElementById("forgotPasswordBtn").click();
    assert.equal(d.getElementById("passwordResetRequestForm").hidden, false);
    await submit("passwordResetRequestForm");
    assert.equal(d.getElementById("accountAuthGrid").hidden, false);
});
test("password reset link still opens the reset flow", async (t) => {
    const { document: d, submit, calls } = await fixture(t, { signedIn: false, url: "https://guide.example/account.html?reset=1" });
    assert.equal(d.getElementById("passwordResetForm").hidden, false);
    const form = d.getElementById("passwordResetForm");
    form.elements.password.value = form.elements.passwordConfirm.value = "a-new-long-password";
    await submit("passwordResetForm");
    assert.ok(calls.some((call) => call.path === "/api/auth/password-reset/complete"));
    assert.equal(d.getElementById("accountAuthGrid").hidden, false);
});
test("new accounts have useful empty states and can create a plan", async (t) => {
    const { document: d, submit, data } = await fixture(t, { empty: true });
    assert.equal(d.getElementById("plannerOnboarding").hidden, false);
    assert.equal(d.getElementById("entryForm").elements.amount.disabled, true);
    d.getElementById("newPlanBtn").click();
    assert.equal(d.getElementById("planDialog").open, true);
    const form = d.getElementById("planForm");
    form.elements.name.value = "Моя Япония";
    form.elements.targetAmount.value = "100000";
    await submit("planForm");
    assert.equal(data.plans.length, 1);
    assert.equal(d.getElementById("planDialog").open, false);
    assert.equal(d.getElementById("entryForm").elements.amount.disabled, false);
});
test("quick saving, filters, CSV selection and currency locking work", async (t) => {
    const { document: d, w, calls, submit } = await fixture(t);
    d.querySelector("[data-add-entry]").click();
    assert.equal(d.getElementById("entryForm").elements.entryType.value, "saving");
    d.getElementById("entryForm").elements.amount.value = "500";
    await submit("entryForm");
    const write = calls.find((call) => call.path.endsWith("/entries") && call.method === "POST");
    assert.equal(write.body.entryType, "saving");
    assert.equal(write.headers["X-CSRF-Token"], "csrf-test");
    d.getElementById("entryFilter").value = "expense";
    d.getElementById("entryFilter").dispatchEvent(new w.Event("change"));
    assert.equal(d.querySelectorAll("#entriesList article").length, 1);
    d.querySelector("[data-edit-plan]").click();
    assert.equal(d.getElementById("planForm").elements.currency.disabled, true);
    d.getElementById("cancelPlanBtn").click();
    const select = d.getElementById("planSelect");
    select.value = "plan-2";
    select.dispatchEvent(new w.Event("change"));
    await tick();
    assert.equal(d.querySelectorAll("#entriesList article").length, 0);
    assert.equal(d.getElementById("exportEntriesBtn").disabled, true);
    assert.match(d.getElementById("budgetPlanCaption").textContent, /USD/);
});
test("history hides unused controls only for an empty budget and restores them after the first entry", async (t) => {
    const { document: d, w, submit } = await fixture(t);
    const toolbar = d.getElementById("entriesToolbar"), exportButton = d.getElementById("exportEntriesBtn"), count = d.getElementById("entryCount");
    const search = d.getElementById("entrySearch");
    search.value = "no matching category";
    search.dispatchEvent(new w.Event("input"));
    assert.equal(d.querySelectorAll("#entriesList article").length, 0);
    assert.equal(toolbar.hidden, false);
    assert.equal(exportButton.hidden, false);
    assert.equal(exportButton.disabled, true);
    assert.equal(count.hidden, false);

    const select = d.getElementById("planSelect");
    select.value = "plan-2";
    select.dispatchEvent(new w.Event("change"));
    await tick();
    for (const language of ["ru", "en", "jp"]) {
        w.testAccount.changeLanguage(language);
        assert.equal(toolbar.hidden, true);
        assert.equal(exportButton.hidden, true);
        assert.equal(count.hidden, true);
        assert.equal(d.getElementById("entriesEmpty").hidden, false);
    }
    search.value = "";
    search.dispatchEvent(new w.Event("input"));
    const form = d.getElementById("entryForm");
    form.elements.amount.value = "50";
    form.elements.category.value = "Transport";
    await submit("entryForm");
    assert.equal(toolbar.hidden, false);
    assert.equal(exportButton.hidden, false);
    assert.equal(exportButton.disabled, false);
    assert.equal(count.hidden, false);
    assert.equal(d.getElementById("entriesEmpty").hidden, true);
    assert.equal(d.querySelectorAll("#entriesList article").length, 1);
});

test("saved links and preparation buttons share the same control styling in every language", async (t) => {
    const { document: d, w } = await fixture(t);
    for (const language of ["ru", "en", "jp"]) {
        w.testAccount.changeLanguage(language);
        for (const actions of d.querySelectorAll(".planner-saved-actions")) {
            assert.equal(actions.querySelector("a").className, "planner-saved-action");
            assert.equal(actions.querySelector("button").className, "planner-saved-action");
            assert.equal(actions.querySelector("button").type, "button");
            assert.ok(actions.querySelector("a").getAttribute("href"));
        }
    }
});

test("starter tasks are additive and keep completed or edited steps", async (t) => {
    const { document: d, data, w, submit } = await fixture(t, { empty: true });
    d.getElementById("addStarterBtn").click();
    await tick();
    assert.equal(data.checklistItems.length, 5);
    d.querySelector("#checklistList .account-check-toggle").click();
    await tick();
    assert.equal(data.checklistItems.filter((task) => task.completed).length, 1);
    d.getElementById("addStarterBtn").click();
    await tick();
    assert.equal(data.checklistItems.length, 5);
    d.querySelector("#checklistList .planner-task-actions button").click();
    const form = d.getElementById("taskEditForm");
    form.elements.title.value = "Моя задача";
    form.elements.dueDate.value = "2027-04-01";
    await submit("taskEditForm");
    assert.ok(data.checklistItems.some((task) => task.title === "Моя задача" && task.dueDate === "2027-04-01"));
    assert.equal(d.getElementById("taskDialog").open, false);
    d.getElementById("taskFilter").value = "done";
    d.getElementById("taskFilter").dispatchEvent(new w.Event("change"));
    assert.equal(d.querySelectorAll("#checklistList article").length, 1);
});
test("saved items render as safe text, filter, open and become tasks", async (t) => {
    const { document: d, w, data } = await fixture(t);
    assert.equal(d.querySelectorAll("#savedList script, #savedList [onerror]").length, 0);
    assert.equal(d.querySelectorAll("#savedList img").length, 1);
    assert.equal(d.querySelector("#savedList img").getAttribute("src"), "assets/images/travel/kyoto-card.webp");
    assert.match(d.querySelectorAll("#savedList article")[1].textContent, /<img src=x onerror=alert\(1\)>/);
    assert.equal(d.querySelectorAll('#savedList a[href^="javascript:"]').length, 0);
    assert.equal(d.querySelector('#savedList a[href="https://school.example/"]').rel, "noopener noreferrer");
    d.getElementById("savedFilter").value = "schools";
    d.getElementById("savedFilter").dispatchEvent(new w.Event("change"));
    assert.equal(d.querySelectorAll("#savedList article").length, 1);
    d.querySelector("#savedList .planner-saved-actions button").click();
    await tick();
    assert.ok(data.checklistItems.some((task) => task.itemKey === "saved-saved-1"));
    d.querySelector("#savedList .planner-saved-actions button").click();
    await tick();
    assert.equal(data.checklistItems.filter((task) => task.itemKey === "saved-saved-1").length, 1);
});
test("load failure offers retry without showing fake empty data", async (t) => {
    const { document: d, retry } = await fixture(t, { failLoad: true });
    assert.equal(d.getElementById("accountDashboard").hidden, true);
    assert.equal(d.getElementById("accountLoadError").hidden, false);
    retry();
    d.getElementById("retryAccountBtn").click();
    await tick();
    assert.equal(d.getElementById("accountDashboard").hidden, false);
});
test("long profile text and all planner views survive language changes without losing records", async (t) => {
    const { document: d, w, user, data, errors } = await fixture(t);
    user.displayName = "ОченьДлинноеИмя".repeat(4);
    user.email = "long-address-for-layout-checking@example.com";
    w.testAccount.state.user = user;
    w.testAccount.renderAccount();
    for (const language of ["ru", "en", "jp"]) {
        w.testAccount.changeLanguage(language);
        for (const button of d.querySelectorAll("[data-view]")) {
            button.click();
            assert.equal(d.getElementById(`view-${button.dataset.view}`).hidden, false);
            assert.ok(d.getElementById("plannerViewTitle").textContent.trim());
        }
        assert.equal(d.getElementById("accountUserName").textContent, user.displayName);
        assert.equal(w.testAccount.state.plans.length, data.plans.length);
        assert.equal(w.testAccount.state.savedItems.length, data.savedItems.length);
    }
    assert.deepEqual(errors, []);
});

test("language, theme, profile saving and logout preserve the account flow", async (t) => {
    const { document: d, w, user, submit } = await fixture(t);
    d.querySelector('[data-lang="en"]').click();
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(d.getElementById("plannerViewTitle").textContent, "My plan");
    d.querySelector(".theme-toggle").click();
    assert.equal(d.documentElement.dataset.theme, "dark");
    const form = d.getElementById("profileForm");
    form.elements.displayName.value = "Анна";
    await submit("profileForm");
    assert.equal(user.displayName, "Анна");
    assert.equal(d.getElementById("accountUserName").textContent, "Анна");
    d.getElementById("logoutBtn").click();
    await tick();
    assert.equal(d.getElementById("accountDashboard").hidden, true);
    assert.equal(d.getElementById("accountAuth").hidden, false);
    assert.equal(w.testAccount.state.csrfToken, "");
    assert.equal(w.testAccount.state.entries.length, 0);
});

function addPersonalRoute(context, { missing = false } = {}) {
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

test("savings overview omits zero-target clutter without hiding existing savings", async (t) => {
    const { w, document: d, calls } = await fixture(t);
    const plan = w.testAccount.state.plans[0];
    for (const lang of ["ru", "en", "jp"]) {
        w.testAccount.changeLanguage(lang);
        plan.targetAmount = 0;
        plan.savedTotal = 0;
        w.testAccount.renderAccount();
        assert.equal(d.getElementById("plannerOnboarding").hidden, false);
        for (const id of ["overviewSavingsAmount", "overviewGoalStatus", "overviewSavingsDetails", "overviewAddSaving"]) assert.equal(d.getElementById(id).hidden, true, id);
        plan.savedTotal = 25000;
        w.testAccount.renderAccount();
        assert.equal(d.getElementById("overviewSavingsAmount").hidden, false);
        assert.equal(d.getElementById("overviewAddSaving").hidden, false);
        assert.equal(d.getElementById("overviewGoalStatus").hidden, true);
        assert.match(d.getElementById("summarySaved").textContent.replace(/\D/g, ""), /25000/);
        plan.targetAmount = 100000;
        w.testAccount.renderAccount();
        assert.equal(d.getElementById("plannerOnboarding").hidden, true);
        assert.equal(d.getElementById("overviewGoalStatus").hidden, false);
        assert.equal(d.getElementById("overviewSavingsDetails").hidden, false);
    }
    assert.equal(calls.filter(c => ["POST", "PATCH", "DELETE"].includes(c.method)).length, 0);
});

test("saved notes remain accessible in a disclosure and a single item retains its actions", async (t) => {
    const { w, document: d, calls } = await fixture(t);
    w.testAccount.state.savedItems = [{ id: "only-route", itemType: "route", itemKey: "personal:study", title: "Kyoto course", metadata: { note: "<img src=x onerror=alert(1)> Conditions", goal: "study", answers: { studyPlan: { city: "Kyoto" } } } }];
    for (const lang of ["ru", "en", "jp"]) {
        w.testAccount.changeLanguage(lang);
        w.testAccount.renderAccount();
        const item = d.querySelector("#savedList .account-list-item");
        assert.equal(d.querySelectorAll("#savedList .account-list-item").length, 1);
        assert.equal(item.querySelector("details").open, false);
        assert.ok(item.querySelector("details > summary").textContent.length > 3);
        assert.match(item.querySelector("details p").textContent, /<img/);
        assert.equal(item.querySelector("details img"), null);
        assert.match(item.querySelector(".planner-saved-actions a").href, /personal-route\.html\?saved=study#result$/);
        assert.equal(item.querySelectorAll(".planner-saved-actions > button").length, 1);
        assert.equal(item.querySelectorAll(":scope > .account-icon-button").length, 1);
        assert.ok(item.querySelector(".saved-notes form"));
    }
    assert.equal(calls.filter(c => ["POST", "PATCH", "DELETE"].includes(c.method)).length, 0);
});

test("interactive milestones use the selected budget and never write money records", async (t) => {
    const {w,document:d,calls}=await fixture(t);
    assert.equal(d.getElementById("overviewTaskPercent").textContent,"50%");
    const button=d.querySelector('[data-savings-milestone="50"]'); button.focus(); button.click();
    assert.equal(button.getAttribute("aria-pressed"),"true");
    assert.match(d.getElementById("savingsMilestoneHint").textContent.replace(/\s/g,""),/200000/);
    assert.equal(d.activeElement,button);
    for(const language of ["en","jp","ru"]) {
        w.testAccount.changeLanguage(language);
        assert.equal(button.getAttribute("aria-pressed"),"true");
        assert.equal(d.querySelectorAll('[data-savings-milestone][aria-pressed="true"]').length,1);
    }
    w.testAccount.state.plans[0].savedTotal=900000; w.testAccount.renderAccount();
    assert.match(d.getElementById("savingsMilestoneHint").textContent,/достигнута/);
    assert.equal(d.querySelectorAll('[data-savings-milestone][data-reached="true"]').length,4);
    w.testAccount.state.plans[0].targetAmount=0; w.testAccount.renderAccount();
    assert.equal(d.getElementById("overviewGoalStatus").hidden,true);
    assert.equal(d.getElementById("savingsMilestoneHint").textContent,"");
    assert.equal(calls.filter(c=>["POST","PATCH","DELETE"].includes(c.method)).length,0);
});

test("saved display is a local view preference and image links preserve destinations", async (t) => {
    const {w,document:d,calls}=await fixture(t);
    const cardButton=d.querySelector('[data-saved-display="cards"]'); cardButton.click();
    assert.equal(cardButton.getAttribute("aria-pressed"),"true");
    assert.equal(d.getElementById("savedList").dataset.display,"cards");
    for(const language of ["en","jp","ru"]) {
        w.testAccount.changeLanguage(language); w.testAccount.renderAccount();
        assert.equal(d.getElementById("savedList").dataset.display,"cards");
        for(const item of d.querySelectorAll("#savedList .account-list-item")) {
            const media=item.querySelector(".planner-saved-media"), action=item.querySelector(".planner-saved-actions a");
            assert.equal(media.href,action.href); assert.equal(media.target,action.target);
            assert.ok(media.getAttribute("aria-label")); assert.doesNotMatch(media.href,/javascript:/);
        }
    }
    d.querySelector('[data-saved-display="list"]').click();
    assert.equal(d.getElementById("savedList").dataset.display,"list");
    assert.equal(calls.filter(c=>["POST","PATCH","DELETE"].includes(c.method)).length,0);
});

test("stage previews switch destination imagery without changing the saved journey or costs", async (t) => {
    const ctx=await fixture(t), route=addPersonalRoute(ctx), {w,document:d,calls}=ctx;
    route.metadata.answers.careerPlan={enabled:true,workTarget:"ssw",workSector:"accommodation",city:"osaka"};
    w.testAccount.renderAccount();
    const before=JSON.stringify(w.testAccount.state);
    const total=d.querySelector('#accountRoute [data-fact="total"]').textContent;
    let button=d.querySelector('[data-stage-type="work"] button'); button.focus(); button.click();
    assert.equal(button.getAttribute("aria-pressed"),"true");
    assert.equal(d.activeElement,button);
    assert.match(d.querySelector('#accountStagePreview img').src,/osaka-card/);
    assert.match(d.querySelector('.account-stage-note').textContent,/не трудоустройство/);
    assert.equal(d.querySelector('#accountRoute [data-fact="total"]').textContent,total);
    for(const language of ["en","jp","ru"]) {
        w.testAccount.changeLanguage(language);
        button=d.querySelector('[data-stage-type="work"] button');
        assert.equal(button.getAttribute("aria-pressed"),"true");
        assert.match(d.querySelector('#accountStagePreview img').src,/osaka-card/);
        assert.equal(d.querySelectorAll('.account-stage-button[aria-pressed="true"]').length,1);
    }
    d.querySelector('[data-stage-type="language"] button').click();
    assert.match(d.querySelector('#accountStagePreview img').src,/kyoto-card/);
    assert.equal(JSON.stringify(w.testAccount.state),before);
    assert.equal(calls.filter(c=>["POST","PATCH","DELETE"].includes(c.method)).length,0);
});

test("helper workspace prioritizes saves, reveals secondary tools and preserves owned data", async t => {
    const ctx = await fixture(t); const {w,document:d,calls,data} = ctx;
    addPersonalRoute(ctx);
    const before = JSON.stringify(data);
    assert.equal(d.querySelectorAll('.planner-sidebar > .planner-nav > [data-view]').length, 7);
    assert.equal(d.querySelector('#view-overview .planner-goal-card'), null);
    assert.ok(d.querySelector('#view-budget .planner-goal-card'));
    assert.equal(d.querySelector('#plannerMore').open, false);
    w.testAccount.setPlannerView('housing'); assert.equal(d.querySelector('#plannerMore').open, true);
    d.querySelector('[data-view="saved"]').click(); assert.equal(d.querySelector('#plannerMore').open, false);
    assert.equal(d.querySelector('#view-saved').hidden, false);
    for (const lang of ['ru','en','jp']) {
        w.testAccount.changeLanguage(lang);
        const preview = d.querySelector('#overviewSaved');
        assert.equal(preview.children.length, 2); // No duplicate of the personal route.
        assert.equal(preview.querySelector('a').getAttribute('href'), 'https://school.example/');
        assert.equal(preview.querySelectorAll('[onerror], script').length, 0);
        assert.ok([...preview.querySelectorAll('a')].every(a => !a.href.startsWith('javascript:')));
        for (const key of ['moreTools','recentSaved','saveFirstHint']) assert.ok(w.testAccount.translations[lang][key]);
    }
    w.testAccount.state.checklistItems = []; w.testAccount.renderAccount();
    const composer = d.getElementById('taskComposer'); assert.equal(composer.open, false);
    d.getElementById('overviewQuickTask').click();
    assert.equal(composer.open, true); assert.equal(d.activeElement.id, 'checklistTitleInput');
    assert.equal(d.getElementById('view-tasks').hidden, false);
    assert.equal(JSON.stringify(data), before);
    assert.equal(calls.filter(c => ['POST','PATCH','DELETE'].includes(c.method)).length, 0);
    assert.deepEqual(ctx.errors, []);
});

test("helper empty state has no pointless saved filters and restores them when items exist", async t => {
    const {w,document:d} = await fixture(t, {empty:true});
    assert.equal(d.getElementById('overviewSavedEmpty').hidden, false);
    assert.equal(d.getElementById('savedToolbar').hidden, true);
    assert.equal(d.querySelector('.planner-display-switch').hidden, true);
    const items = Array.from({length:5}, (_,i)=>({id:`save-${i}`,itemType:'video',itemKey:`video-${i}`,title:`Video ${i}`,metadata:{}}));
    w.testAccount.state.savedItems = items; w.testAccount.renderAccount();
    assert.equal(d.getElementById('overviewSaved').children.length, 3);
    assert.equal(d.getElementById('overviewSaved').querySelector('a').getAttribute('href'), 'videos.html#video-0');
    assert.equal(d.getElementById('overviewSavedEmpty').hidden, true);
    assert.equal(d.getElementById('savedToolbar').hidden, false);
    d.querySelector('[data-i18n="allSaved"]').click();
    assert.equal(d.getElementById('view-saved').hidden, false);
    assert.equal(d.getElementById('savedList').children.length, 5);
});

test("compact overview keeps three next tasks and mobile navigation in sync without writes", async (t) => {
    const ctx = await fixture(t); addPersonalRoute(ctx);
    const {w,document:d,calls} = ctx;
    const before = JSON.stringify(ctx.data);
    assert.equal(d.querySelector("#overviewTasks input").getAttribute("aria-label"), "Stage 2");
    d.querySelector('[data-task-scope="all"]').click();
    assert.equal(d.querySelectorAll("#overviewTasks input[type=checkbox]").length, 3);
    assert.equal(d.querySelector("#overviewTasks input").getAttribute("aria-label"), "Уточнить сроки школы");
    assert.ok(d.querySelector("#overviewQuickTask").hidden);
    assert.ok(d.querySelector("#view-budget #planSelect"));
    assert.equal(d.querySelector(".planner-sidebar #planSelect"), null);
    assert.ok(d.querySelector("#accountRoute").compareDocumentPosition(d.querySelector(".planner-overview-top")) & w.Node.DOCUMENT_POSITION_FOLLOWING);
    const nav = d.getElementById("plannerSectionSelect");
    for (const lang of ["ru","en","jp"]) {
        w.testAccount.changeLanguage(lang);
        for (const view of ["budget","tasks","documents","housing","saved","profile","overview"]) {
            nav.value=view; nav.dispatchEvent(new w.Event("change"));
            assert.equal(w.location.hash, `#${view}`);
            assert.equal(d.getElementById(`view-${view}`).hidden,false);
            assert.equal(d.querySelector('.planner-nav [aria-current="page"]').dataset.view,view);
            assert.equal(d.activeElement.id,"plannerViewTitle");
        }
    }
    d.querySelector('[data-view="budget"]').click(); assert.equal(nav.value,"budget");
    w.location.hash="#preparation"; w.dispatchEvent(new w.HashChangeEvent("hashchange"));
    assert.equal(nav.value,"tasks");
    assert.equal(JSON.stringify(ctx.data), before);
    assert.equal(calls.filter(c=>["POST","PATCH","DELETE"].includes(c.method)).length,0);
    assert.deepEqual(ctx.errors,[]);
});

test("route details start collapsed, preserve focus and reveal every saved study and career stage", async (t) => {
    const ctx=await fixture(t); const route=addPersonalRoute(ctx);
    const {w,document:d,calls}=ctx, a=route.metadata.answers, state=a.studyPlan;
    state.confirmed=true; state.continuation={enabled:true,type:"college",school:"college-0",city:"Kyoto",months:24,start:"2029-04",fullTuition:2600000,rent:41000,living:64000,transition:100000};
    a.careerPlan={enabled:true,workTarget:"ssw",workSector:"accommodation",city:"kyoto"};
    const tasks=w.JSGStudyCareer.tasks(a,"ru").map((task,i)=>({...task,id:`career-${i}`}));
    w.testAccount.state.checklistItems.push(...tasks); ctx.data.checklistItems.push(...structuredClone(tasks));
    w.testAccount.renderAccount();
    const hub=d.getElementById("accountRoute"), estimate=()=>hub.querySelector('[data-route-section="estimate"]'), prep=()=>hub.querySelector('[data-route-section="preparation"]');
    assert.equal(estimate().open,false); assert.equal(prep().open,false);
    assert.deepEqual([...hub.querySelectorAll('[data-stage-type]')].map(el=>el.dataset.stageType),["language","college","work"]);
    assert.match(hub.querySelector('[data-stage-type="work"]').textContent,/токутэй гино|Гостиницы/);
    assert.equal(hub.querySelector("progress").max,9);
    const expected=w.JSGStudyContinuation.calculate(state).total;
    assert.ok([...hub.querySelectorAll("dd")].some(el=>el.textContent.replace(/\D/g,"")===String(expected)));
    assert.match(hub.textContent,/Расходы после выпуска.*не включены/);
    estimate().open=true; prep().open=true;
    for(const lang of ["en","jp","ru"]) {
        w.testAccount.changeLanguage(lang);
        assert.equal(estimate().open,true); assert.equal(prep().open,true);
        assert.equal(hub.querySelectorAll('[data-stage-type]').length,3);
        assert.equal(hub.querySelector('[data-route-section="estimate"] > summary').textContent.includes("undefined"),false);
    }
    const toggle=hub.querySelector('[data-route-focus="next"]'); toggle.focus(); toggle.checked=true; toggle.dispatchEvent(new w.Event("change")); await tick();
    assert.equal(prep().open,true); assert.equal(estimate().open,true);
    assert.equal(d.activeElement.dataset.routeFocus,"next");
    assert.equal(hub.querySelector("progress").value,2);
    assert.equal(calls.filter(c=>c.method==="PATCH").length,1);
    assert.equal(calls.filter(c=>["POST","DELETE"].includes(c.method)).length,0);
    a.careerPlan.enabled=false; w.testAccount.renderAccount();
    assert.equal(hub.querySelector('[data-stage-type="work"]'),null); assert.equal(hub.querySelector("progress").max,6);
    assert.ok(ctx.data.checklistItems.some(task=>task.id==="career-0")); // Hiding a stage never deletes records.
    state.continuation.start="2028-09"; w.testAccount.renderAccount(); estimate().open=false;
    assert.match(hub.querySelector(":scope > .planner-balance-note").textContent,/пересекаются/);
    assert.equal(hub.querySelector('.account-route-actions button'),null);
    assert.deepEqual(ctx.errors,[]);
});

test("route hub shows the saved scenario, scopes tasks and persists completion", async (t) => {
    const context = await fixture(t);
    addPersonalRoute(context);
    const { document: d, w, calls } = context;
    const hub = d.getElementById("accountRoute");
    assert.match(hub.textContent, /Kyoto Minsai/);
    assert.equal(hub.querySelector("progress").value, 1);
    assert.equal(hub.querySelector("progress").max, 6);
    assert.doesNotMatch(hub.textContent, /Old school/);
    assert.match(hub.querySelector("a").href, /saved=study&edit=study#result$/);
    const toggle = hub.querySelector('[data-route-focus="next"]');
    toggle.checked = true;
    toggle.dispatchEvent(new w.Event("change"));
    await tick();
    assert.equal(hub.querySelector("progress").value, 2);
    assert.equal(hub.querySelector('[data-route-focus="next"]').getAttribute("aria-label"), "Stage 3");
    const request = calls.find(call => call.path === "/api/checklist-items/route-task-1");
    assert.equal(request.body.completed, true);
    assert.equal(request.headers["X-CSRF-Token"], "csrf-test");
    assert.equal(context.data.checklistItems.find(task => task.id === "route-task-1").completed, true);
});

test("account recomputes the unified budget and startup from saved inputs, not stored totals", async (t) => {
    const context = await fixture(t);
    const route = addPersonalRoute(context);
    const state = route.metadata.answers.studyPlan;
    state.budgetOptions = { version: 1, startupMonths: 6, extras: 10000, livingParts: { food: 42000, utilities: 8000, transport: 0, health: 3000, personal: 17000 } };
    context.w.testAccount.renderAccount();
    const school = context.w.JSGStudyPlan.schools(context.w.JSGGuideCatalog).find(s => s.id === state.school);
    const budget = context.w.JSGRouteBudget.calculate(state, school);
    const hub = context.document.getElementById("accountRoute");
    assert.match(hub.textContent, /Подготовить к приезду/);
    assert.equal(budget.monthly, 111000);
    assert.ok([...hub.querySelectorAll("dd")].some(el => el.textContent.replace(/\D/g, "") === String(budget.startup)));
    hub.querySelector("button").click();
    assert.equal(context.document.getElementById("planForm").elements.targetAmount.value, String(budget.total));
    assert.notEqual(budget.total, 1);
    assert.deepEqual(context.errors, []);
});

test("account uses the complete two-stage goal and rejects overlapping-stage totals", async (t) => {
    const ctx = await fixture(t); const route = addPersonalRoute(ctx);
    const state = route.metadata.answers.studyPlan;
    state.budgetOptions = { version: 1 };
    state.confirmed = true;
    state.continuation = { enabled: true, type: 'college', school: 'college-0', city: 'Kyoto', months: 24, start: '2029-04', fullTuition: 2600000, rent: 41000, living: 64000, transition: 100000 };
    ctx.w.testAccount.renderAccount();
    const budget = ctx.w.JSGStudyContinuation.calculate(state);
    const hub = ctx.document.getElementById('accountRoute');
    assert.match(hub.textContent, /Следующее учебное заведение/);
    hub.querySelector('[data-route-focus="goal"]').click();
    assert.equal(ctx.document.getElementById('planForm').elements.targetAmount.value, String(budget.total));
    state.continuation.start = '2028-09'; ctx.w.testAccount.renderAccount();
    assert.match(hub.textContent, /пересекаются/); assert.equal(hub.querySelector('.account-route-actions button'), null);
    assert.deepEqual(ctx.errors, []);
});

test("undated study stays undated in the account and savings goal form without writes", async (t) => {
    const ctx = await fixture(t);
    const route = addPersonalRoute(ctx);
    route.metadata.answers.targetDate = "";
    route.metadata.answers.targetUnknown = true;
    route.metadata.answers.studyPlan.start = "";
    ctx.w.testAccount.renderAccount();
    const hub = ctx.document.getElementById("accountRoute");
    assert.doesNotMatch(hub.textContent, /NaN|Invalid Date|undefined/);
    const budget = ctx.w.JSGStudyPlan.calculate(route.metadata.answers.studyPlan);
    assert.equal(budget.end, null); assert.equal(budget.monthlySavings, null);
    hub.querySelector('[data-route-focus="goal"]').click();
    assert.equal(ctx.document.getElementById("planForm").elements.targetDate.value, "");
    assert.ok(!ctx.calls.some(call => call.path === "/api/budget-plans" && call.method === "POST"));
    assert.deepEqual(ctx.errors, []);
});

test("goal creation is prefilled and explicit, without replacing an existing budget", async (t) => {
    const context = await fixture(t);
    const route = addPersonalRoute(context);
    const { document: d, w, calls } = context;
    const before = structuredClone(context.data.plans);
    d.querySelector("#accountRoute button").click();
    const form = d.getElementById("planForm");
    assert.equal(d.getElementById("planDialog").open, true);
    assert.equal(form.elements.targetAmount.value, String(w.JSGStudyPlan.calculate(route.metadata.answers.studyPlan).total));
    assert.equal(form.elements.targetDate.value, "2028-04-01");
    assert.equal(form.elements.currency.value, "JPY");
    assert.ok(!calls.some(call => call.path === "/api/budget-plans" && call.method === "POST"));
    await context.submit("planForm");
    assert.equal(context.data.plans.length, before.length + 1);
    assert.deepEqual(context.data.plans.slice(0, before.length), before);
});

test("partial route estimates cannot become complete goals; all hub copy translates", async (t) => {
    const context = await fixture(t);
    addPersonalRoute(context, { missing: true });
    const { document: d, w } = context;
    const hub = d.getElementById("accountRoute");
    assert.match(hub.textContent, /Промежуточный итог/);
    assert.equal(hub.querySelector("button"), null);
    for (const language of ["en", "jp", "ru"]) {
        w.testAccount.changeLanguage(language);
        await tick();
        assert.equal(hub.querySelector("progress").value, 1);
        if (language !== "ru") assert.doesNotMatch(hub.textContent, /[А-Яа-яЁё]/);
    }
});

test("route selector keeps work separate and renders saved text without HTML execution", async (t) => {
    const context = await fixture(t);
    addPersonalRoute(context);
    const { document: d, w } = context;
    w.testAccount.state.savedItems.push({ id: "work-route", itemType: "route", itemKey: "personal:work", title: "<img src=x onerror=alert(1)>", metadata: { goal: "work", planKey: "workPrep", answers: { city: "Tokyo", targetDate: "2028-04", budget: 500000 } } });
    w.testAccount.renderAccount();
    const select = d.querySelector("#accountRoute select");
    select.value = "personal:work"; select.dispatchEvent(new w.Event("change"));
    const hub = d.getElementById("accountRoute");
    assert.equal(hub.querySelectorAll("img").length, 1);
    assert.equal(hub.querySelector("img").getAttribute("src"), "assets/images/travel/tokyo-card.webp");
    assert.equal(hub.querySelector("[onerror],script"), null);
    assert.equal(hub.querySelector(".account-destination-copy h3").textContent, "<img src=x onerror=alert(1)>");
    assert.equal(hub.querySelector("progress").value, 0);
    assert.equal(hub.querySelector("progress").max, 3);
    assert.doesNotMatch(hub.textContent, /Kyoto Minsai|Stage 1/);
    assert.match(hub.querySelector("a").href, /saved=work#result$/);
    assert.equal(hub.querySelector("button"), null);
});

test("work with optional language school has its own budget and six tasks without borrowing study progress", async (t) => {
    const context = await fixture(t);
    const study = addPersonalRoute(context);
    const { w, document: d } = context;
    const work = structuredClone(study);
    work.id = "work-preparation"; work.itemKey = "personal:work";
    work.metadata.goal = "work"; work.metadata.answers.goal = "work";
    work.metadata.answers.languagePath = "school";
    w.testAccount.state.savedItems.push(work);
    w.testAccount.state.checklistItems.push({ id: "work-stage", category: "personal-route", itemKey: "personal-route:work:language-5:stage:1", title: "Work preparation", completed: false });
    w.testAccount.renderAccount();
    const select = d.querySelector("#accountRoute select");
    select.value = "personal:work"; select.dispatchEvent(new w.Event("change"));
    const hub = d.getElementById("accountRoute");
    assert.equal(hub.querySelector("progress").max, 6);
    assert.equal(hub.querySelector("progress").value, 0);
    assert.match(hub.textContent, /Work preparation/);
    assert.doesNotMatch(hub.textContent, /Stage 1|Old school/);
    assert.match(hub.querySelector("a").href, /saved=work&edit=study#result$/);
    assert.ok(hub.querySelector("button"));
    for (const lang of ["en", "jp"]) {
        w.testAccount.changeLanguage(lang); await tick();
        assert.doesNotMatch(hub.textContent, /[А-Яа-яЁё]/);
        assert.equal(hub.querySelector("progress").value, 0);
    }
});
