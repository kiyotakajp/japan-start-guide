import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const html = await read('personal-route.html');
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const base = {
    goal: 'study', city: 'tokyo', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 2000000, targetDate: '2028-04', studyTarget: 'language',
    studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Tokyo', months: 12, start: '2028-04', housing: 'dorm', tuition: 900000, feeMode: 'manual', rent: 57000, living: 64000, flight: 100000, setup: 200000, funds: 2000000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: false } },
    careerPlan: { enabled: false }, journeyPlan: { first: { housing: 'dorm' }, work: { months: 3 } }
};
async function fixture(t, language = 'ru', patch = {}) {
    const errors = [], virtualConsole = new VirtualConsole(); virtualConsole.on('jsdomError', error => errors.push(error));
    const dom = new JSDOM(html, { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole });
    t.after(() => dom.window.close());
    const w = dom.window, d = w.document;
    w.localStorage.setItem('siteLanguage', language); w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify({ ...base, ...patch }));
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.HTMLElement.prototype.scrollIntoView = function () {};
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
    w.addEventListener('error', event => errors.push(event.error));
    let writes = 0; w.JapanStartAccount = { ready: Promise.resolve(true), async savePersonalRoute() { writes++; }, async saveItem() { writes++; } };
    for (const source of sources) runInContext(source, dom.getInternalVMContext());
    await tick(); assert.deepEqual(errors, []); assert.equal(d.getElementById('routeResult').hidden, false);
    return { w, d, dom, errors, writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}
function change(ctx, selector, value) { const el = ctx.d.querySelector(selector); assert.ok(el, selector); el.value = String(value); el.dispatchEvent(new ctx.w.Event('change', { bubbles: true })); }

test('impact preview uses actual route calculations and does not persist until confirmed', async t => {
    const ctx = await fixture(t), { d, w } = ctx;
    const saved = w.localStorage.getItem('jsgPersonalRouteResultV1');
    change(ctx, '#study-months', 24); await tick();
    const dialog = d.querySelector('.route-impact-dialog'); assert.ok(dialog?.open);
    assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), saved);
    assert.equal(w.localStorage.getItem('jsgPersonalRouteDraftV1'), null);
    const dates = dialog.querySelector('[data-impact-row="first.dates"]'); assert.match(dates.textContent, /2029/); assert.match(dates.textContent, /2030/);
    const prospective = { ...ctx.saved(), studyPlan: { ...ctx.saved().studyPlan, months: 24, tuition: null, feeMode: 'official', budgetOptions: { ...ctx.saved().studyPlan.budgetOptions, extras: null } } };
    const predicted = w.JSGRouteImpact.describe(prospective);
    assert.equal(predicted.stages[0].months, 24);
    assert.ok(dialog.querySelector('[data-impact-row="first.housing"]'));
    assert.ok(dialog.querySelector('[data-impact-row="first.tuition"]'));
    assert.ok(dialog.querySelector('.route-impact-warning'));
    assert.equal(dialog.querySelector('.route-impact-difference'), null, 'do not call partial totals savings');
    d.querySelector('[data-save-route]').click(); await tick(); assert.equal(ctx.writes(), 0);
    dialog.querySelector('[data-impact-apply]').click(); await tick();
    assert.equal(d.querySelector('.route-impact-dialog'), null);
    assert.equal(ctx.saved().studyPlan.months, 24);
    const actual = w.JSGRouteImpact.describe(ctx.saved()); assert.equal(actual.stages[0].end, '2030-04');
    assert.equal(actual.total, predicted.total);
    assert.equal(ctx.writes(), 0); assert.deepEqual(ctx.errors, []);
});

test('cancel and Escape restore the school, dates, costs and nested continuation without storage writes', async t => {
    for (const escape of [false, true]) {
        const ctx = await fixture(t), before = ctx.w.localStorage.getItem('jsgPersonalRouteResultV1');
        ctx.d.querySelector('[data-flow-step="0"]').click(); ctx.d.querySelector('#study-city').focus();
        change(ctx, '#study-city', 'Osaka'); await tick();
        assert.ok(ctx.d.querySelector('.route-impact-dialog')?.open);
        assert.match(ctx.d.querySelector('[data-impact-row="first.school"] td:last-child').textContent, /Осака/);
        assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
        if (escape) ctx.d.querySelector('.route-impact-dialog').dispatchEvent(new ctx.w.Event('cancel', { cancelable: true }));
        else ctx.d.querySelector('[data-impact-cancel]').click();
        await tick();
        assert.equal(ctx.d.querySelector('#study-city').value, 'Tokyo');
        assert.equal(ctx.d.querySelector('#study-school').value, 'language-0');
        assert.equal(ctx.d.querySelector('#study-months').value, '12');
        assert.equal(ctx.d.getElementById('routeResult').dataset.flowStage, '0');
        assert.equal(ctx.d.activeElement.id, 'study-city');
        assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
        assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1'), null);
        assert.deepEqual(ctx.errors, []);
    }
});

test('the impact model never mutates its input and shows downstream study and work dates', async t => {
    const ctx = await fixture(t);
    const answers = structuredClone(base);
    answers.studyPlan.continuation = { enabled: true, type: 'college', school: 'college-0', city: 'Kyoto', months: 24, startMode: 'auto', start: '2029-04' };
    answers.careerPlan = { enabled: true, city: 'tokyo', regions: { field: 'it' } };
    const old = JSON.stringify(answers), summary = ctx.w.JSGRouteImpact.describe(answers);
    assert.equal(JSON.stringify(answers), old);
    assert.equal(summary.stages.find(s => s.key === 'second').end, '2031-04');
    assert.equal(summary.stages.find(s => s.key === 'work').start, '2031-04');
    answers.studyPlan.months = 24;
    const after = ctx.w.JSGRouteImpact.describe(answers);
    assert.equal(after.stages.find(s => s.key === 'second').start, '2030-04');
    assert.equal(after.stages.find(s => s.key === 'work').start, '2032-04');
});

test('impact preview is translated in RU/EN/JP', async t => {
    for (const language of ['ru', 'en', 'jp']) {
        const ctx = await fixture(t, language);
        change(ctx, '#study-start', '2029-04'); await tick();
        const dialog = ctx.d.querySelector('.route-impact-dialog'); assert.ok(dialog?.open);
        assert.ok(dialog.querySelector('table th[scope="col"]'));
        assert.ok(dialog.querySelector('[data-impact-cancel]').autofocus);
        if (language !== 'ru') assert.doesNotMatch(dialog.textContent, /[А-Яа-яЁё]/);
        dialog.querySelector('[data-impact-cancel]').click(); await tick();
        assert.equal(ctx.saved().studyPlan.start, '2028-04'); assert.deepEqual(ctx.errors, []);
    }
});

test('continuation changes preview automatic college/university and work dates before commit', async t => {
    const ctx = await fixture(t, 'ru', {
        studyPlan: { ...base.studyPlan, continuation: { enabled: true, type: 'college', school: 'college-0', city: 'Kyoto', months: 24, startMode: 'auto', start: '2029-04' } },
        careerPlan: { enabled: true, city: 'tokyo', regions: { field: 'it' } }
    });
    const original = ctx.w.localStorage.getItem('jsgPersonalRouteResultV1');
    change(ctx, '[name="continuation-type"]', 'university'); await tick();
    assert.ok(ctx.d.querySelector('.route-impact-dialog')?.open);
    assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'), original);
    ctx.d.querySelector('[data-impact-cancel]').click(); await tick();
    assert.equal(ctx.d.querySelector('[name="continuation-type"]').value, 'college');
    assert.equal(ctx.d.querySelector('[name="continuation-school"]').value, 'college-0');
    change(ctx, '#study-months', 24); await tick();
    assert.match(ctx.d.querySelector('[data-impact-row="second.dates"] td:last-child').textContent, /2030.*2032/);
    assert.match(ctx.d.querySelector('[data-impact-row="work.dates"] td:last-child').textContent, /2032/);
    ctx.d.querySelector('[data-impact-apply]').click(); await tick();
    const actual = ctx.w.JSGRouteImpact.describe(ctx.saved());
    assert.equal(actual.stages.find(stage => stage.key === 'second').start, '2030-04');
    assert.equal(actual.stages.find(stage => stage.key === 'work').start, '2032-04');
    assert.deepEqual(ctx.errors, []);
});

test('housing choice previews the exact monthly and stage totals and cancelling keeps its former type', async t => {
    const ctx = await fixture(t), before = ctx.w.localStorage.getItem('jsgPersonalRouteResultV1');
    change(ctx, '[data-housing-type="first"]', 'apartment'); await tick();
    const dialog = ctx.d.querySelector('.route-impact-dialog'); assert.ok(dialog?.open);
    const amount = ctx.w.JSGRouteImpact.describe({ ...ctx.saved(), journeyPlan: { ...ctx.saved().journeyPlan, first: { housing: 'apartment' } } }).stages[0].housing;
    const text = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(amount.monthly);
    assert.equal(dialog.querySelector('[data-impact-row="first.monthly"] td:last-child').textContent, text);
    assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
    dialog.querySelector('[data-impact-cancel]').click(); await tick();
    assert.equal(ctx.d.querySelector('[data-housing-type="first"]').value, 'dorm');
    change(ctx, '[data-housing-type="first"]', 'apartment'); await tick();
    ctx.d.querySelector('[data-impact-apply]').click(); await tick();
    assert.equal(ctx.saved().journeyPlan.first.housing, 'apartment');
    assert.equal(ctx.d.querySelector('[data-housing-type="first"]').value, 'apartment');
});

test('a rerender discards a pending preview and cannot apply a stale change later', async t => {
    const ctx = await fixture(t), saved = ctx.w.localStorage.getItem('jsgPersonalRouteResultV1');
    change(ctx, '#study-months', 24); await tick();
    const staleButton = ctx.d.querySelector('[data-impact-apply]');
    ctx.w.appI18n.changeLanguage('en'); await tick();
    assert.equal(ctx.d.querySelector('.route-impact-dialog'), null);
    staleButton.click(); await tick();
    assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'), saved);
    assert.equal(ctx.d.querySelector('#study-months').value, '12');
    assert.deepEqual(ctx.errors, []);
});

test('several synchronous edits form one preview and save the final candidate only once', async t => {
    const ctx = await fixture(t);
    change(ctx, '#study-months', 24); change(ctx, '#study-start', '2029-04'); change(ctx, '#study-flight', 150000);
    await tick(); assert.equal(ctx.d.querySelectorAll('.route-impact-dialog').length, 1);
    ctx.d.querySelector('[data-impact-apply]').click(); await tick();
    assert.equal(ctx.saved().studyPlan.months, 24); assert.equal(ctx.saved().studyPlan.start, '2029-04'); assert.equal(ctx.saved().targetDate, '2029-04');
    assert.equal(ctx.saved().studyPlan.flight, 150000); assert.deepEqual(ctx.errors, []);
});

test('preview treats school names as text, not executable markup', async t => {
    const ctx = await fixture(t);
    ctx.w.JSGGuideCatalog = { ...ctx.w.JSGGuideCatalog, campusName: () => '<img src=x onerror=alert(1)>' };
    change(ctx, '#study-city', 'Osaka'); await tick();
    const dialog = ctx.d.querySelector('.route-impact-dialog');
    assert.ok(dialog?.open); assert.equal(dialog.querySelector('img, script'), null);
    assert.ok(dialog.textContent.includes('<img src=x onerror=alert(1)>'));
    assert.deepEqual(ctx.errors, []);
});

test('month typing is not committed or previewed before change; ordinary money inputs remain direct', async t => {
    const ctx = await fixture(t), field = ctx.d.querySelector('#study-start');
    field.value = '2029-04'; field.dispatchEvent(new ctx.w.Event('input', { bubbles: true })); await tick();
    assert.equal(ctx.d.querySelector('.route-impact-dialog'), null);
    assert.equal(ctx.saved().studyPlan.start, '2028-04');
    change(ctx, '#study-flight', 123456); await tick();
    assert.equal(ctx.d.querySelector('.route-impact-dialog'), null);
    assert.equal(ctx.saved().studyPlan.flight, 123456);
    field.dispatchEvent(new ctx.w.Event('change', { bubbles: true })); await tick();
    assert.ok(ctx.d.querySelector('.route-impact-dialog')?.open);
});
