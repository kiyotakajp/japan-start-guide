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
const base = { goal: 'study', city: 'tokyo', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 2000000, targetDate: '2028-04', studyTarget: 'language', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Tokyo', months: 12, start: '2028-04', housing: 'dorm', tuition: 900000, feeMode: 'manual', rent: 57000, living: 64000, flight: 100000, setup: 200000, funds: 2000000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: true, type: 'college', school: 'college-0', city: 'Kyoto', months: 24, startMode: 'auto', start: '2029-04' } }, careerPlan: { enabled: true, workTarget: 'company', city: 'tokyo', regions: { field: 'software', specialty: 'any' } }, journeyPlan: { first: { housing: 'dorm' }, work: { months: 3 } } };
const data = () => ({ months: 12, allowed: [6, 12, 24], language: true, durationLabel: 'Duration', month: 'months', description: 'Language course', start: '2028-04', startLabel: 'Arrival', dateHint: 'Unknown is allowed', dateLater: 'Later', copy: { title: 'Language school', languageLabel: 'Language duration', details: 'More', history: 'History', next: 'Next', source: 'Official', checked: 'Checked', revise: 'Revise', invalid: 'Invalid duration' } });
function fixture(t, full = false, language = 'ru', patch = {}, account) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(full ? html : '<form class="study-config"><fieldset><div class="study-fields"><span data-study-timing-slot></span></div></fieldset></form>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify({ ...base, ...patch }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error));
  let writes = 0; w.JapanStartAccount = account ?? { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true };
  for (const source of full ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  return { w, d, errors, form: d.querySelector('.study-config'), writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}
test('React timing fields retain native FormData/events and a deferral produces only one explicit callback', t => {
  const { w, d, form, errors } = fixture(t), api = w.JSGRouteLanguages, value = data(); let events = 0, clears = 0;
  const ui = api.mountStudyTiming(form, value, { onLater() { clears++; value.start = ''; ui.update(value); } });
  const changed = event => { events++; value[event.target.name === 'months' ? 'months' : 'start'] = event.target.name === 'months' ? Number(event.target.value) : event.target.value; ui.update(value); };
  form.addEventListener('change', changed); form.addEventListener('input', changed);
  form.elements.months.value = '24'; form.elements.months.dispatchEvent(new w.Event('change', { bubbles: true })); assert.equal(events, 1); assert.equal(value.months, 24);
  form.elements.start.value = '2029-04'; form.elements.start.dispatchEvent(new w.Event('input', { bubbles: true })); assert.equal(events, 2); assert.equal(value.start, '2029-04');
  const native = new w.FormData(form); assert.equal(native.getAll('months').length, 1); assert.equal(native.getAll('start').length, 1); assert.equal(native.get('start'), '2029-04');
  d.querySelector('[data-date-later]').click(); assert.equal(clears, 1); assert.equal(events, 2); assert.equal(form.elements.start.value, '');
  value.start = '2029-04'; ui.update(value); form.querySelector('fieldset').disabled = true; d.querySelector('[data-date-later]').click(); assert.equal(clears, 1); assert.deepEqual(errors, []);
  api.unmountSummaries(form);
});
test('movable label hosts keep their native field identity, preserve disclosure inspection and cannot resurrect retired roots', t => {
  const { w, d, form, errors } = fixture(t), api = w.JSGRouteLanguages, value = data(); const ui = api.mountStudyTiming(form, value, { onLater() {} });
  const field = form.elements.months, label = field.closest('label'), details = form.querySelector('details'), extra = d.createElement('div'); details.open = true; form.append(extra); extra.append(label);
  ui.update({ ...value, months: 48 }); assert.equal(form.elements.months, field); assert.equal(field.value, '48'); assert.equal(field.validity.valid, false); assert.equal(details.open, true);
  assert.equal(form.querySelector('[data-study-duration]').classList.contains('is-invalid'), true);
  api.unmountSummaries(form); assert.equal(ui.update(value), false); assert.equal(label.childElementCount, 0); assert.deepEqual(errors, []);
});
for (const language of ['ru', 'en', 'jp']) test(`timing changes preview before commit, propagate automatic study/work dates and preserve unknown arrival (${language})`, async t => {
  const ctx = fixture(t, true, language), { w, d, errors } = ctx; await tick(); const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  const months = d.getElementById('study-months'); months.value = '24'; months.dispatchEvent(new w.Event('change', { bubbles: true })); await tick();
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); assert.ok(d.querySelector('[data-impact-apply]'));
  d.querySelector('[data-impact-apply]').click(); await tick(); let saved = ctx.saved();
  assert.equal(saved.studyPlan.months, 24); assert.equal(saved.studyPlan.school, 'language-0'); assert.equal(saved.studyPlan.city, 'Tokyo');
  const stages = w.JSGRouteImpact.describe(saved).stages; assert.equal(stages.find(stage => stage.key === 'second').start, '2030-04'); assert.equal(stages.find(stage => stage.key === 'work').start, '2032-04');
  const committed = w.localStorage.getItem('jsgPersonalRouteResultV1'); d.querySelector('[data-date-later]').click(); await tick(); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), committed);
  d.querySelector('[data-impact-apply]').click(); await tick(); saved = ctx.saved(); assert.equal(saved.targetDate, ''); assert.equal(saved.targetUnknown, true); assert.equal(saved.studyPlan.start, '');
  assert.equal(d.getElementById('study-start').value, ''); assert.equal(d.querySelector('[data-date-later]').hidden, true);
  const unknown = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), unknown); assert.equal(d.getElementById('study-start').value, ''); assert.equal(d.getElementById('study-months').value, '24');
  assert.equal(d.querySelectorAll('[data-study-timing-root]').length, 3); assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});
test('incompatible saved language duration remains visible and cannot be saved until explicitly corrected', async t => {
  const ctx = fixture(t, true, 'ru', { studyPlan: { ...base.studyPlan, months: 48, continuation: { enabled: false } }, careerPlan: { enabled: false } }); await tick(); const { d, errors } = ctx;
  const field = d.getElementById('study-months'); assert.equal(field.value, '48'); assert.equal(field.selectedOptions[0].disabled, true); assert.equal(field.validity.valid, false);
  d.querySelector('[data-save-route]').click(); await tick(); assert.equal(ctx.writes(), 0); assert.match(d.querySelector('.route-save-status').textContent, /24/); assert.deepEqual(errors, []);
});
test('date deferral is blocked throughout an account request, including inherited disabled fieldsets', async t => {
  let release; const pending = new Promise(resolve => { release = resolve; });
  const ctx = fixture(t, true, 'en', {}, { ready: Promise.resolve(true), saveItem: () => pending, saveChecklistItems: async () => true }); await tick(); const { w, d, errors } = ctx;
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); d.querySelector('[data-save-route]').click(); await tick();
  assert.equal(d.querySelector('.study-config fieldset').disabled, true); d.querySelector('[data-date-later]').click();
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); assert.equal(d.getElementById('study-start').value, '2028-04');
  release(true); await tick(); assert.equal(d.querySelector('.study-config fieldset').disabled, false); assert.deepEqual(errors, []);
});
