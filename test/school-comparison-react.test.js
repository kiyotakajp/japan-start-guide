import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';
import {browserFixtures} from './helpers/browser-fixtures.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, adapter] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'assets/js/school-compare.js'].map(read));
const pages=browserFixtures(),copySource=(await read('frontend/route/school-comparison-copy.ts')).replace('export const copy =','const copy =').replace(' as const;',';');
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const answers = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 1500000, targetDate: '2027-04', studyTarget: 'language', languagePath: 'school', careerPlan: { enabled: false }, studyPlan: { version: 2, school: '', confirmed: false, city: 'Kyoto', months: 24, start: '2027-04', tuition: null, rent: 41000, living: 64000, flight: 100000, setup: 150000, funds: 1500000, reserve: 15, housing: 'dorm', continuation: { enabled: false } } };
function fixture(t, language = 'en', full = true) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = pages.track(new JSDOM(full ? html : '<main><section></section></main>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console })); t.after(() => dom.window.close());
  const w = dom.window, d = w.document; w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(answers));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error)); for (const source of full ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  const change = (field, value) => { field.value = value; field.dispatchEvent(new w.Event('change', { bubbles: true })); };
  return { dom, w, d, errors, change, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}
function open(ctx) {
  ctx.w.JSGRouteFlow.goPage('school');
  for (const id of ['language-0', 'language-10', 'language-5']) ctx.change(ctx.d.querySelector('[data-compare-focus="add"]'), id);
  ctx.d.querySelector('[data-compare-focus="open"]').click();
}
for (const language of ['ru', 'en', 'jp']) test(`React comparison preserves exact quotes, explicit actions and unchanged route during inspection (${language})`, async t => {
  const ctx = fixture(t, language), { w, d, change, errors } = ctx; await tick(); const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); open(ctx);
  const root = d.querySelector('[data-school-comparison-root]'); assert.equal(d.querySelectorAll('[data-school-comparison-root]').length, 1);
  change(root.querySelector('[data-compare-focus="programme-language-0"]'), 'isi-kyoto'); change(root.querySelector('[data-compare-focus="programme-language-10"]'), 'arc-kyoto'); change(root.querySelector('[data-compare-focus="programme-language-5"]'), 'minsai-reference-academic');
  const total = id => Number(root.querySelector(`[data-comparison-school="${id}"] .compare-total strong`).firstChild.textContent.replace(/\D/g, ''));
  assert.equal(total('language-0'), 5359000); assert.equal(total('language-5'), 5231350);
  const details = root.querySelector('details'); details.open = true; const expense = root.querySelector('[data-compare-focus="expense-rent"]'); expense.focus(); change(expense, '60000');
  assert.equal(root.querySelector('details'), details); assert.equal(details.open, true); assert.equal(d.activeElement, expense); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  root.querySelector('[data-compare-choose="language-0"]').click(); assert.equal(ctx.saved().studyPlan.school, 'language-0'); assert.equal(ctx.saved().studyPlan.rent, 60000); assert.equal(ctx.saved().studyPlan.tuition, 1890000);
  assert.equal(root, d.querySelector('[data-school-comparison-root]')); assert.equal(details.open, true); if (language !== 'ru') assert.doesNotMatch(root.textContent, /[А-Яа-яЁё]/); assert.deepEqual(errors, []);
});
test('comparison native fields commit once, live locks are checked and retired hosts cannot revive', t => {
  const ctx = fixture(t, 'en', false), { w, d, change, errors } = ctx;
  runInContext(copySource+';globalThis.comparisonCopy=copy;', ctx.dom.getInternalVMContext());
  const packet = { language: 'en', copy: w.comparisonCopy.en, city: 'Kyoto', start: '2027-04', months: 24, status: '', expanded: true, busy: false,
    available: [{ id: 'language-0', name: 'School A' }, { id: 'language-10', name: 'School B' }, { id: 'language-5', name: 'School C' }], selected: ['language-0', 'language-10'],
    expenses: ['rent', 'living', 'flight', 'setup', 'reserve'].map(key => ({ key, value: 0, origin: 'ownValue', invalid: false })),
    cards: ['language-0', 'language-10'].map(id => ({ id, name: id, summary: null, programme: '', options: [], quote: { status: 'unsupported' }, calculation: { missing: ['tuition'], budget: null }, facts: [], website: 'https://school.example', receipt: null })) };
  const host = d.querySelector('section'), calls = []; let busy = false;
  const binding = w.JSGRouteLanguages.mountSchoolComparison(host, { busy: () => busy, toggle: (id, checked) => calls.push([id, checked]), expand: () => calls.push('expand'), expense: (key, value) => calls.push([key, value]), programme: () => assert.fail('Unavailable programme'), terms: () => calls.push('terms'), choose: id => calls.push(id) });
  assert.equal(w.JSGRouteLanguages.mountSchoolComparison(host, null), binding); binding.update(packet);
  change(host.querySelector('[data-compare-focus="expense-rent"]'), '0'); assert.equal(calls.length, 1); assert.deepEqual(calls[0], ['rent', '0']);
  const button = host.querySelector('[data-compare-choose]'); busy = true; button.click(); assert.equal(calls.length, 1); busy = false; button.click(); assert.equal(calls.length, 2);
  binding.update({ ...packet, busy: true }); button.click(); assert.equal(calls.length, 2); const add = host.querySelector('[data-compare-focus="add"]'); change(add, 'bad'); assert.equal(calls.length, 2);
  w.JSGRouteLanguages.unmount(host); button.click(); change(add, 'language-5'); assert.equal(calls.length, 2); assert.equal(binding.active(), false); assert.equal(binding.update(null), false); assert.equal(w.JSGRouteLanguages.mountSchoolComparison(host, null).update(null), false); assert.deepEqual(errors, []);
});
test('comparison currency actions use current amounts and visitor helpers leave React DOM alone', async t => {
  const ctx = fixture(t), { w, d, change, errors } = ctx; await tick(); open(ctx); const root = d.querySelector('[data-school-comparison-root]');
  change(root.querySelector('[data-compare-focus="programme-language-0"]'), 'isi-kyoto'); const before = root.innerHTML, saved = w.localStorage.getItem('jsgPersonalRouteResultV1');
  w.fetch = async () => ({ ok: false }); runInContext(await read('assets/js/visitor-tools.js'), ctx.dom.getInternalVMContext()); await new Promise(resolve => setTimeout(resolve, 25)); assert.equal(root.innerHTML, before);
  root.querySelector('.compare-total .visitor-price').click(); assert.equal(d.getElementById('currencyConverter').open, true); assert.equal(Number(d.querySelector('#currencyConverter [name="yen"]').value), 5359000); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), saved); assert.deepEqual(errors, []);
});
test('retained comparison buttons cannot edit a new city or a result rebuilt in another language', async t => {
  const ctx = fixture(t), { w, d, change, errors } = ctx; await tick(); open(ctx);
  const oldRoot = d.querySelector('[data-school-comparison-root]'); change(oldRoot.querySelector('[data-compare-focus="programme-language-0"]'), 'isi-kyoto'); const button = oldRoot.querySelector('[data-compare-choose]');
  change(d.getElementById('study-city'), 'Osaka'); button.click(); assert.equal(ctx.saved().studyPlan.city, 'Osaka'); assert.equal(ctx.saved().studyPlan.school, '');
  w.appI18n.changeLanguage('jp'); await tick(); assert.equal(oldRoot.isConnected, false); button.click(); assert.equal(ctx.saved().studyPlan.school, ''); assert.equal(d.querySelectorAll('.compare-selected button').length, 0); assert.deepEqual(errors, []);
});
test('comparison adapter no longer builds/decorates DOM children or invokes the legacy receipt renderer', () => {
  assert.doesNotMatch(adapter, /replaceChildren|new Option|\.append\(|\.innerHTML|\.receipt\(/); assert.match(adapter, /mountSchoolComparison/); assert.match(adapter, /comparisonData/);
  for (const file of ['route-languages.js', 'school-compare.js', 'tuition-estimate.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;comparison=react-v1'), file);
});
