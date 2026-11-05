import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, adapter] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'assets/js/journey-housing.js'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const answers = { goal: 'study', city: 'tokyo', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 2000000, targetDate: '2028-04', studyTarget: 'language', languagePath: 'school',
  studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Tokyo', months: 12, start: '2028-04', housing: 'dorm', tuition: 900000, feeMode: 'manual', rent: 57000, living: 64000, flight: 100000, setup: 200000, funds: 2000000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: true, type: 'college', school: 'college-0', city: 'Kyoto', months: 24, start: '2029-04', fullTuition: 2600000, transition: 0, transitionScope: 'exams' } },
  careerPlan: { enabled: true, workTarget: 'company', city: 'tokyo', regions: { field: 'software', specialty: 'embedded' } }, journeyPlan: { work: { months: 3 } } };
function fixture(t, language = 'en', full = true) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(full ? html : '<main><section id="housing"></section><div id="report"></div></main>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console }); t.after(() => dom.window.close());
  const w = dom.window, d = w.document; w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(answers));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error)); for (const source of full ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  const change = (field, value) => { field.value = value; field.dispatchEvent(new w.Event('change', { bubbles: true })); };
  return { dom, w, d, errors, change, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}
for (const language of ['ru', 'en', 'jp']) test(`React housing and read-only report preserve model amounts, sources and unchanged answers (${language})`, async t => {
  const ctx = fixture(t, language), { w, d, errors } = ctx; await tick(); w.JSGRouteFlow.goPage('housing'); const before = w.localStorage.getItem('jsgPersonalRouteResultV1'), model = w.JSGJourneyPlan.calculate(ctx.saved()), host = d.querySelector('.journey-auto-housing[data-journey-housing-root]'), report = d.querySelector('.journey-housing-report [data-journey-housing-root]');
  assert.ok(host && report); assert.equal(host.querySelectorAll('select[data-housing-type]').length, 3); assert.equal(report.querySelector('button,select,input,label,details,[id]'), null);
  for (const root of [host, report]) for (const stage of model.housing) for (const key of ['rent', 'utilities', 'management', 'monthly', 'setup', 'upfront', 'renewal', 'total']) assert.equal(Number(root.querySelector(`[data-housing-stage="${stage.key}"] [data-housing-cost="${key}"] strong`).textContent.replace(/\D/g, '')), stage[key]);
  assert.equal(report.querySelector('.housing-total-price strong').textContent, host.querySelector('.housing-total-price strong').textContent);
  const details = host.querySelector('.housing-stage-source'); details.open = true; w.JSGRouteFlow.goPage('plan'); w.JSGRouteFlow.goPage('housing'); assert.equal(details.isConnected, true); assert.equal(details.open, true); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  if (language !== 'ru') assert.doesNotMatch(host.textContent + report.textContent, /[А-Яа-яЁё]/); assert.deepEqual(errors, []);
});
test('React housing preserves preview/cancel semantics, native focus and the print report after explicit confirmation', async t => {
  const ctx = fixture(t), { w, d, change, errors } = ctx; await tick(); w.JSGRouteFlow.goPage('housing'); const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  const field = d.querySelector('[data-housing-type="first"]'); field.focus(); change(field, 'apartment'); await tick(); assert.equal(d.querySelector('.route-impact-dialog').open, true); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  d.querySelector('[data-impact-cancel]').click(); await tick(); assert.equal(d.querySelector('[data-housing-type="first"]').value, 'dorm'); assert.equal(d.activeElement.id, 'journey-housing-type-first');
  const current = d.querySelector('[data-housing-type="first"]'); current.focus(); change(current, 'apartment'); await tick(); d.querySelector('[data-impact-apply]').click(); await tick(); assert.equal(ctx.saved().journeyPlan.first.housing, 'apartment'); assert.equal(d.querySelector('[data-housing-type="first"]').value, 'apartment');
  const report = d.querySelector('.journey-housing-report'); report.open = false; w.dispatchEvent(new w.Event('beforeprint')); assert.equal(report.open, true); w.dispatchEvent(new w.Event('afterprint')); assert.equal(report.open, false); assert.equal(report.querySelector('button,select'), null); assert.deepEqual(errors, []);
});
test('housing bindings enforce current save locks and retire both roots without reviving old actions', t => {
  const ctx = fixture(t, 'en', false), { w, d, change, errors } = ctx;
  runInContext(`${adapter.slice(adapter.indexOf('    const copy='), adapter.indexOf('    const node='))}${adapter.slice(adapter.indexOf('    const designCopy ='), adapter.indexOf('    function mount('))};globalThis.housingCopy=copy;globalThis.housingDesign=designCopy;`, ctx.dom.getInternalVMContext());
  const stage = { key: 'first', type: 'dorm', city: 'Kyoto', cityLabel: 'Kyoto', fromLabel: '', months: 12, start: '', end: null, rent: 40000, utilities: 0, management: 0, monthly: 40000, setup: 0, upfront: 40000, renewal: 0, total: 480000, source: 'https://school.example', checked: '2026-10-22', basis: 'Planning', note: null, moving: null };
  const packet = { language: 'en', copy: w.housingCopy.en, design: w.housingDesign.en, busy: false, stages: [stage], incomplete: false, approximate: true, overlap: null, total: 480000, gap: null, sources: [] };
  const host = d.getElementById('housing'), report = d.getElementById('report'), calls = []; let busy = false;
  w.addEventListener('jsg:convert-yen', event => calls.push(event.detail.text));
  const actions = { busy: () => busy, type: (key, value) => calls.push([key, value]), buffer: () => assert.fail('No work stage') }, binding = w.JSGRouteLanguages.mountJourneyHousing(host, report, actions);
  assert.equal(w.JSGRouteLanguages.mountJourneyHousing(host, report, null), binding); binding.update(packet); const field = host.querySelector('select'), button = host.querySelector('.housing-convert');
  busy = true; change(field, 'apartment'); button.click(); assert.equal(calls.length, 0); busy = false; change(field, 'share'); button.click(); assert.equal(calls.length, 2); assert.equal(calls[1], '40000 JPY');
  binding.update({ ...packet, busy: true }); change(field, 'apartment'); button.click(); assert.equal(calls.length, 2);
  w.JSGRouteLanguages.unmount(report); assert.equal(binding.active(), false); assert.equal(binding.update(null), false); change(field, 'apartment'); button.click(); assert.equal(calls.length, 2); assert.equal(w.JSGRouteLanguages.mountJourneyHousing(host, report, null).update(null), false); w.JSGRouteLanguages.unmount(host); assert.deepEqual(errors, []);
});
test('currency helpers leave React housing and reports untouched, and detached locale-old controls cannot write', async t => {
  const ctx = fixture(t), { w, d, errors, change } = ctx; await tick(); w.JSGRouteFlow.goPage('housing'); const host = d.querySelector('.journey-auto-housing'), report = d.querySelector('.journey-housing-report'), before = host.innerHTML, beforeReport = report.innerHTML, saved = w.localStorage.getItem('jsgPersonalRouteResultV1');
  w.fetch = async () => ({ ok: false }); runInContext(await read('assets/js/visitor-tools.js'), ctx.dom.getInternalVMContext()); await new Promise(resolve => setTimeout(resolve, 25)); assert.equal(host.innerHTML, before); assert.equal(report.innerHTML, beforeReport);
  const button = host.querySelector('.housing-convert'); button.click(); assert.equal(d.getElementById('currencyConverter').open, true); assert.equal(Number(d.querySelector('#currencyConverter [name="yen"]').value), Number(button.dataset.yen)); d.querySelector('.visitor-close').click();
  const field = host.querySelector('select'); w.appI18n.changeLanguage('jp'); await tick(); assert.equal(host.isConnected, false); change(field, 'apartment'); button.click(); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), saved); assert.equal(d.querySelectorAll('.journey-auto-housing [data-journey-housing-root]').length, 0); assert.equal(d.querySelectorAll('.journey-auto-housing[data-journey-housing-root]').length, 1); assert.deepEqual(errors, []);
});
test('housing card and cloned-report DOM builders are removed; cache revisions cover both halves of the bridge', () => {
  assert.doesNotMatch(adapter, /cards\.replaceChildren|cards\.cloneNode|total\.cloneNode|reportBody\.replaceChildren|new Option|button\.dataset\.yen/); assert.match(adapter, /mountJourneyHousing/);
  for (const file of ['route-languages.js', 'journey-housing.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;housing=react-v1'), file); assert.ok(bundle.includes('mountJourneyHousing'));
});
