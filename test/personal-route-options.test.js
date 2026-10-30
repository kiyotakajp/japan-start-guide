import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { closeFixtures, html, tick, fixture, setValue, completeRoute } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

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
