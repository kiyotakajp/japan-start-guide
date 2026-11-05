import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import {tsImport} from "tsx/esm/api";
// Arrival now delegates its header to the real React navigation owner.
const {createAccountNavigation}=await tsImport("../frontend/account/navigation-controller.ts",import.meta.url);

const modelSource = await readFile(new URL("../assets/js/arrival-model.js",import.meta.url),"utf8");
const uiSource = await readFile(new URL("../assets/js/account-arrival.js",import.meta.url),"utf8");
const tick = async()=> { for(let i=0;i<5;i++) await new Promise(setImmediate); };
const routeId = "22222222-2222-4222-8222-222222222222";
const initialState = {enabled:true,arrivalDate:null,accommodationAddress:"",schoolAddress:"",contactNote:""};
function fixture(t,{goal="study",enabled=false}={}) {
    const dom = new JSDOM('<aside class="planner-sidebar"></aside><div class="planner-page-heading"><h1 id="plannerViewTitle"></h1><p id="plannerViewDescription"></p></div><div id="accountNoticeHost"><div id="accountNotice" hidden></div></div><section id="view-overview"><div id="accountArrival"></div><div id="original">Previous route and budget</div></section>',{url:"https://guide.example/account.html",runScripts:"outside-only",pretendToBeVisual:true});
    const w=dom.window,d=w.document,calls=[],downloads=[];
    const priorWindow=globalThis.window;globalThis.window=w;
    t.after(async()=>{w.JSGAccountNavigation?.retire();w.JSGAccountArrival?.retire();await tick();dom.window.close();if(priorWindow===undefined)delete globalThis.window;else globalThis.window=priorWindow;});
    const route={id:routeId,itemType:"route",itemKey:`personal:${goal}`,title:"My route",metadata:{goal,answers:{city:"Osaka",...(goal === "study" ? {studyPlan:{city:"Osaka",school:"isi"}} : {})}},arrivalState:{...initialState,enabled},arrivalVersion:0};
    w.accountState={user:{id:"owner"},savedItems:[structuredClone(route)],checklistItems:[],plans:[{targetAmount:123456789}]};
    const server={route:structuredClone(route),tasks:[]};
    let selected=route.itemKey;
    w.currentLanguage="ru";w.plannerUi={view:"overview"};w.accountT=key=>key;w.formatDate=value=>value;w.confirm=()=>true;
    w.setPlannerView=value=>{w.plannerUi.view=value;};
    w.JSGGuideCatalog={cityLabel:city=>city,campusName:school=>school.name,campusUrl:school=>school.url};
    w.JSGStudyPlan={schools:()=>[{id:"isi",name:"ISI Osaka",url:"https://school.example/"}]};
    w.JSGAccountRoute={currentBudget:()=> {
        const item=w.accountState.savedItems.find(item=>item.itemKey === selected)||w.accountState.savedItems[0];
        if (!item) return null;
        return {route:item,a:item.metadata.answers || {},state:item.metadata.answers?.studyPlan,study:item.metadata.goal === "study" || item.metadata.answers?.languagePath === "school",work:null,trip:null};
    },selectRoute:key=>{selected=key;w.JSGAccountArrival.render();}};
    w.renderChecklist=()=>w.JSGAccountArrival.render();
    w.updateChecklistItem=async(id,changes)=> { calls.push({method:"PATCH-TASK",id,changes}); Object.assign(server.tasks.find(item=>item.id === id),changes); Object.assign(w.accountState.checklistItems.find(item=>item.id === id),changes); w.renderChecklist();return true; };
    w.accountApi=async(path,options={})=> {
        calls.push({path,...options});
        if(path.endsWith("/arrival") && options.method === "PATCH") {
            if(options.body.arrivalVersion !== server.route.arrivalVersion) throw Object.assign(new Error("stale"),{code:"ARRIVAL_CONFLICT"});
            server.route.arrivalState=structuredClone(options.body.arrivalState);server.route.arrivalVersion++;
            return {savedItem:structuredClone(server.route)};
        }
        if(path.endsWith("/arrival")) return {arrivalState:structuredClone(server.route.arrivalState),arrivalVersion:server.route.arrivalVersion};
        if(path.endsWith("/import")) {
            for(const item of options.body.items) if(!server.tasks.some(task=>task.itemKey === item.itemKey && task.category === item.category)) server.tasks.push({...structuredClone(item),id:`task-${server.tasks.length}`});
            return {imported:options.body.items.length};
        }
        if(path === "/api/checklist-items") return {checklistItems:structuredClone(server.tasks)};
        throw new Error(`Unexpected API ${path}`);
    };
    w.Blob=class{constructor(parts){this.content=parts.join("");}};
    w.URL.createObjectURL=blob=>{downloads.push(blob.content);return "blob:offline-test";};w.URL.revokeObjectURL=()=>{};
    w.HTMLAnchorElement.prototype.click=function(){};
    w.JSGAccountNavigation=createAccountNavigation(d,w,{user:()=>w.accountState.user,view:()=>w.plannerUi.view,setView:view=>{w.plannerUi.view=view;},t:key=>key,text:value=>value,plainText:value=>value,arrival:()=>w.JSGAccountArrival?.heading(),neighborhood:()=>{},admissions:()=>{}});
    w.JSGAccountNavigation.prepare();w.eval(`${modelSource}\n${uiSource}`);w.JSGAccountArrival.render();
    const press=async(key)=>{const button=d.querySelector(`[data-arrival-focus="${key}"]`);assert.ok(button,key);button.click();await tick();};
    const input=(name,value)=>{const node=d.querySelector(`[name="${name}"]`);node.value=value;node.dispatchEvent(new w.Event("input",{bubbles:true}));return node;};
    const submit=async()=>{d.querySelector(".arrival-details").dispatchEvent(new w.Event("submit",{bubbles:true,cancelable:true}));await tick();};
    return {w,d,calls,server,downloads,press,input,submit};
}
test("arrival is opt-in and enabling it keeps original route, money and preparation intact",async t=> {
    const {w,d,calls,server,press}=fixture(t);
    const before=JSON.stringify(w.accountState.savedItems[0].metadata),money=JSON.stringify(w.accountState.plans);
    assert.equal(d.getElementById("view-overview").dataset.arrived,"false");assert.equal(calls.length,0);
    await press("mode");assert.equal(server.route.arrivalState.enabled,true);assert.equal(d.getElementById("view-overview").dataset.arrived,"true");
    assert.equal(d.getElementById("plannerViewTitle").textContent,"Я уже в Японии");
    assert.equal(JSON.stringify(w.accountState.savedItems[0].metadata),before);assert.equal(JSON.stringify(w.accountState.plans),money);
    assert.equal(server.tasks.length,0);assert.ok(d.getElementById("original"));
});
test("arrival tasks add once, preserve edits, scope to route id and never invent deadlines",async t=> {
    const {w,d,server,press}=fixture(t,{enabled:true});
    await press("add-tasks");const count=server.tasks.length;assert.equal(count,7);
    assert.ok(server.tasks.every(task=>task.category === "arrival" && task.itemKey.startsWith(`arrival-v1:${routeId}:`) && task.dueDate === null));
    d.querySelector('[data-arrival-task="settle"]').click();await tick();assert.equal(server.tasks[0].completed,true);
    server.tasks[0].title="My edited task";server.tasks[0].dueDate="2026-10-26";
    server.tasks.pop();w.accountState.checklistItems=structuredClone(server.tasks);w.JSGAccountArrival.render();
    await press("add-tasks");assert.equal(server.tasks.length,count);assert.equal(server.tasks[0].title,"My edited task");assert.equal(server.tasks[0].completed,true);assert.equal(server.tasks[0].dueDate,"2026-10-26");
    assert.equal(w.JSGArrival.tasks({...server.route,id:"new-route"},"ru",server.tasks).filter(step=>step.task).length,0);
    assert.equal(w.JSGArrival.tasks(server.route,"en",server.tasks).filter(step=>step.task).length,count);
});
test("travel does not receive resident registration or school tasks; work and language school are distinct",t=> {
    const {w}=fixture(t,{goal:"travel",enabled:true});
    const model=w.JSGAccountArrival.currentModel();
    assert.equal(model.steps.some(step=>["municipality","school","work"].includes(step.key)),false);
    const work={...model.route,metadata:{goal:"work",answers:{}}};
    assert.ok(w.JSGArrival.tasks(work,"en").some(step=>step.key === "work"));
    work.metadata.answers.languagePath="school";
    assert.ok(w.JSGArrival.tasks(work,"en").some(step=>step.key === "school"));
    assert.equal(w.JSGArrival.tasks(work,"en").some(step=>step.key === "work"),false);
});
test("addresses save separately, survive disabling, refresh and re-enabling",async t=> {
    const {w,d,server,input,submit,press}=fixture(t,{enabled:true});
    input("accommodationAddress","大阪市 1-2-3");input("schoolAddress","Confirmed building");input("arrivalDate","2026-01-01");await submit();
    assert.equal(server.route.arrivalState.accommodationAddress,"大阪市 1-2-3");assert.equal(server.route.arrivalVersion,1);
    await press("mode");assert.equal(server.route.arrivalState.enabled,false);assert.equal(server.route.arrivalState.schoolAddress,"Confirmed building");
    w.accountState.savedItems=[structuredClone(server.route)];w.JSGAccountArrival.render();await press("mode");
    assert.equal(d.querySelector('[name="schoolAddress"]').value,"Confirmed building");assert.equal(d.querySelector('[name="arrivalDate"]').value,"2026-01-01");
});
test("draft text survives task updates, failed saves and version conflicts",async t=> {
    const {w,d,server,input,press,submit}=fixture(t,{enabled:true});
    await press("add-tasks");input("contactNote","Unsaved important contact");
    d.querySelector('[data-arrival-task="settle"]').click();await tick();assert.equal(d.querySelector('[name="contactNote"]').value,"Unsaved important contact");
    const api=w.accountApi;w.accountApi=async()=>{throw new Error("offline");};await submit();
    assert.match(d.querySelector('[role="alert"]').textContent,/Не удалось/);assert.equal(d.querySelector('[name="contactNote"]').value,"Unsaved important contact");
    w.accountApi=api;server.route.arrivalVersion++;server.route.arrivalState.contactNote="Other device";await submit();
    assert.match(d.querySelector('[role="alert"]').textContent,/другом устройстве/);assert.equal(d.querySelector('[name="contactNote"]').value,"Unsaved important contact");
    assert.equal(server.route.arrivalState.contactNote,"Other device");await press("reload");assert.equal(d.querySelector('[name="contactNote"]').value,"Other device");
});
test("pending saves cannot put private data back after logout or switching accounts",async t=> {
    const {w,d,input}=fixture(t,{enabled:true});let resolve;
    input("contactNote","PRIVATE CONTACT");w.accountApi=()=>new Promise(done=>{resolve=done;});
    d.querySelector("form").dispatchEvent(new w.Event("submit",{cancelable:true}));
    w.JSGAccountArrival.reset();w.accountState.user=null;w.accountState.savedItems=[];
    resolve({savedItem:{arrivalState:{...initialState,contactNote:"PRIVATE CONTACT"},arrivalVersion:1}});await tick();
    assert.equal(d.getElementById("accountArrival").textContent,"");assert.equal(w.accountState.savedItems.length,0);
    w.accountState.user={id:"another-owner"};w.JSGAccountArrival.render();assert.doesNotMatch(d.body.textContent,/PRIVATE CONTACT/);
});
test("switching routes never shares arrival status, addresses or progress",async t=> {
    const {w,d,input,submit,press}=fixture(t,{enabled:true});input("accommodationAddress","Private address");await submit();await press("add-tasks");
    w.accountState.savedItems.push({id:"travel-route",itemType:"route",itemKey:"personal:travel",title:"Trip",metadata:{goal:"travel",answers:{city:"Tokyo"}},arrivalState:{enabled:false},arrivalVersion:0});
    w.JSGAccountRoute.selectRoute("personal:travel");assert.equal(d.getElementById("view-overview").dataset.arrived,"false");assert.doesNotMatch(d.getElementById("accountArrival").textContent,/Private address/);
    w.JSGAccountRoute.selectRoute("personal:study");assert.equal(d.querySelector('[name="accommodationAddress"]').value,"Private address");
});
test("offline export is self-contained, inert, escaped and excludes private details by default",async t=> {
    const {w,server,downloads,press}=fixture(t,{enabled:true});
    const route=w.accountState.savedItems[0];route.arrivalState={...initialState,accommodationAddress:"PRIVATE ADDRESS",contactNote:"SECRET CONTACT",arrivalDate:"2026-01-01"};
    route.metadata.answers.financeSecret="DO NOT EXPORT MONEY";route.title='<img src=x onerror="alert(1)">';w.JSGAccountArrival.render();
    assert.equal(w.document.querySelector("#arrivalIncludePrivate").checked,false);await press("download");
    assert.doesNotMatch(downloads[0],/PRIVATE ADDRESS|SECRET CONTACT|2026-01-01|DO NOT EXPORT MONEY|123456789/);
    assert.match(downloads[0],/&lt;img/);
    const dom=new JSDOM(downloads[0]);t.after(()=>dom.window.close());
    assert.equal(dom.window.document.querySelectorAll("script,img,iframe,form,link,object").length,0);
    assert.match(dom.window.document.querySelector('meta[http-equiv="Content-Security-Policy"]').content,/default-src 'none'/);
    assert.match(dom.window.document.body.textContent,/119/);assert.match(dom.window.document.body.textContent,/050-3816-2787/);
    w.document.getElementById("arrivalIncludePrivate").checked=true;await press("download");
    assert.match(downloads[1],/PRIVATE ADDRESS/);assert.match(downloads[1],/SECRET CONTACT/);
    assert.equal(w.document.getElementById("arrivalIncludePrivate").checked,false);
    assert.equal(server.route.arrivalState.contactNote,"");
});
test("offline exports ignore unsafe URLs and task HTML, use real guide fragments",t=> {
    const {w}=fixture(t,{enabled:true});const model=w.JSGAccountArrival.currentModel();
    model.schoolUrl="javascript:alert(1)";model.steps[0].title="<script>bad()</script>";
    const html=w.JSGArrival.offlineDocument(model,true);assert.doesNotMatch(html,/javascript:|<script>/);assert.match(html,/&lt;script&gt;/);
    for(const item of w.JSGArrival.guides("en")) {assert.match(item.href,/^guide\.html#/);assert.doesNotMatch(item.href,/\?/);}
    assert.equal(w.JSGArrival.https("https://user:pass@example.com/"),null);
    assert.equal(w.JSGArrival.validDate("2026-02-30"),false);assert.equal(w.JSGArrival.validDate("2024-02-29"),true);
});
test("arrival UI and template tasks are translated; no automatic mutation on language changes",t=> {
    const {w,d,calls}=fixture(t,{enabled:true});
    for(const lang of ["en","jp"]) {w.currentLanguage=lang;w.JSGAccountArrival.render();assert.doesNotMatch(d.getElementById("accountArrival").textContent,/[А-Яа-яЁё]/);}
    assert.equal(calls.length,0);
});
test("arrival task capacity guard prevents adding an invisible list",async t=> {
    const {w,d,calls,press}=fixture(t,{enabled:true});
    w.accountState.checklistItems=Array.from({length:500},(_,i)=>({id:`old-${i}`,category:"personal",title:"Old task"}));w.JSGAccountArrival.render();
    await press("add-tasks");assert.equal(calls.length,0);assert.match(d.querySelector('[role="alert"]').textContent,/500/);
});
