import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { closeFixtures, read, html, css, tick, fixture, setValue, completeRoute } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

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
