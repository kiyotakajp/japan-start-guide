import test from "node:test";
import assert from "node:assert/strict";
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import {JSDOM} from "jsdom";

// Isolated fixtures load the production shared renderer before the admissions
// entry. All pre-existing behavioural test bodies remain unchanged.
const sources = await Promise.all(["arrival-model","account-arrival","admissions-model","account-admissions"].map(name=>readFile(new URL(`../assets/js/${name}.js`,import.meta.url),"utf8")));
const catalogueSources = await Promise.all(["guide-catalog","study-plan"].map(name=>readFile(new URL(`../assets/js/${name}.js`,import.meta.url),"utf8")));
const tick = async()=> {for(let i=0;i<5;i++) await new Promise(setImmediate);};
async function fixture(t,{cards=[],catalogue=false}={}) {
    const dom = new JSDOM('<div id="accountAdmissions"></div>',{url:"https://guide.example/account.html#admissions",runScripts:"outside-only",pretendToBeVisual:true}); t.after(()=>dom.window.close());
    const w = dom.window, calls = []; let stored = structuredClone(cards), fail = false, conflict = false, defer;
    w.eval('var translations={ru:{},en:{},jp:{}}, currentLanguage="ru", accountState={user:{id:"owner"},savedItems:[]}, plannerUi={view:"overview"};');
    if (catalogue) for (const source of catalogueSources) w.eval(source);
    w.confirm = ()=>true;
    w.accountApi = async(path,options={})=> {
        calls.push({path,...structuredClone(options)});
        if (defer) return new Promise(resolve=>{defer.resolve=resolve;});
        if (fail) throw new Error("Offline");
        if (conflict && options.method) throw Object.assign(new Error("Conflict"),{code:"ADMISSION_CONFLICT"});
        if (!options.method) return {admissions:structuredClone(stored)};
        if (options.method === "DELETE") {stored=stored.filter(item=>!path.endsWith(item.id));return null;}
        const card = {id:options.body.id || path.split("/").at(-1),details:structuredClone(options.body.details),version:(options.body.version ?? -1)+1};
        stored = [card,...stored.filter(item=>item.id !== card.id)]; return {admission:structuredClone(card)};
    };
    w.eval(sources.join("\n;\n"));
    const root = w.document.getElementById("accountAdmissions");
    const render = ()=>w.JSGAccountAdmissions.render();
    const open = async()=>{w.plannerUi.view="admissions";render();await tick();};
    const click = key=>root.querySelector(`[data-admission-focus="${key}"]`).click();
    const fill = (key,value)=> {const input=root.querySelector(`[name="${key}"]`);input.value=value;input.dispatchEvent(new w.Event(input.tagName === "SELECT" ? "change" : "input"));};
    const save = async()=>{root.querySelector("form").dispatchEvent(new w.Event("submit",{cancelable:true}));await tick();};
    return {w,root,calls,render,open,click,fill,save,stored:()=>stored,setFail:value=>{fail=value;},setConflict:value=>{conflict=value;},defer:()=>{defer={};return defer;}};
}

test("applications load only on opening, save all fields, progress, filter, search and delete independently",async t=> {
    const ctx = await fixture(t); const {w,root,calls,open,click,fill,save}=ctx;
    ctx.render(); assert.equal(calls.length,0);await open();assert.match(root.textContent,/Пока нет поступлений/);
    click("add");fill("schoolName","京都の学校");fill("city","Kyoto");fill("program","Design");fill("notes","My\nnotes");fill("deadlineDate","2027-01-01");fill("deadlineSource","School email");fill("nextAction","Send a question");fill("nextActionDate","2026-11-01");await save();
    assert.equal(ctx.stored().length,1);assert.equal(ctx.stored()[0].details.deadlineSource,"School email");assert.equal(root.querySelector("form"),null);
    const id=ctx.stored()[0].id;click(`edit:${id}`);fill("stage","submitted");await save();
    assert.equal(root.querySelector('[aria-current="step"]').textContent,"Подал документы");
    assert.equal(calls.at(-1).body.version,0);assert.equal(ctx.stored()[0].version,1);
    const filter=root.querySelector('[data-admission-focus="filter"]');filter.value="response";filter.dispatchEvent(new w.Event("change"));assert.equal(root.querySelectorAll("[data-admission-id]").length,0);
    root.querySelector('[data-admission-focus="filter"]').value="";root.querySelector('[data-admission-focus="filter"]').dispatchEvent(new w.Event("change"));
    const search=root.querySelector('[type="search"]');search.focus();search.value="notes";search.dispatchEvent(new w.Event("input"));assert.equal(root.querySelectorAll("[data-admission-id]").length,1);assert.equal(w.document.activeElement.type,"search");
    click(`delete:${id}`);await tick();assert.equal(ctx.stored().length,0);
    assert.ok(calls.every(call=>call.path.startsWith("/api/admissions")));
});

test("unknown deadlines stay empty, sources are required, notes are plain text and unsafe URLs are not links",async t=> {
    const ctx=await fixture(t);await ctx.open();ctx.click("add");ctx.fill("schoolName","<img src=x onerror=alert(1)>");ctx.fill("notes","<script>attack()</script>");
    assert.equal(ctx.root.querySelector('[name="deadlineDate"]').value,"");
    ctx.fill("deadlineDate","2027-01-01");assert.equal(ctx.root.querySelector('[name="deadlineSource"]').required,true);await ctx.save();assert.equal(ctx.stored().length,0);
    ctx.fill("deadlineDate","");await ctx.save();assert.equal(ctx.stored().length,1);assert.equal(ctx.root.querySelectorAll("script,[onerror]").length,0);
    assert.match(ctx.root.textContent,/<script>attack/);
    for (const value of ["javascript:alert(1)","https://user:pass@school.example/","http://school.example/"]) assert.equal(ctx.w.JSGAdmissions.https(value),"");
});

test("conflicts keep the exact draft and block stale resaves; refresh needs confirmation",async t=> {
    const ctx=await fixture(t);await ctx.open();ctx.click("add");ctx.fill("schoolName","School");await ctx.save();
    const id=ctx.stored()[0].id;ctx.click(`edit:${id}`);ctx.fill("notes","My unsaved version");ctx.setConflict(true);await ctx.save();
    assert.equal(ctx.root.querySelector("textarea").value,"My unsaved version");assert.equal(ctx.root.querySelector('[type="submit"]').disabled,true);
    assert.match(ctx.root.querySelector('[role="alert"]').textContent,/другой вкладке/);
    ctx.w.confirm=()=>false;ctx.click("reload");await tick();assert.equal(ctx.root.querySelector("textarea").value,"My unsaved version");
    ctx.w.confirm=()=>true;ctx.setConflict(false);ctx.click("reload");await tick();assert.equal(ctx.root.querySelector("form"),null);assert.equal(ctx.stored()[0].details.notes,"");
});

test("load and save failures are retryable without silently losing an editor",async t=> {
    const ctx=await fixture(t);ctx.setFail(true);await ctx.open();assert.match(ctx.root.textContent,/Не удалось загрузить/);ctx.setFail(false);ctx.click("retry");await tick();
    ctx.click("add");ctx.fill("schoolName","School");ctx.fill("notes","Offline draft");ctx.setFail(true);await ctx.save();assert.equal(ctx.root.querySelector("textarea").value,"Offline draft");assert.equal(ctx.root.querySelector('[type="submit"]').disabled,false);
    ctx.setFail(false);await ctx.save();assert.equal(ctx.stored()[0].details.notes,"Offline draft");
});

test("language and view changes preserve drafts; logout and late responses cannot revive private data",async t=> {
    const ctx=await fixture(t);await ctx.open();ctx.click("add");ctx.fill("schoolName","School");ctx.fill("notes","Private draft");
    for (const lang of ["en","jp"]) {ctx.w.currentLanguage=lang;ctx.render();assert.equal(ctx.root.querySelector("textarea").value,"Private draft");assert.doesNotMatch(ctx.root.textContent,/[А-Яа-яЁё]/);}
    ctx.w.plannerUi.view="tasks";ctx.render();ctx.w.plannerUi.view="admissions";ctx.render();assert.equal(ctx.root.querySelector("textarea").value,"Private draft");
    const pending=ctx.defer();const saving=ctx.save();ctx.w.accountState.user=null;ctx.w.JSGAccountAdmissions.reset();assert.equal(ctx.root.textContent,"");
    pending.resolve({admission:{id:"late",details:{...ctx.w.JSGAdmissions.blank(),schoolName:"Private"},version:0}});await saving;
    assert.equal(ctx.root.textContent,"");ctx.w.accountState.user={id:"new-owner"};ctx.w.plannerUi.view="overview";ctx.render();assert.equal(ctx.root.textContent,"");
});

test("school suggestions import both route stages, not old private notes or dates; reading makes no writes",async t=> {
    const ctx=await fixture(t);const {w}=ctx;
    w.JSGSchoolNeighborhood={stages:item=>item.itemType === "route" ? [{name:"First school",city:"Tokyo",official:"https://first.example/"},{name:"College",city:"Kyoto",official:"https://college.example/"}] : []};
    w.accountState.savedItems=[{itemType:"route",personalNote:"Never import"},{itemType:"school",title:"Saved school",metadata:{city:"Osaka",url:"javascript:alert(1)"},personalNote:"Private note",progressStatus:"chosen"}];
    await ctx.open();assert.equal(ctx.root.querySelectorAll('[data-admission-focus="source"] option').length,4);
    const select=ctx.root.querySelector('[data-admission-focus="source"]');select.value="1";select.dispatchEvent(new w.Event("change"));
    assert.equal(ctx.root.querySelector('[name="schoolName"]').value,"College");assert.equal(ctx.root.querySelector('[name="city"]').value,"Kyoto");assert.equal(ctx.root.querySelector('[name="deadlineDate"]').value,"");assert.equal(ctx.root.querySelector('[name="notes"]').value,"");
    assert.equal(ctx.calls.filter(call=>call.method).length,0);
});

test("refresh freezes a confirmed-to-discard draft so a save cannot race the reload",async t=> {
    const ctx=await fixture(t);await ctx.open();ctx.click("add");ctx.fill("schoolName","School");ctx.fill("notes","My draft");
    const pending=ctx.defer();ctx.click("refresh");
    assert.equal(ctx.root.querySelector("textarea").disabled,true);assert.equal(ctx.root.querySelector('[type="submit"]').disabled,true);
    await ctx.save();assert.equal(ctx.calls.filter(call=>call.method).length,0);
    pending.resolve({admissions:[]});await tick();assert.equal(ctx.root.querySelector("form"),null);
});

test("double submit sends one create and preserves the submitted draft while the response is pending",async t=> {
    const ctx=await fixture(t,{catalogue:true});await ctx.open();ctx.click("add");ctx.fill("schoolName","School");ctx.fill("notes","Submitted draft");
    const pending=ctx.defer(), first=ctx.save();await ctx.save();
    const writes=ctx.calls.filter(call=>call.method);assert.equal(writes.length,1);assert.equal(ctx.root.querySelector("textarea").disabled,true);
    assert.ok([...ctx.root.querySelectorAll('.admissions-catalogue input,.admissions-catalogue select')].every(control=>control.disabled));
    pending.resolve({admission:{id:writes[0].body.id,details:writes[0].body.details,version:0}});await first;await tick();
    assert.equal(ctx.root.querySelector("form"),null);assert.match(ctx.root.textContent,/Submitted draft/);
});

function pick(ctx,key,value) {
    const control = ctx.root.querySelector(`[data-admission-focus="catalogue-${key}"]`);
    control.value=value;control.dispatchEvent(new ctx.w.Event(control.type === "search" ? "input" : "change"));
}

test("the editor offers the complete site catalogue without saved routes and persists only an explicit campus choice",async t=> {
    const ctx=await fixture(t,{catalogue:true});await ctx.open();ctx.click("add");
    assert.equal(ctx.w.accountState.savedItems.length,0);assert.ok(ctx.root.querySelector('[data-admission-focus="catalogue-school"]').options.length>50);
    assert.equal(ctx.root.querySelector('[name="schoolName"]').value,"");
    pick(ctx,"type","college");pick(ctx,"city","Kyoto");pick(ctx,"search","KCG");
    const choices=ctx.root.querySelector('[data-admission-focus="catalogue-school"]').options;
    assert.equal(choices.length,2);const key=choices[1].value;pick(ctx,"school",key);
    assert.match(ctx.root.querySelector('[name="schoolName"]').value,/KCG/);assert.equal(ctx.root.querySelector('[name="city"]').value,"Kyoto");
    assert.match(ctx.root.querySelector('[name="schoolUrl"]').value,/^https:\/\/(?:www\.)?kcg\.ac\.jp/);
    assert.equal(ctx.root.querySelector('[name="deadlineDate"]').value,"");assert.equal(ctx.calls.filter(call=>call.method).length,0);
    await ctx.save();assert.equal(ctx.stored().length,1);assert.equal(ctx.stored()[0].details.city,"Kyoto");assert.equal(ctx.stored()[0].details.deadlineDate,null);
    assert.equal(Object.hasOwn(ctx.stored()[0].details,"picker"),false);
});

test("catalogue entries cover every school/campus and retain exact campus URLs without changing the source data",async t=> {
    const ctx=await fixture(t,{catalogue:true}), {w}=ctx, catalog=w.JSGGuideCatalog, schools=w.JSGStudyPlan.schools(catalog);
    const before=JSON.stringify(catalog.study), rows=w.JSGAdmissions.catalogue(catalog,schools);
    assert.equal(rows.length,schools.reduce((count,school)=>count+new Set(catalog.schoolCities(school)).size,0));
    assert.equal(new Set(rows.map(row=>row.key)).size,rows.length);
    for (const school of schools) for (const city of catalog.schoolCities(school)) {
        const row=rows.find(row=>row.key === JSON.stringify([school.id,city]));assert.ok(row,`${school.name}: ${city}`);
        assert.equal(row.schoolName,catalog.campusName(school,city));assert.equal(row.schoolUrl,w.JSGAdmissions.https(catalog.campusUrl(school,city)));
    }
    const multi=schools.find(school=>school.name.includes("ISI")&&catalog.schoolCities(school).length>1);assert.ok(multi);
    await ctx.open();ctx.click("add");
    for (const city of catalog.schoolCities(multi)) { pick(ctx,"school",JSON.stringify([multi.id,city]));assert.equal(ctx.root.querySelector('[name="city"]').value,city);assert.equal(ctx.root.querySelector('[name="schoolUrl"]').value,w.JSGAdmissions.https(catalog.campusUrl(multi,city))); }
    assert.equal(JSON.stringify(catalog.study),before);assert.equal(ctx.calls.filter(call=>call.method).length,0);
});

test("catalogue filters and translations preserve selected school and draft; replacing it is confirmed and does not clear other fields",async t=> {
    const ctx=await fixture(t,{catalogue:true});await ctx.open();ctx.click("add");
    const first=JSON.stringify(["college-2","Osaka"]), second=JSON.stringify(["college-0","Kyoto"]);
    pick(ctx,"school",first);ctx.fill("program","Personal programme");ctx.fill("deadlineDate","2027-01-01");ctx.fill("deadlineSource","School email");ctx.fill("notes","Keep these notes");
    const name=ctx.root.querySelector('[name="schoolName"]').value;
    pick(ctx,"city","Kyoto");pick(ctx,"type","college");pick(ctx,"search","not-in-catalogue");
    assert.equal(ctx.root.querySelector('[name="schoolName"]').value,name);assert.equal(ctx.root.querySelector('[data-admission-focus="catalogue-school"]').value,first);
    assert.match(ctx.root.querySelector('.admissions-catalogue').textContent,/По этим фильтрам школ нет/);
    for(const lang of ["en","jp"]) {ctx.w.currentLanguage=lang;ctx.render();assert.equal(ctx.root.querySelector('[data-admission-focus="catalogue-search"]').value,"not-in-catalogue");assert.equal(ctx.root.querySelector('[name="notes"]').value,"Keep these notes");assert.doesNotMatch(ctx.root.querySelector('.admissions-catalogue').textContent,/[А-Яа-яЁё]/);}
    ctx.w.currentLanguage="ru";ctx.render();pick(ctx,"search","KCG");ctx.w.confirm=()=>false;pick(ctx,"school",second);
    assert.equal(ctx.root.querySelector('[name="schoolName"]').value,name);
    ctx.w.confirm=()=>true;pick(ctx,"school",second);
    for(const [field,value] of [["program","Personal programme"],["deadlineDate","2027-01-01"],["deadlineSource","School email"],["notes","Keep these notes"]]) assert.equal(ctx.root.querySelector(`[name="${field}"]`).value,value);
    assert.match(ctx.root.querySelector('.admissions-catalogue .admissions-warning').textContent,/Проверь программу/);
    assert.equal(ctx.calls.filter(call=>call.method).length,0);
});

test("catalogue search preserves keyboard focus and manual school entry remains available without a catalogue match",async t=> {
    const ctx=await fixture(t,{catalogue:true});await ctx.open();ctx.click("add");
    const input=ctx.root.querySelector('[data-admission-focus="catalogue-search"]');input.focus();input.value="Kyoto";input.dispatchEvent(new ctx.w.Event("input"));
    assert.equal(ctx.w.document.activeElement.dataset.admissionFocus,"catalogue-search");assert.equal(ctx.root.querySelector('[name="schoolName"]').value,"");
    ctx.fill("schoolName","My other institution");ctx.fill("city","Other city");ctx.fill("schoolUrl","https://school.example/");await ctx.save();
    assert.equal(ctx.stored()[0].details.schoolName,"My other institution");
    ctx.click(`edit:${ctx.stored()[0].id}`);assert.equal(ctx.root.querySelector('[name="schoolName"]').value,"My other institution");assert.equal(ctx.root.querySelector('[data-admission-focus="catalogue-school"]').value,"");
});
