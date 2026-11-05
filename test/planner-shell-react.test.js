import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, hostSource, quizSource] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'frontend/route/planner-runtime.ts', 'frontend/route/quiz-adapter.ts'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const data = (language = 'en') => ({ language, intro: { eyebrow: 'YOUR PATH', title: 'Your first step', text: 'Choose your own route', privacy: 'No automatic account write' }, validation: 'Required answers', login: 'Sign in', failed: 'Could not read' });
function fixture(t, full = false, language = 'en', account) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const minimal = '<main><div class="route-intro"></div><section class="route-app" aria-busy="true"><div id="routeStartup"></div><div class="route-progress-wrap" hidden></div><form hidden inert><p id="routeFormError" role="alert" hidden></p></form><section id="routeResult" hidden></section></section></main>';
  const dom = new JSDOM(full ? html : minimal, { url: `https://guide.example/personal-route.html${full ? '?saved=travel&keep=yes#result' : ''}`, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console }); t.after(() => dom.window.close());
  const w = dom.window, d = w.document; w.localStorage.setItem('siteLanguage', language); w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'work', workTarget: 'company', japanese: 'n2', __question: 'workTarget' }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.JapanStartAccount = account; w.addEventListener('error', event => errors.push(event.error)); for (const source of full ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  return { dom, w, d, errors, form: d.querySelector('form'), result: d.getElementById('routeResult') };
}

test('shell binding owns loading, intro, errors and lazy storage warnings while retaining button focus and native startup locks', t => {
  const { w, d, form, result, errors } = fixture(t), counts = { continue: 0, ready: 0 }, api = w.JSGRouteLanguages;
  const shell = api.mountPlannerShell(form, result, data(), { onContinue: () => counts.continue++, onReady: () => counts.ready++ });
  assert.equal(api.mountPlannerShell(form, result, null, {}), shell); assert.equal(d.getElementById('routeStorageWarning'), null); assert.equal(form.hidden, true); assert.equal(form.hasAttribute('inert'), true);
  shell.loading(true); const button = d.querySelector('[data-route-start-local]'); button.focus(); shell.localize(data('jp')); assert.equal(d.activeElement, button); assert.equal(d.querySelector('[data-route-start-local]'), button); button.click(); assert.equal(counts.continue, 1);
  shell.notice('login'); assert.equal(d.querySelector('#routeFormError a').getAttribute('href'), 'account.html#saved'); shell.storageWarning(); shell.storageWarning(); assert.equal(d.querySelectorAll('#routeStorageWarning').length, 1); assert.doesNotMatch(d.getElementById('routeStorageWarning').textContent, /[А-Яа-яЁё]/);
  shell.ready(); shell.ready(); assert.equal(form.hidden, false); assert.equal(form.hasAttribute('inert'), false); assert.equal(d.getElementById('routeStartup').hidden, true); assert.equal(d.querySelector('.route-app').getAttribute('aria-busy'), 'false'); assert.equal(counts.ready, 1); button.click(); assert.equal(counts.continue, 1);
  assert.equal(d.querySelector('[data-summary-root]'), null); assert.equal(d.querySelector('[data-planner-shell-root] [data-route-copy]'), null); assert.deepEqual(errors, []);
});

test('literal errors cannot execute markup or survive a different locale; typed notices relocalize and saved results never flash the quiz', t => {
  const { w, d, form, result, errors } = fixture(t), shell = w.JSGRouteLanguages.mountPlannerShell(form, result, data(), { onContinue() {}, onReady: () => assert.fail('Result must stay visible') });
  shell.error('<img src=x onerror=alert(1)>'); assert.equal(d.querySelector('#routeFormError img'), null); assert.equal(d.getElementById('routeFormError').hidden, false);
  shell.localize(data('jp')); assert.equal(d.getElementById('routeFormError').hidden, true); shell.notice('timeout'); assert.doesNotMatch(d.getElementById('routeFormError').textContent, /[А-Яа-яЁё]/);
  result.hidden = false; shell.ready(); assert.equal(form.hidden, true); assert.equal(d.querySelector('.route-progress-wrap').hidden, true); assert.equal(result.hidden, false); assert.deepEqual(errors, []);
});

test('shell retirement cancels its owner once and cannot recreate roots or accept stale continuation actions', t => {
  const { w, d, form, result, errors } = fixture(t), counts = { retired: 0, continued: 0 }, shell = w.JSGRouteLanguages.mountPlannerShell(form, result, data(), { onContinue: () => counts.continued++, onReady() {}, onRetire: () => counts.retired++ });
  shell.loading(true); const button = d.querySelector('[data-route-start-local]'); w.JSGRouteLanguages.unmount(d.querySelector('.route-intro')); button.click(); assert.equal(counts.continued, 0); assert.equal(counts.retired, 1);
  shell.destroy(); shell.destroy(); shell.notice('validation'); shell.storageWarning(); assert.equal(d.getElementById('routeStorageWarning'), null); assert.equal(shell.localize(null), false); assert.equal(w.JSGRouteLanguages.mountPlannerShell(form, result, data(), {}), null); assert.deepEqual(errors, []);
});

test('visitor currency and reading aids cannot modify shell-owned messages or introduction text', async t => {
  const { dom, w, d, form, result, errors } = fixture(t), value = data(), shell = w.JSGRouteLanguages.mountPlannerShell(form, result, { ...value, intro: { ...value.intro, title: '学費 827,500 ¥', text: '留学・アルバイト' } }, { onContinue() {}, onReady() {} });
  shell.error('留学 827,500 ¥'); shell.storageWarning(); const roots = [...d.querySelectorAll('[data-planner-shell-root]')], before = roots.map(root => root.innerHTML);
  w.fetch = async () => ({ ok: false }); runInContext(await read('assets/js/visitor-tools.js'), dom.getInternalVMContext()); await new Promise(resolve => setTimeout(resolve, 25));
  assert.deepEqual(roots.map(root => root.innerHTML), before); assert.equal(d.querySelector('[data-planner-shell-root] .visitor-price,[data-planner-shell-root] .visitor-term'), null); assert.deepEqual(errors, []);
});

for (const language of ['ru', 'en', 'jp']) test(`real planner shell localizes a pending restore, preserves the draft and ignores late answers (${language})`, async t => {
  let resolve; const ctx = fixture(t, true, language, { loadPersonalRoute: () => new Promise(done => { resolve = done; }) }), { w, d, form, errors } = ctx; await tick();
  const button = d.querySelector('[data-route-start-local]'), before = w.localStorage.getItem('jsgPersonalRouteDraftV1'); assert.equal(form.hidden, true); assert.equal(button.hidden, false); button.focus();
  for (const locale of ['jp', 'en', 'ru', language]) {
    w.appI18n.changeLanguage(locale); await tick(); assert.equal(d.querySelector('[data-route-start-local]'), button); assert.equal(d.activeElement, button); assert.equal(w.localStorage.getItem('jsgPersonalRouteDraftV1'), before);
    if (locale !== 'ru') for (const host of d.querySelectorAll('[data-planner-shell-root]')) assert.doesNotMatch(host.textContent, /[А-Яа-яЁё]/);
  }
  button.click(); assert.equal(form.hidden, false); assert.equal(form.dataset.quizQuestion, 'workTarget'); assert.equal(d.activeElement.id, 'quiz-question-workTarget'); assert.equal(w.location.search, '?keep=yes');
  resolve({ goal: 'travel', city: 'tokyo', companions: 'solo', travelStyle: 'classic', tripDays: 7, budget: 350000, targetDate: '2027-04' }); await tick(); assert.equal(form.dataset.quizQuestion, 'workTarget'); assert.equal(ctx.result.hidden, true); assert.equal(w.localStorage.getItem('jsgPersonalRouteDraftV1'), before); assert.deepEqual(errors, []);
});

test('legacy startup, error and intro DOM builders are removed and all collaborating scripts have one shell revision', () => {
  assert.doesNotMatch(hostSource, /async function restore\(|function startupCopy|function finishStartup|function renderStartup|startupComplete|savedRestore|error\.textContent|error\.replaceChildren/);
  assert.doesNotMatch(quizSource, /route-intro h1|routeFormError|error\.textContent/); assert.match(hostSource, /createPlannerRestore\(/); assert.match(hostSource, /shell\.localize\(shellData\(\)\)/);
  for (const file of ['route-languages.js', 'personal-route.js', 'route-quiz.js', 'visitor-tools.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;shell=react-v1'), file);
});
