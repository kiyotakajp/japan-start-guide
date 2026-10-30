import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { runBrowserScript as runInContext } from "./helpers/browser-fixtures.js";
import { closeFixtures, read, html, tick, fixture, setValue, completeRoute, completeTripSummary } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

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
