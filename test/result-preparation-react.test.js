import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fixture, closeFixtures, completeRoute, tick } from './helpers/personal-route-fixture.js';
afterEach(closeFixtures);

const saved = ctx => ctx.window.localStorage.getItem('jsgPersonalRouteResultV1');
async function prepare(language, account) {
  const ctx = await fixture(language, { account });
  await completeRoute(ctx, { goal: 'work', workTarget: 'company', japanese: 'n5', languagePath: 'school', languageSchool: 'language-10:Kyoto', city: 'kyoto', targetDate: '2027-10' });
  ctx.window.JSGRouteFlow.go(2); return ctx;
}
for (const language of ['ru', 'en', 'jp']) test(`language preparation shares the result cohort and keeps school and work city independent (${language})`, async () => {
  const ctx = await prepare(language), d = ctx.document, result = d.getElementById('routeResult'), advice = result.querySelector('[data-result-language-advice]'), work = result.querySelector('[data-result-work-preparation]');
  assert.ok(advice); assert.ok(work); assert.equal(result.querySelectorAll('[data-result-shell-root]').length, 1); assert.equal(work.hasAttribute('data-work-regions-root'), false);
  const school = d.getElementById('study-school').value, oldPlan = JSON.parse(saved(ctx)).studyPlan;
  work.open = true; work.querySelector('[data-work-field="software"]').click(); work.querySelector('[data-work-pick="fukuoka"]').click();
  const next = JSON.parse(saved(ctx)); assert.equal(next.workPlan.city, 'Fukuoka'); assert.equal(next.workPlan.regions.field, 'software'); assert.equal(next.studyPlan.school, school); assert.deepEqual(next.studyPlan, oldPlan); assert.equal(work.open, true);
  const staleAdvice = advice.querySelector('[data-language-path="skip"]'), stalePick = work.querySelector('[data-work-pick]'), before = saved(ctx);
  ctx.window.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp'); assert.equal(advice.childNodes.length, 0); assert.equal(work.childNodes.length, 0); assert.equal(result.querySelectorAll('[data-result-shell-root]').length, 1);
  staleAdvice.click(); stalePick.click(); assert.equal(saved(ctx), before); assert.equal(d.getElementById('study-school').value, school);
  result.querySelector('[data-restart-route]').click(); d.querySelector('[data-confirm-reset]').click(); await tick(); assert.equal(result.childNodes.length, 0); assert.equal(saved(ctx), null); assert.deepEqual(ctx.errors, []);
});
test('saving locks both preparation views, preserves inspected region comparisons and remains retryable', async () => {
  let settle, writes = 0;
  const ctx = await prepare('en', { ready: Promise.resolve(true), saveItem: () => { writes++; return new Promise(resolve => { settle = resolve; }); }, saveChecklistItems: async () => true }), d = ctx.document, work = d.querySelector('[data-result-work-preparation]');
  work.open = true; work.querySelector('[data-work-field="software"]').click(); const checks = work.querySelectorAll('.wr-compare input'); checks[0].click(); checks[1].click(); assert.equal(work.querySelectorAll('.wr-comparison .wr-card').length, 2);
  const advice = d.querySelector('[data-result-language-advice]'), button = advice.querySelector('[data-language-path="skip"]'), pick = work.querySelector('[data-work-pick]'), before = saved(ctx);
  d.querySelector('[data-save-route]').click(); await tick(); assert.equal(writes, 1); assert.equal(button.disabled, true); assert.equal(pick.disabled, true);
  button.dispatchEvent(new ctx.window.MouseEvent('click', { bubbles: true })); pick.dispatchEvent(new ctx.window.MouseEvent('click', { bubbles: true })); assert.equal(saved(ctx), before);
  settle(false); await tick(); assert.equal(button.disabled, false); assert.equal(pick.disabled, false); assert.equal(work.open, true); assert.equal(work.querySelectorAll('.wr-comparison .wr-card').length, 2); assert.deepEqual(ctx.errors, []);
});
test('main result host only projects preparation data; old independent roots and native disclosure builders are retired', async () => {
  const [host, path, html] = await Promise.all(['frontend/route/planner-runtime.ts', 'frontend/route/path-model.ts', 'personal-route.html'].map(name => readFile(new URL('../' + name, import.meta.url), 'utf8')));
  const body = host.slice(host.indexOf('    function renderResult('), host.indexOf('    async function saveToAccount()'));
  assert.match(body, /introduction\.preparationAdvice/); assert.match(body, /introduction\.workPreparation/); assert.doesNotMatch(body, /JSGRoutePath\.panel|JSGRouteLanguages\.workRegions|document\.createElement/);
  assert.match(path, /Object\.freeze\(\{ copy, adviceData, panel/);
  for (const name of ['route-path.js', 'route-languages.js', 'personal-route.js']) assert.ok(html.split('\n').find(line => line.includes(name)).includes('&amp;result-preparation=react-v1'), name);
});
