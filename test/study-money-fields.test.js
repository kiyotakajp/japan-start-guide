import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [bundle, html, fees, budgetSource, studySource] = await Promise.all(['dist/client/assets/route-languages.js', 'personal-route.html', 'assets/js/school-fees.js', 'assets/js/route-budget.js', 'assets/js/study-plan.js'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const names = ['tuition', 'rent', 'living', 'flight', 'setup', 'funds', 'reserve'];
const data = () => ({ limit: 100000000, placeholder: 'Unknown', fields: Object.fromEntries(names.map(name => [name, { label: name, initial: name === 'reserve' ? 15 : name === 'living' ? 64000 : null, help: name === 'tuition' ? 'Initial tuition hint' : '' }])) });
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const base = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 1500000, targetDate: '2027-04', studyTarget: 'language', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Kyoto', months: 24, start: '2027-04', housing: 'dorm', tuition: 1600000, feeMode: 'manual', rent: 41000, living: 64000, flight: 100000, setup: 200000, funds: 1500000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: false } }, careerPlan: { enabled: false } };
function fixture(t, full = false, language = 'en', account) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const slots = names.map(name => name === 'tuition' ? '<div class="study-wide"><span data-study-money-slot="tuition"></span></div>' : `<span data-study-money-slot="${name}"></span>`).join('');
  const markup = `<main><form class="study-config"><fieldset><div class="study-fields"></div></fieldset><fieldset><div class="study-fields">${slots}</div></fieldset></form></main>`;
  const dom = new JSDOM(full ? html : markup, { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(base));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error)); let writes = 0;
  w.JapanStartAccount = account ?? { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true };
  for (const source of full ? sources : [fees, budgetSource, bundle]) runInContext(source, dom.getInternalVMContext());
  const form = d.querySelector('.study-config'), ui = full ? null : w.JSGRouteLanguages.mountStudyMoneyFields(form, data());
  return { w, d, errors, form, ui, writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}
const change = (ctx, name, value, type = 'input') => { const field = ctx.d.querySelector('.study-config').elements[name]; field.value = value; field.dispatchEvent(new ctx.w.Event(type, { bubbles: true })); return field; };

test('money fields preserve unique native values/events, focus and identity when whole labels move', t => {
  const { w, d, form, ui, errors } = fixture(t); let events = 0; form.addEventListener('change', () => { events++; ui.refresh(); });
  const rent = form.elements.rent, label = rent.closest('label'), holder = d.createElement('div'); form.append(holder); holder.append(label); rent.focus();
  rent.value = '1.5'; rent.dispatchEvent(new w.Event('change', { bubbles: true })); assert.equal(events, 1); assert.equal(rent.getAttribute('aria-invalid'), 'true'); assert.equal(rent.value, '1.5');
  rent.value = '0'; ui.refresh(); assert.equal(form.elements.rent, rent); assert.equal(d.activeElement, rent); assert.equal(rent.getAttribute('aria-invalid'), 'false'); assert.equal(events, 1);
  const native = new w.FormData(form); for (const name of names) assert.equal(native.getAll(name).length, 1);
  assert.equal(native.get('rent'), '0'); assert.equal(native.get('tuition'), ''); assert.equal(d.querySelectorAll('[data-study-money-root]').length, 7); assert.deepEqual(errors, []);
});

test('tariff hint and official amount reuse the money root, without nested React ownership', t => {
  const { w, d, form, ui, errors } = fixture(t), input = form.elements.tuition, root = input.closest('[data-study-money-root]');
  input.value = '1.5'; ui.refresh(); assert.equal(input.getAttribute('aria-invalid'), 'true'); let notified = 0;
  const state = { city: 'Kyoto', months: 24, start: '2027-04', feeOption: 'isi-kyoto', feeMode: 'manual', tuition: null };
  const tariff = w.JSGRouteLanguages.mountStudyFees(form, state, () => 'ISI Japanese Language School', 'en', () => { notified++; ui.refresh(); });
  assert.equal(root.querySelector('[data-summary-root]'), null); assert.equal(d.querySelectorAll('[data-study-fees-root]').length, 2);
  assert.match(d.getElementById('study-tuition-hint').textContent, /campus, programme, duration and start date match/);
  d.querySelector('[data-apply-tariff]').click(); assert.equal(form.elements.tuition, input); assert.equal(input.value, '1890000'); assert.equal(input.getAttribute('aria-invalid'), 'false'); assert.equal(notified, 1);
  tariff.change('tuition'); assert.equal(root.querySelector('[data-summary-root]'), null); assert.deepEqual(errors, []);
});

test('category aggregation uses the money read-only binding and comparison explicitly returns to editable total', t => {
  const { w, form, ui, errors } = fixture(t), input = form.elements.living, state = { living: 64000 };
  const controls = w.JSGRouteBudget.controls(form, state, 'en'); form.elements.budgetLivingMode.value = 'categories'; controls.change(form.elements.budgetLivingMode);
  assert.equal(input.readOnly, true); form.elements['budget-food'].value = '42000'; controls.change(form.elements['budget-food']); ui.refresh();
  assert.equal(input.value, '74000'); assert.equal(form.elements.living, input);
  input.value = '123456'; assert.equal(controls.change(input), false); state.living = 123456;
  assert.equal(input.readOnly, false); assert.equal(input.value, '123456'); assert.equal(form.elements.budgetLivingMode.value, 'bundle'); assert.deepEqual(errors, []);
});

test('unmounted money bindings cannot repaint retired fields or recreate hints', t => {
  const { w, form, ui, errors } = fixture(t); ui.hint('funds', '<img src=x>'); assert.equal(form.querySelector('img'), null);
  w.JSGRouteLanguages.unmountSummaries(form); assert.equal(w.JSGRouteLanguages.studyMoneyFieldsFor(form), null);
  assert.equal(ui.refresh(), false); assert.equal(ui.hint('tuition', 'stale'), false); assert.equal(ui.readOnly('living', true), false);
  assert.equal(form.querySelectorAll('input,small,span').length, 0); assert.deepEqual(errors, []);
});

for (const language of ['ru', 'en', 'jp']) test(`money edits preserve unknown/zero, savings calculations and locale-restored values (${language})`, async t => {
  const ctx = fixture(t, true, language); await tick(); const { w, d, errors } = ctx;
  change(ctx, 'flight', '0'); change(ctx, 'setup', ''); change(ctx, 'reserve', '20'); await tick(); let saved = ctx.saved();
  assert.equal(saved.studyPlan.flight, 0); assert.equal(saved.studyPlan.setup, null); assert.equal(saved.studyPlan.reserve, 20);
  const school = w.JSGStudyPlan.schools(w.JSGGuideCatalog).find(item => item.id === saved.studyPlan.school);
  assert.equal(w.JSGRouteBudget.calculate(saved.studyPlan, school).gap, null);
  change(ctx, 'setup', '200000'); await tick(); saved = ctx.saved(); const before = w.JSGRouteBudget.calculate(saved.studyPlan, school);
  change(ctx, 'funds', String(saved.studyPlan.funds + 300000)); await tick(); saved = ctx.saved(); const after = w.JSGRouteBudget.calculate(saved.studyPlan, school);
  assert.equal(after.total, before.total); assert.equal(after.gap, Math.max(0, before.gap - 300000)); assert.equal(after.monthlySavings, Math.ceil(after.gap / after.monthsLeft));
  const committed = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), committed); assert.equal(d.getElementById('study-flight').value, '0'); assert.equal(d.getElementById('study-setup').value, '200000'); assert.equal(d.getElementById('study-funds').value, String(saved.studyPlan.funds));
  assert.equal(d.querySelectorAll('[data-study-money-root]').length, 7); if (language !== 'jp') assert.doesNotMatch(d.querySelector('[data-study-money-root]').textContent, /[А-Яа-яЁё]/);
  assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});

test('invalid reserve and monetary values block account save, stay visible and can be corrected', async t => {
  const ctx = fixture(t, true); await tick(); const { d, errors } = ctx;
  const funds = change(ctx, 'funds', '1.5'), reserve = change(ctx, 'reserve', '101'); await tick();
  assert.equal(funds.value, '1.5'); assert.equal(funds.getAttribute('aria-invalid'), 'true'); assert.equal(reserve.value, '101'); assert.equal(reserve.getAttribute('aria-invalid'), 'true');
  d.querySelector('[data-save-route]').click(); await tick(); assert.equal(ctx.writes(), 0);
  change(ctx, 'funds', '1800000'); change(ctx, 'reserve', '0'); await tick(); assert.equal(funds.getAttribute('aria-invalid'), 'false'); assert.equal(reserve.getAttribute('aria-invalid'), 'false');
  d.querySelector('[data-save-route]').click(); await tick(); assert.equal(ctx.writes(), 1); assert.deepEqual(errors, []);
});

test('all seven money fields inherit the account save lock, and retain their values afterward', async t => {
  let release; const pending = new Promise(resolve => { release = resolve; });
  const ctx = fixture(t, true, 'en', { ready: Promise.resolve(true), saveItem: () => pending, saveChecklistItems: async () => true }); await tick(); const { d, errors } = ctx;
  const before = Object.fromEntries(names.map(name => [name, d.getElementById(`study-${name}`).value])); d.querySelector('[data-save-route]').click(); await tick();
  for (const name of names) assert.equal(d.getElementById(`study-${name}`).matches(':disabled'), true);
  release(true); await tick(); for (const name of names) { assert.equal(d.getElementById(`study-${name}`).matches(':disabled'), false); assert.equal(d.getElementById(`study-${name}`).value, before[name]); }
  assert.deepEqual(errors, []);
});

test('the old money-input HTML builder is removed; calculations and saved field names remain in the existing model', async () => {
  const composition = studySource + '\n' + await read('frontend/route/study-runtime.ts');
  assert.doesNotMatch(composition, /<input[^>]+type="number"/); assert.match(composition, /JSGRouteLanguages\.mountStudyMoneyFields/); assert.match(composition, /studyMoney\.refresh\(\)/);
  assert.match(composition, /function calculate\(/); assert.match(studySource, /JSGStudyBudgetModel\.calculateStudyBudget/);
  const core = await read('frontend/route/study-budget-model.ts'); assert.match(core, /const gap = Math\.max/);
});
