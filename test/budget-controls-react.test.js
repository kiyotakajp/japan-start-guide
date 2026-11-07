import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [bundle, html, budgetSource] = await Promise.all(['dist/client/assets/route-languages.js', 'personal-route.html', 'assets/js/route-budget.js'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const base = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 3000000, targetDate: '2027-04', studyTarget: 'language', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Kyoto', months: 24, start: '2027-04', housing: 'dorm', tuition: 1890000, feeMode: 'manual', rent: 41000, living: 64000, flight: 100000, setup: 200000, funds: 3000000, reserve: 15, budgetOptions: { startupMonths: 3, extras: 0 }, continuation: { enabled: false } }, careerPlan: { enabled: false } };
function fixture(t, full = false, language = 'en', account) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const markup = '<main><form><fieldset></fieldset><fieldset><label><input name="living" type="number" value="64000"></label></fieldset></form></main>';
  const dom = new JSDOM(full ? html : markup, { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(base));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error)); let writes = 0;
  w.JapanStartAccount = account ?? { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true };
  for (const source of full ? sources : [budgetSource, bundle]) runInContext(source, dom.getInternalVMContext());
  return { w, d, errors, form: d.querySelector(full ? '.study-config' : 'form'), writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}
const change = (ctx, name, value, type = 'change') => { const field = ctx.form.elements[name]; field.value = value; field.dispatchEvent(new ctx.w.Event(type, { bubbles: true })); return field; };

test('native budget controls emit one change and retain field identity, drafts and unique FormData through mode changes', t => {
  const ctx = fixture(t), { w, d, form, errors } = ctx, state = { living: 64000 }; let events = 0;
  const ui = w.JSGRouteBudget.controls(form, state, 'en'); form.addEventListener('change', event => { events++; ui.change(event.target); });
  const food = form.elements['budget-food'], mode = form.elements.budgetLivingMode; assert.equal(food.disabled, true); assert.equal(new w.FormData(form).has('budget-food'), false);
  change(ctx, 'budgetLivingMode', 'categories'); assert.equal(events, 1); assert.equal(state.living, 64000); assert.equal(form.elements.living.readOnly, true);
  food.focus(); change(ctx, 'budget-food', '42000'); change(ctx, 'budget-transport', '0'); assert.equal(state.living, 70000); assert.equal(form.elements['budget-food'], food); assert.equal(d.activeElement, food);
  change(ctx, 'budgetLivingMode', 'bundle'); change(ctx, 'budgetLivingMode', 'categories'); assert.equal(state.living, 70000); assert.equal(food.value, '42000'); assert.equal(form.elements.budgetLivingMode, mode);
  const native = new w.FormData(form); assert.equal(native.getAll('budget-food').length, 1); assert.equal(native.getAll('budgetExtras').length, 1); assert.equal(native.getAll('budgetStartup').length, 1); assert.deepEqual(errors, []);
});

test('comparison handoff leaves categories without overwriting its aggregate, and retired roots cannot clear state', t => {
  const ctx = fixture(t), { w, form, errors } = ctx, state = { living: 64000, budgetOptions: { livingParts: w.JSGRouteBudget.defaults, extras: 100, startupMonths: 6 } };
  const ui = w.JSGRouteBudget.controls(form, state, 'en'); form.elements.living.value = '123456';
  assert.equal(ui.change(form.elements.living), false); state.living = 123456;
  assert.equal(form.elements.budgetLivingMode.value, 'bundle'); assert.equal(form.elements.living.value, '123456'); assert.equal(form.elements.living.readOnly, false);
  const before = JSON.stringify(state), details = form.querySelector('details'); details.open = true;
  w.JSGRouteLanguages.unmountSummaries(form); ui.resetFees(); assert.equal(ui.change({ name: 'budgetExtras', value: '0' }), false);
  assert.equal(JSON.stringify(state), before); assert.equal(details.childElementCount, 0); assert.equal(form.querySelector('[name="budgetExtras"]'), null); assert.deepEqual(errors, []);
});

for (const language of ['ru', 'en', 'jp']) test(`category settings keep null/zero, exact budgets and saved values across language/step changes (${language})`, async t => {
  const ctx = fixture(t, true, language); await tick(); const { w, d, form, errors } = ctx;
  change(ctx, 'budgetLivingMode', 'categories'); change(ctx, 'budget-food', '42000', 'input'); change(ctx, 'budget-transport', '0', 'input'); change(ctx, 'budgetExtras', '10000', 'input'); change(ctx, 'budgetStartup', '6'); await tick();
  let saved = ctx.saved(); assert.equal(saved.studyPlan.living, 70000); assert.equal(saved.studyPlan.budgetOptions.livingParts.transport, 0); assert.equal(saved.studyPlan.budgetOptions.extras, 10000); assert.equal(saved.studyPlan.budgetOptions.startupMonths, 6);
  const school = w.JSGStudyPlan.schools(w.JSGGuideCatalog).find(item => item.id === saved.studyPlan.school), budget = w.JSGRouteBudget.calculate(saved.studyPlan, school);
  assert.equal(budget.lines.some(line => line.key === 'living'), false); assert.equal(budget.monthly, 111000);
  const details = d.querySelector('.route-budget-living'), food = form.elements['budget-food']; details.open = true; w.JSGRouteFlow.goPage('housing'); w.JSGRouteFlow.goPage('school'); assert.equal(form.elements['budget-food'], food); assert.equal(details.open, true);
  change(ctx, 'budget-health', '', 'input'); await tick(); saved = ctx.saved(); assert.equal(saved.studyPlan.budgetOptions.livingParts.health, null); assert.equal(saved.studyPlan.living, null);
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); const refreshed = d.querySelector('.study-config');
  assert.equal(refreshed.elements['budget-health'].value, ''); assert.equal(refreshed.elements['budget-transport'].value, '0'); assert.equal(refreshed.elements.budgetStartup.value, '6'); assert.equal(refreshed.elements.budgetExtras.value, '10000');
  assert.equal(d.querySelectorAll('[data-budget-controls-root]').length, 2); assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});

test('invalid category text stays visible and prevents account save until explicitly corrected', async t => {
  const ctx = fixture(t, true); await tick(); const { d, errors } = ctx; change(ctx, 'budgetLivingMode', 'categories');
  const food = change(ctx, 'budget-food', '1.5', 'input'); await tick(); assert.equal(food.value, '1.5'); assert.equal(food.getAttribute('aria-invalid'), 'true');
  d.querySelector('[data-save-route]').click(); await tick(); assert.equal(ctx.writes(), 0);
  change(ctx, 'budget-food', '0', 'input'); await tick(); assert.equal(food.getAttribute('aria-invalid'), 'false');
  d.querySelector('[data-save-route]').click(); await tick(); assert.equal(ctx.writes(), 1); assert.deepEqual(errors, []);
});

test('course edits clear only extra fees and category inputs inherit the account-save lock', async t => {
  let release; const pending = new Promise(resolve => { release = resolve; });
  const ctx = fixture(t, true, 'en', { ready: Promise.resolve(true), saveItem: () => pending, saveChecklistItems: async () => true }); await tick(); const { d, errors } = ctx;
  change(ctx, 'budgetLivingMode', 'categories'); change(ctx, 'budget-food', '42000', 'input'); change(ctx, 'budgetExtras', '10000', 'input'); change(ctx, 'budgetStartup', '6');
  change(ctx, 'start', '2027-10'); await tick(); d.querySelector('[data-impact-apply]')?.click(); await tick();
  let form = d.querySelector('.study-config'); assert.equal(form.elements.budgetExtras.value, ''); assert.equal(form.elements.budgetStartup.value, '6'); assert.equal(form.elements['budget-food'].value, '42000');
  d.querySelector('[data-save-route]').click(); await tick(); form = d.querySelector('.study-config');
  assert.equal(form.elements.budgetExtras.matches(':disabled'), true); assert.equal(form.elements.budgetLivingMode.matches(':disabled'), true); assert.equal(form.elements['budget-food'].matches(':disabled'), true);
  release(true); await tick(); assert.equal(form.elements['budget-food'].matches(':disabled'), false); assert.deepEqual(errors, []);
});

test('the legacy calculator no longer builds control markup; its price and total calculations remain separate', async () => {
  const budgetSource = await readFile(new URL('../frontend/route/route-budget-bridge.ts', import.meta.url), 'utf8');
  const controls = budgetSource.slice(budgetSource.indexOf('function controls('), budgetSource.indexOf('root.JSGRouteBudget ='));
  assert.doesNotMatch(controls, /innerHTML|createElement|syncLiving|addEventListener/); assert.match(controls, /JSGRouteLanguages\.mountBudgetControls/);
  assert.match(budgetSource, /function calculate\(/); assert.match(budgetSource, /function render\(/);
  const src = [...html.matchAll(/<script src="([^"]+)"/g)].find(match => match[1].startsWith('/react-assets/assets/route-languages.js'))[1];
  assert.equal(new URL(src.replaceAll('&amp;', '&'), 'https://guide.example').searchParams.getAll('budget').length, 1);
});
