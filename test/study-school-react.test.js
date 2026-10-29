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
const base = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 2000000, targetDate: '2028-04', studyTarget: 'language', studyPlan: { version: 2, confirmed: true, school: 'language-10', city: 'Kyoto', months: 12, start: '2028-04', housing: 'dorm', tuition: 900000, feeMode: 'manual', rent: 41000, living: 64000, flight: 100000, setup: 200000, funds: 2000000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: false } }, careerPlan: { enabled: false } };
const data = () => ({ city: 'Kyoto', school: 'school-1', cities: [{ value: 'Kyoto', label: 'Kyoto' }, { value: 'Tokyo', label: 'Tokyo' }], schools: [{ value: 'school-1', label: 'Kyoto school' }], cityLabel: 'City', schoolLabel: 'School', cityPlaceholder: 'Choose city', schoolPlaceholder: 'Choose school', status: 'Review', confirmLabel: 'Confirm', confirmed: false });
function fixture(t, full = false, language = 'ru', patch = {}) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(full ? html : '<form class="study-config"><fieldset><div class="study-fields"><span data-study-school-slot></span></div></fieldset></form>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify({ ...base, ...patch }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error));
  let writes = 0; w.JapanStartAccount = { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true };
  for (const source of full ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  return { w, d, errors, form: d.querySelector('.study-config'), writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}

test('React study school fields preserve native events, focus, movable hosts and unique form values', t => {
  const { w, d, form, errors } = fixture(t), api = w.JSGRouteLanguages, value = data(); let changes = 0;
  const ui = api.mountStudySchool(form, value, { onConfirm() {} });
  const field = form.elements.school, label = field.closest('label'), holder = d.createElement('div'); form.append(holder); holder.append(label); field.focus();
  form.addEventListener('change', event => { changes++; value[event.target.name] = event.target.value; ui.update(value); });
  field.value = ''; field.dispatchEvent(new w.Event('change', { bubbles: true })); assert.equal(changes, 1); assert.equal(value.school, '');
  ui.update({ ...value, school: 'school-1' }); assert.equal(form.elements.school, field); assert.equal(d.activeElement, field); assert.equal(changes, 1);
  const native = new w.FormData(form); assert.deepEqual([...native.getAll('school')], ['school-1']); assert.deepEqual([...native.getAll('city')], ['Kyoto']);
  ui.notice('Choose a city first'); assert.equal(d.querySelector('[role="status"]').textContent, 'Choose a city first'); assert.deepEqual(errors, []);
  api.unmountSummaries(form);
});

test('retired study school roots reject updates and stale confirmation; disabled fieldsets block confirmation', t => {
  const { w, d, form, errors } = fixture(t), api = w.JSGRouteLanguages, value = data(); let confirmations = 0;
  const ui = api.mountStudySchool(form, value, { onConfirm() { confirmations++; } }), button = d.querySelector('[data-confirm-study-school]');
  form.querySelector('fieldset').disabled = true; button.click(); assert.equal(confirmations, 0);
  form.querySelector('fieldset').disabled = false; button.click(); assert.equal(confirmations, 1);
  api.unmountSummaries(form); button.click(); assert.equal(confirmations, 1); assert.equal(ui.update(value), false); ui.notice('stale');
  assert.equal(form.querySelectorAll('select,button,[role="status"]').length, 0); assert.deepEqual(errors, []);
});

for (const language of ['ru', 'en', 'jp']) test(`school/city changes remain explicit and preserve exact-campus choice across locale and steps (${language})`, async t => {
  const ctx = fixture(t, true, language); await tick(); const { w, d, errors } = ctx;
  const city = d.getElementById('study-city'), school = d.getElementById('study-school'); assert.equal(city.value, 'Kyoto'); assert.equal(school.value, 'language-10');
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  w.JSGRouteFlow.goPage('dates'); w.JSGRouteFlow.goPage('school'); assert.equal(d.getElementById('study-school'), school); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  city.value = 'Tokyo'; city.dispatchEvent(new w.Event('change', { bubbles: true })); await tick();
  d.querySelector('[data-impact-apply]')?.click(); await tick();
  assert.equal(d.getElementById('study-city').value, 'Tokyo'); assert.equal(d.getElementById('study-school').value, '');
  assert.ok([...d.getElementById('study-school').options].some(option => option.value === 'language-10'));
  const field = d.getElementById('study-school'); field.value = 'language-10'; field.dispatchEvent(new w.Event('change', { bubbles: true })); await tick();
  d.querySelector('[data-impact-apply]')?.click(); await tick();
  assert.equal(ctx.saved().studyPlan.city, 'Tokyo'); assert.equal(ctx.saved().studyPlan.school, 'language-10'); assert.equal(ctx.saved().studyPlan.confirmed, true);
  assert.match(d.querySelector('.study-school-link').href, /arc\.ac\.jp\/Tokyo/);
  const committed = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), committed); assert.equal(d.getElementById('study-city').value, 'Tokyo'); assert.equal(d.getElementById('study-school').value, 'language-10');
  assert.equal(d.querySelectorAll('[data-study-school-root]').length, 3); assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});

test('explicit confirmation of a legacy campus preserves its manual quote and stays on the school step only', async t => {
  const ctx = fixture(t, true, 'en', { studyPlan: { ...base.studyPlan, confirmed: false } }); await tick(); const { w, d, errors } = ctx;
  const button = d.querySelector('[data-confirm-study-school]'); assert.equal(button.hidden, false); assert.equal(d.getElementById('study-tuition').value, '900000');
  button.click(); await tick(); d.querySelector('[data-impact-apply]')?.click(); await tick();
  assert.equal(ctx.saved().studyPlan.confirmed, true); assert.equal(ctx.saved().studyPlan.tuition, 900000); assert.equal(ctx.saved().studyPlan.feeMode, 'manual');
  const actions = d.querySelector('[data-study-selection-actions]'); assert.equal(actions.dataset.flowAt, '0');
  w.JSGRouteFlow.goPage('dates'); assert.equal(actions.classList.contains('flow-off'), true); w.JSGRouteFlow.goPage('school'); assert.equal(actions.classList.contains('flow-off'), false); assert.deepEqual(errors, []);
});

test('fee badges are supplied as text on every city update, with no legacy option mutation', async t => {
  const ctx = fixture(t, true, 'en'); await tick(); const { w, d, errors } = ctx;
  const check = () => {
    const city = d.getElementById('study-city').value, schools = w.JSGStudyPlan.schools(w.JSGGuideCatalog);
    for (const option of [...d.getElementById('study-school').options].filter(option => option.value)) {
      const school = schools.find(item => item.id === option.value), name = w.JSGGuideCatalog.campusName(school, city);
      assert.equal(option.textContent, w.JSGSchoolFeesUI.schoolLabel(name, 'en'));
    }
  };
  check(); const city = d.getElementById('study-city'); city.value = 'Tokyo'; city.dispatchEvent(new w.Event('change', { bubbles: true })); await tick(); check(); assert.deepEqual(errors, []);
});
