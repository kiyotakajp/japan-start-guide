import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const html = await read('personal-route.html');
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
async function fixture(t, language = 'ru', patch = {}) {
  const dom = new JSDOM(html, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true }), w = dom.window, d = w.document, errors = [];
  t.after(() => dom.window.close());
  w.localStorage.setItem('siteLanguage', language);
  w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'travel', travelStyle: 'classic', tripDays: '7', city: 'any', targetDate: '', companions: 'solo', budget: '', __question: 'targetDate', ...patch }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of sources) runInContext(source, dom.getInternalVMContext());
  await tick(); assert.deepEqual(errors, []);
  return { w, d, errors, form: d.getElementById('routeForm'), draft: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteDraftV1')) };
}
function change(ctx, name, value, type = 'change') { const input = ctx.form.elements[name]; input.value = value; input.dispatchEvent(new ctx.w.Event(type, { bubbles: true })); }
for (const language of ['ru', 'en', 'jp']) test(`React optional answers preserve unknowns, explicit date shortcuts and zero budget (${language})`, async t => {
  const ctx = await fixture(t, language), { d, w, form } = ctx;
  assert.equal(form.querySelectorAll('[data-quiz-choice-root]').length, 10);
  assert.equal(form.querySelectorAll('[data-quiz-optional-root]').length, 3);
  assert.equal(form.querySelectorAll('[data-quiz-trail-root]').length, 1);
  assert.equal(form.elements.targetDate.value, '', 'mount never chooses a date');
  const changes = []; form.addEventListener('change', event => changes.push(event.target));
  d.querySelector('[data-quiz-unknown="targetDate"]').click();
  assert.equal(changes.length, 1); assert.equal(changes[0], form);
  assert.equal(ctx.draft().targetUnknown, 'true'); assert.equal(ctx.draft().targetDate, '');
  assert.equal(form.elements.targetDate.required, false);
  d.querySelector('[data-quiz-months="6"]').click();
  assert.equal(changes.length, 2); assert.equal(changes[1], form.elements.targetDate);
  assert.equal(form.elements.targetDate.value, w.JSGRouteLanguages.monthShortcut(new w.Date(), 6));
  assert.equal(ctx.draft().targetUnknown, 'false'); assert.equal(form.elements.targetDate.required, true);
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'budget');
  d.querySelector('[data-quiz-unknown="budget"]').click(); assert.equal(ctx.draft().budgetUnknown, 'true');
  change(ctx, 'budget', '0', 'input');
  assert.equal(ctx.draft().budget, '0'); assert.equal(ctx.draft().budgetUnknown, 'false'); assert.equal(form.elements.budget.required, true);
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'companions');
  const trail = d.querySelector('.quiz-trail');
  trail.open = true; trail.dispatchEvent(new w.Event('toggle')); await tick();
  for (const next of ['en', 'jp', 'ru']) {
    w.appI18n.changeLanguage(next); await tick();
    assert.equal(d.querySelector('.quiz-trail'), trail); assert.equal(trail.open, true);
    assert.equal(form.elements.budget.value, '0');
    assert.equal(d.querySelector('[data-quiz-options="companions"] [data-quiz-value="solo"]').getAttribute('aria-pressed'), 'true');
    if (next !== 'ru') assert.doesNotMatch(trail.textContent, /[А-Яа-яЁё]/);
  }
  d.querySelector('[data-quiz-edit="budget"]').click();
  assert.equal(form.dataset.quizQuestion, 'budget'); assert.equal(trail.open, false);
  assert.equal(d.activeElement.id, 'quiz-question-budget'); assert.equal(ctx.draft().__question, 'budget');
  assert.equal(form.elements.budget.value, '0');
  const resumed = await fixture(t, language, ctx.draft());
  assert.equal(resumed.form.dataset.quizQuestion, 'budget'); assert.equal(resumed.form.elements.budget.value, '0'); assert.equal(resumed.form.elements.budgetUnknown.value, 'false');
  d.getElementById('routeNext').click(); d.getElementById('routeNext').click();
  assert.equal(JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')).budget, 0);
  assert.deepEqual(ctx.errors, []); assert.deepEqual(resumed.errors, []);
});
test('unknown trip duration survives editing, translation and restoration without acquiring a default duration', async t => {
  const ctx = await fixture(t, 'ru', { tripDays: '', __question: 'tripDays' }), { d, form, w } = ctx;
  d.querySelector('[data-quiz-unknown="tripDays"]').click();
  assert.equal(ctx.draft().tripDaysUnknown, 'true'); assert.equal(form.elements.tripDays.value, '');
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'city');
  d.querySelector('[data-quiz-edit="tripDays"]').click(); assert.equal(form.dataset.quizQuestion, 'tripDays');
  for (const language of ['jp', 'en']) { w.appI18n.changeLanguage(language); assert.equal(form.elements.tripDays.value, ''); assert.equal(form.elements.tripDays.required, false); }
  const resumed = await fixture(t, 'en', ctx.draft());
  assert.equal(resumed.form.elements.tripDays.value, ''); assert.equal(resumed.form.elements.tripDaysUnknown.value, 'true');
  assert.equal(resumed.d.querySelector('[data-quiz-unknown="tripDays"]').getAttribute('aria-pressed'), 'true');
});
test('ordinary choices respect disabled native fields and all new roots unmount without leaving active handlers', async t => {
  const ctx = await fixture(t), { d, w, form } = ctx;
  const age = form.querySelector('[data-quiz-options="age"] button'); assert.equal(age.disabled, true);
  const previous = form.elements.age.value; age.click(); assert.equal(form.elements.age.value, previous);
  const skip = d.querySelector('[data-quiz-unknown="targetDate"]'), edit = d.querySelector('[data-quiz-edit="city"]');
  const before = w.localStorage.getItem('jsgPersonalRouteDraftV1');
  w.JSGRouteLanguages.unmountSummaries(form);
  for (const host of form.querySelectorAll('[data-quiz-choice-root], [data-quiz-optional-root], [data-quiz-trail-root]')) assert.equal(host.children.length, 0);
  skip.click(); edit.click(); assert.equal(w.localStorage.getItem('jsgPersonalRouteDraftV1'), before);
  assert.deepEqual(ctx.errors, []);
});
