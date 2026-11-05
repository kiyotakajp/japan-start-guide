import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { fixture, closeFixtures, completeRoute, setValue, tick } from './helpers/personal-route-fixture.js';
afterEach(closeFixtures);
for (const language of ['ru', 'en', 'jp']) test(`study shell keeps raw native drafts, source layout and saved model through locale replacement (${language})`, async () => {
  const ctx = await fixture(language); await completeRoute(ctx, { studyTarget: 'language', city: 'tokyo', targetDate: '2028-04' }); const d = ctx.document, w = ctx.window, result = d.getElementById('routeResult'), form = d.querySelector('.study-config'), shell = w.JSGRouteLanguages.studyPlanShellFor(form);
  assert.ok(shell); assert.equal(result.querySelectorAll('[data-study-plan-shell-root]').length, 1);
  setValue(w, form.elements.housing, 'apartment'); const amount = form.elements.flight; amount.value = '-1'; amount.dispatchEvent(new w.Event('input', { bubbles: true }));
  shell.basicTitle('Keep focus'); amount.focus(); shell.update({ chosen: true, confirmed: true }); assert.equal(form.elements.housing.value, 'apartment'); assert.equal(amount.value, '-1'); assert.equal(d.activeElement, amount);
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1'), header = shell.section.querySelector('header'), tools = result.querySelector('.study-tools');
  w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp'); assert.equal(header.childNodes.length, 0); assert.equal(tools.childNodes.length, 0); assert.equal(shell.update(null), false); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  const live = w.JSGRouteLanguages.studyPlanShellFor(d.querySelector('.study-config')); result.querySelector('[data-restart-route]').click(); d.querySelector('[data-confirm-reset]').click(); await tick(); assert.equal(live.active(), false); assert.equal(result.childNodes.length, 0); assert.deepEqual(ctx.errors, []);
});
test('study model no longer assembles HTML or mutates shell contents; layout uses typed projections', async () => {
  const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8'), [legacySource, flow, dates, html] = await Promise.all(['assets/js/study-plan.js', 'frontend/route/route-flow-entry.ts', 'frontend/route/journey-dates-entry.ts', 'personal-route.html'].map(read));
  const model = legacySource + '\n' + await read('frontend/route/study-runtime.ts');
  assert.match(model, /mountStudyPlanShell/); assert.doesNotMatch(model, /innerHTML|document\.createElement|new Option|data-print-plan.*addEventListener|route-result-kicker.*textContent/);
  assert.match(flow, /studyShell\.basicTitle/); assert.match(dates, /shell\.schoolLink/);
  for (const file of ['study-plan.js', 'route-languages.js', 'route-flow.js', 'journey-dates.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;study-shell=react-v1'), file);
});
