import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [bundle, html] = await Promise.all([read('dist/client/assets/route-languages.js'), read('personal-route.html')]);
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const base = { goal: 'study', city: 'tokyo', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 2000000, targetDate: '2028-04', studyTarget: 'language', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Tokyo', months: 12, start: '2028-04', housing: 'dorm', tuition: 900000, feeMode: 'manual', rent: 57000, living: 64000, flight: 100000, setup: 200000, funds: 2000000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: false } }, careerPlan: { enabled: false }, journeyPlan: { first: { housing: 'dorm' }, work: { months: 3 } } };
function fixture(t, full = false, language = 'ru', account) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(full ? html : '<button id="opener">Open</button><main><section id="routeResult"></section></main>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(base));
  w.localStorage.setItem('unrelated-record', 'keep');
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error));
  let writes = 0; w.JapanStartAccount = account ?? { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true, removeItem: async () => { throw new Error('Account delete is not authorized'); } };
  for (const source of full ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  return { w, d, errors, result: d.getElementById('routeResult'), writes: () => writes };
}
const config = { journey: true, progress: 'Route', back: 'Back', restart: 'Restart', steps: ['school', 'dates', 'plan'].map(title => ({ title, buttonTitle: title, target: title })), next: ['Dates', 'Plan'] };
test('navigation roots survive native layout moves, safely update hints/status and ignore updates after unmount', t => {
  const { w, d, result, errors } = fixture(t), api = w.JSGRouteLanguages, picks = [];
  const ui = api.mountFlowNavigation(result, config, { current: 0, busy: false, heading: 'School', hint: 'Choose' }, { onNavigate: value => picks.push(value), onRestart() {} });
  const left = d.createElement('div'); result.append(left); left.append(result.querySelector('.flow-heading'), result.querySelector('.flow-hint'), result.querySelector('.flow-status'));
  ui.hint('<img src=x>'); ui.status('Check dates'); ui.level(1); assert.equal(left.querySelector('img'), null); assert.equal(left.querySelector('.flow-heading').getAttribute('aria-level'), '1');
  result.querySelector('[data-flow-step="1"]').click(); assert.deepEqual(picks, [1]);
  ui.update({ current: 1, busy: false, heading: 'Dates', hint: 'Start month' }); ui.focus(); assert.equal(d.activeElement, left.querySelector('.flow-heading'));
  assert.equal(left.querySelector('.flow-status').textContent, 'Check dates'); assert.equal(result.querySelectorAll('[aria-current="step"]').length, 1);
  api.unmountSummaries(result); assert.equal(api.flowNavigationFor(result), null); assert.equal(ui.hint('Stale'), false); assert.equal(ui.update({ current: 2, busy: false, heading: 'Stale', hint: '' }), false);
  assert.deepEqual(errors, []);
});
test('reset confirmation is singleton, localizes in place, returns focus and never confirms on Escape/native close', t => {
  const { w, d, errors } = fixture(t), api = w.JSGRouteLanguages, opener = d.getElementById('opener');
  let language = 'ru', confirmed = 0; const reset = api.createRouteReset({ language: () => language, busy: () => false, onConfirm: () => { confirmed++; }, onUnavailable() {} });
  opener.focus(); assert.equal(reset.open(), true); assert.equal(reset.open(), false);
  const dialog = d.querySelector('dialog'); assert.equal(d.activeElement, dialog.querySelector('[data-cancel-reset]'));
  language = 'jp'; reset.refresh(); assert.equal(d.querySelector('dialog'), dialog); assert.equal(dialog.open, true); assert.doesNotMatch(dialog.textContent, /[А-Яа-яЁё]/);
  dialog.dispatchEvent(new w.Event('cancel', { cancelable: true })); assert.equal(d.querySelector('dialog'), null); assert.equal(d.activeElement, opener); assert.equal(confirmed, 0);
  reset.open(); d.querySelector('dialog').close(); assert.equal(d.querySelector('dialog'), null); assert.equal(confirmed, 0); assert.deepEqual(errors, []);
});
test('reset confirmation rechecks live busy state and a retired confirm button cannot reset twice', t => {
  const { d, w, errors } = fixture(t); let busy = true, confirmed = 0;
  const reset = w.JSGRouteLanguages.createRouteReset({ language: () => 'en', busy: () => busy, onConfirm: () => { confirmed++; }, onUnavailable() {} });
  assert.equal(reset.open(), false); busy = false; reset.open(); const button = d.querySelector('[data-confirm-reset]');
  busy = true; button.click(); assert.equal(confirmed, 0); assert.equal(d.querySelector('dialog').open, true); reset.refresh(); assert.equal(button.disabled, true);
  busy = false; reset.refresh(); button.click(); button.click(); assert.equal(confirmed, 1); assert.equal(d.querySelector('dialog'), null); assert.deepEqual(errors, []);
});
test('failure to open a native modal reports an error without confirming or changing storage', t => {
  const { w, d, errors } = fixture(t); let confirmed = 0, message = '';
  w.HTMLDialogElement.prototype.showModal = function () { throw new Error('Unavailable'); };
  const reset = w.JSGRouteLanguages.createRouteReset({ language: () => 'jp', busy: () => false, onConfirm: () => { confirmed++; }, onUnavailable: value => { message = value; } });
  assert.equal(reset.open(), false); assert.equal(confirmed, 0); assert.ok(message); assert.equal(d.querySelector('dialog'), null);
  assert.equal(w.localStorage.getItem('unrelated-record'), 'keep'); assert.deepEqual(errors, []);
});
for (const language of ['ru', 'en', 'jp']) test(`planner navigation rejects invalid targets/durations; translated reset cancellation keeps the full plan (${language})`, async t => {
  const { w, d, result, errors, writes } = fixture(t, true, language); await tick(); const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  result.querySelector('[data-flow-step="0"]').click();
  for (const value of [NaN, Infinity, -1, 999, '2', 1.1]) w.JSGRouteFlow.go(value);
  assert.equal(result.dataset.flowStage, '0'); assert.equal(result.querySelectorAll('.flow-progress [aria-current="step"]').length, 1);
  const months = d.getElementById('study-months'); months.value = '48'; w.JSGRouteFlow.goPage('plan'); assert.equal(result.dataset.flowStage, '1'); assert.ok(result.querySelector('.flow-status').textContent);
  months.value = '12'; w.JSGRouteFlow.goPage('dates');
  const edit = result.querySelector('.flow-edit'); edit.focus(); edit.click(); assert.ok(d.querySelector('.route-reset-dialog').open);
  w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp'); assert.equal(d.querySelectorAll('.route-reset-dialog').length, 1);
  assert.doesNotMatch(d.querySelector('.route-reset-dialog').textContent, /[А-Яа-яЁё]/);
  d.querySelector('[data-cancel-reset]').click(); assert.equal(d.activeElement, result.querySelector('.flow-edit'));
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); assert.equal(writes(), 0);
  result.querySelector('.flow-edit').click(); d.querySelector('[data-confirm-reset]').click(); await tick();
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), null); assert.equal(w.localStorage.getItem('unrelated-record'), 'keep'); assert.equal(writes(), 0); assert.deepEqual(errors, []);
});
test('an open confirmation cannot reset during a pending account save and all navigation buttons stay locked', async t => {
  let release; const pending = new Promise(resolve => { release = resolve; });
  const { w, d, result, errors } = fixture(t, true, 'ru', { ready: Promise.resolve(true), saveItem: () => pending, saveChecklistItems: async () => true }); await tick();
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); result.querySelector('.flow-edit').click(); result.querySelector('[data-save-route]').click(); await tick();
  assert.equal(d.querySelector('[data-confirm-reset]').disabled, true); d.querySelector('[data-confirm-reset]').click();
  for (const button of result.querySelectorAll('.flow-progress button, .flow-controls button')) assert.equal(button.disabled, true);
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); d.querySelector('[data-cancel-reset]').click(); release(true); await tick();
  assert.equal(result.querySelector('[data-flow-step="0"]').disabled, false); assert.equal(result.querySelector('.route-login-link').dataset.routeSaved, 'true'); assert.deepEqual(errors, []);
});
