import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [bundle, html, fees, bridge, visitors] = await Promise.all(['dist/client/assets/route-languages.js', 'personal-route.html', 'assets/js/school-fees.js', 'assets/js/school-fees-ui.js', 'assets/js/visitor-tools.js'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const state = () => ({ city: 'Tokyo', months: 24, start: '2027-04', feeOption: 'arc-tokyo', feeMode: '', tuition: null });
const base = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 3000000, targetDate: '2027-04', studyTarget: 'language', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Kyoto', months: 24, start: '2027-04', housing: 'dorm', tuition: 1750000, feeMode: 'manual', feeOption: 'isi-kyoto', rent: 41000, living: 64000, flight: 100000, setup: 200000, funds: 3000000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: false } }, careerPlan: { enabled: false } };
function fixture(t, full = false, language = 'en', account) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const markup = '<main><form class="study-config"><fieldset><div class="study-fields"></div></fieldset><fieldset><div class="study-fields"><div class="study-wide"><label><input name="tuition"><small id="study-tuition-hint">old hint</small></label></div></div></fieldset></form></main>';
  const dom = new JSDOM(full ? html : markup, { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(base));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.fetch = async () => { throw new Error('offline test'); }; w.addEventListener('error', event => errors.push(event.error));
  let writes = 0; w.JapanStartAccount = account ?? { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true };
  for (const source of full ? sources : [fees, bundle, bridge]) runInContext(source, dom.getInternalVMContext());
  return { dom, w, d, errors, form: d.querySelector('.study-config'), writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}

test('fee programme is a native single-value field, with stable identity/focus and no synthetic input events', t => {
  const { w, d, form, errors } = fixture(t), value = state(); let changes = 0;
  const ui = w.JSGSchoolFeesUI.mount(form, value, () => 'ARC Tokyo Japanese Language School', 'en', () => {});
  const field = form.elements.feeOption; field.focus(); assert.equal(form.elements.tuition.value, '1771215');
  form.addEventListener('change', event => { changes++; value.feeOption = event.target.value; ui.change('feeOption'); });
  field.value = 'arc-shinjuku'; field.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(changes, 1); assert.equal(form.elements.feeOption, field); assert.equal(d.activeElement, field); assert.equal(form.elements.tuition.value, '1785515');
  assert.deepEqual([...new w.FormData(form).getAll('feeOption')], ['arc-shinjuku']);
  const label = field.closest('label'), holder = d.createElement('div'); form.append(holder); holder.append(label); ui.change('start');
  assert.equal(form.elements.feeOption, field); assert.equal(changes, 1); assert.equal(d.querySelectorAll('[data-study-fees-root]').length, 3); assert.deepEqual(errors, []);
});

test('manual tariff action notifies once, checks all live locks and cannot run after root cleanup', t => {
  const { w, d, form, errors } = fixture(t), value = { ...state(), tuition: 100, feeMode: 'manual' }; let notifications = 0;
  const ui = w.JSGSchoolFeesUI.mount(form, value, () => 'ARC Tokyo Japanese Language School', 'en', () => { notifications++; });
  const action = d.querySelector('[data-apply-tariff]');
  form.elements.tuition.disabled = true; action.click(); assert.equal(value.tuition, 100); assert.equal(notifications, 0);
  form.elements.tuition.disabled = false; action.click(); action.click(); assert.equal(value.tuition, 1771215); assert.equal(notifications, 1);
  value.tuition = 200; ui.change('tuition'); const stale = d.querySelector('[data-apply-tariff]'), before = JSON.stringify(value);
  w.JSGRouteLanguages.unmountSummaries(form); stale.click(); ui.change('start'); assert.equal(ui.useOfficial(), false);
  assert.equal(JSON.stringify(value), before); assert.equal(notifications, 1); assert.equal(d.querySelectorAll('.study-tariff > *,#study-feeOption,#study-tuition-hint > *').length, 0); assert.deepEqual(errors, []);
});

for (const language of ['ru', 'en', 'jp']) test(`manual-to-official follows the existing change preview and survives localization/step moves (${language})`, async t => {
  const ctx = fixture(t, true, language); await tick(); const { w, d, errors } = ctx;
  assert.equal(d.getElementById('study-tuition').value, '1750000'); const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  const field = d.getElementById('study-feeOption'), host = d.querySelector('.study-tariff'), disclosure = host.closest('details'); disclosure.open = true;
  w.JSGRouteFlow.goPage('dates'); w.JSGRouteFlow.goPage('school'); assert.equal(d.getElementById('study-feeOption'), field); assert.equal(disclosure.open, true); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  d.querySelector('[data-apply-tariff]').click(); await tick();
  if (d.querySelector('[data-impact-apply]')) { assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); d.querySelector('[data-impact-apply]').click(); await tick(); }
  assert.equal(ctx.saved().studyPlan.tuition, 1890000); assert.equal(ctx.saved().studyPlan.feeMode, 'official'); assert.equal(ctx.saved().studyPlan.feeOption, 'isi-kyoto');
  const committed = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), committed); assert.equal(d.getElementById('study-tuition').value, '1890000');
  assert.equal(d.querySelector('.study-tariff a').href, 'https://sm.isi-education.com/en/long/'); assert.equal(d.querySelector('[data-apply-tariff]'), null);
  assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});

test('tariff action cannot change a shared plan during an account save', async t => {
  let release; const pending = new Promise(resolve => { release = resolve; });
  const ctx = fixture(t, true, 'en', { ready: Promise.resolve(true), saveItem: () => pending, saveChecklistItems: async () => true }); await tick(); const { w, d, errors } = ctx;
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); d.querySelector('[data-save-route]').click(); await tick();
  assert.equal(d.querySelector('.study-config fieldset').disabled, true); d.querySelector('[data-apply-tariff]').click();
  assert.equal(d.getElementById('study-tuition').value, '1750000'); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  release(true); await tick(); assert.equal(d.querySelector('.study-config fieldset').disabled, false); assert.deepEqual(errors, []);
});

test('currency shortcuts keep the existing converter without allowing visitor decorators to mutate React tariff DOM', async t => {
  const ctx = fixture(t, true, 'en'); await tick(); const { w, d, errors } = ctx;
  const root = d.querySelector('.study-tariff'), before = root.innerHTML, saved = w.localStorage.getItem('jsgPersonalRouteResultV1');
  runInContext(visitors, ctx.dom.getInternalVMContext()); await tick(); assert.equal(root.innerHTML, before); assert.equal(root.querySelector('.visitor-term'), null);
  const button = root.querySelector('.study-tariff-total .visitor-price'); button.click(); await tick();
  assert.equal(d.getElementById('currencyConverter').open, true); assert.equal(d.querySelector('#currencyConverter [name="yen"]').value, '1890000');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), saved); assert.equal(ctx.saved().studyPlan.tuition, 1750000); assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});

test('the old tariff script is a compatibility bridge, not a duplicate DOM builder or catalogue', () => {
  assert.doesNotMatch(bridge, /innerHTML|createElement|addEventListener|const labels|function apply|function syncOptions/);
  assert.match(bridge, /JSGRouteLanguages\.mountStudyFees/); assert.match(bridge, /JSGRouteLanguages\.schoolFeeLabel/);
});
