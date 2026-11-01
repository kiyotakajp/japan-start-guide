import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { fixture, closeFixtures, completeRoute, setValue, tick } from './helpers/personal-route-fixture.js';

afterEach(closeFixtures);
async function setup(language = 'en', { account, legacy = false } = {}) {
  const handles = [], budgets = [], rendered = [];
  const ctx = await fixture(language, { account, beforeInit(w) {
    const api = w.JSGRouteLanguages;
    w.JSGRouteLanguages = { ...api, mountStudyView(form, state, config, ports) {
      const view = api.mountStudyView(form, state, config, { ...ports,
        budget() { const result = legacy ? { kind: 'legacy', value: w.JSGStudyPlan.calculate(state) } : ports.budget(); budgets.push(result); return result; },
        unified(host, value, context) { rendered.push({ value, context }); ports.unified(host, value, context); },
      });
      handles.push({ view, form, state, config }); return view;
    } };
  } });
  await completeRoute(ctx, { studyTarget: 'language', city: 'tokyo', targetDate: '2028-04' });
  return { ...ctx, handles, budgets, rendered, saved: () => ctx.window.localStorage.getItem('jsgPersonalRouteResultV1') };
}
for (const language of ['ru','en','jp']) test(`study view preserves raw input, shared budget identity and saved state across locale/reset (${language})`, async () => {
  const f = await setup(language), w = f.window, d = f.document, old = f.handles.at(-1), flight = old.form.elements.flight;
  flight.value = '-1'; flight.dispatchEvent(new w.Event('input', { bubbles: true })); flight.focus();
  const invalidSaved = f.saved(); assert.equal(old.view.update(), true); assert.equal(f.saved(), invalidSaved); assert.equal(flight.value, '-1'); assert.equal(d.activeElement, flight); assert.equal(flight.getAttribute('aria-invalid'), 'true'); assert.equal(d.querySelector('.study-budget .route-budget-totals'), null);
  setValue(w, flight, '0'); assert.equal(f.rendered.at(-1).value, f.budgets.at(-1).value);
  const snapshot = JSON.stringify(old.state), saved = f.saved(); assert.equal(old.view.update(), true); assert.equal(JSON.stringify(old.state), snapshot); assert.equal(f.saved(), saved);
  d.querySelector('[data-date-later]').click(); assert.equal(old.state.start, ''); assert.ok(f.rendered.at(-1).context.includes(old.config.copy.unknownDate)); assert.equal(f.rendered.at(-1).value, f.budgets.at(-1).value);
  const beforeLanguage = f.saved(); w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp'); const count = f.budgets.length;
  assert.equal(old.view.update(), false); assert.equal(f.budgets.length, count); assert.equal(f.saved(), beforeLanguage);
  const live = f.handles.at(-1).view; d.querySelector('[data-restart-route]').click(); d.querySelector('[data-confirm-reset]').click(); await tick();
  assert.equal(live.update(), false); assert.equal(f.saved(), null); assert.deepEqual(f.errors, []);
});
test('legacy report channel uses the existing calculator and keeps blank/zero costs and unknown dates distinct', async () => {
  const f = await setup('en', { legacy: true }), handle = f.handles.at(-1), form = handle.form, w = f.window;
  for (const name of ['flight','setup','rent','living','funds']) setValue(w, form.elements[name], '0');
  f.document.querySelector('[data-date-later]').click(); setValue(w, form.elements.tuition, '123456');
  const budget = w.JSGStudyPlan.calculate(handle.state), money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(budget.total);
  assert.equal(handle.state.start, ''); assert.equal(budget.missing.length, 0);
  assert.ok(f.document.querySelector('.study-budget .study-total strong').textContent.includes(money)); assert.ok(f.document.querySelector('.study-budget').textContent.includes(handle.config.copy.dateHint)); assert.equal(f.rendered.length, 0);
  setValue(w, form.elements.tuition, ''); assert.ok(f.document.querySelector('.study-budget').textContent.includes(handle.config.copy.partial)); assert.equal(handle.state.tuition, null); assert.equal(form.elements.rent.value, '0'); assert.deepEqual(f.errors, []);
});
test('read-only refreshes during an account request do not write answers or produce extra saves', async () => {
  let settle, writes = 0;
  const f = await setup('en', { account: { ready: Promise.resolve(true), saveItem: () => { writes++; return new Promise(resolve => { settle = resolve; }); }, saveChecklistItems: async () => true } });
  f.document.querySelector('[data-save-route]').click(); await tick(); assert.equal(writes, 1);
  const handle = f.handles.at(-1), before = JSON.stringify(handle.state), saved = f.saved();
  for (let i = 0; i < 3; i++) assert.equal(handle.view.update(), true);
  assert.equal(JSON.stringify(handle.state), before); assert.equal(f.saved(), saved); assert.equal(writes, 1); settle(false); await tick(); assert.deepEqual(f.errors, []);
});
test('study host delegates refresh/report projection without duplicated calculations, roots or saved state', async () => {
  const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
  const [legacySource, controller, binding, html] = await Promise.all(['assets/js/study-plan.js','frontend/route/study-view.ts','frontend/route/study-view-binding.ts','personal-route.html'].map(read));
  const host = legacySource + '\n' + await read('frontend/route/study-runtime.ts');
  assert.match(host, /mountStudyView/); assert.match(host, /function update\(\) \{ return view\.update\(\); \}/);
  assert.doesNotMatch(host, /function updateDuration|const budgetInputs|renderLegacyBudgetReport|budgetReportMessage|const date = value/);
  assert.doesNotMatch(controller, /localStorage|fetch\(|Math\.(ceil|max|min)|\.reduce\(|:\s*any\b|as any\b|@ts-nocheck/);
  assert.match(binding, /shell\.onRetire/); assert.doesNotMatch(binding, /createRoot|innerHTML|replaceChildren|\.textContent\s*=/);
  for (const file of ['study-plan.js','route-languages.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;study-view=typed-v1'));
});
