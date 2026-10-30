import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { runBrowserScript as runInContext } from "./helpers/browser-fixtures.js";
import { closeFixtures, html, routeSource, tick, fixture, setValue, completeRoute, delayedTravelAnswers } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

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
