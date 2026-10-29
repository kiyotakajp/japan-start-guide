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
async function fixture(t, language = 'ru', draft = {}) {
  const dom = new JSDOM(html, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true }), w = dom.window, d = w.document, errors = [];
  t.after(() => dom.window.close());
  w.localStorage.setItem('siteLanguage', language); w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify(draft));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of sources) runInContext(source, dom.getInternalVMContext());
  await tick(); assert.deepEqual(errors, []);
  return { w, d, form: d.getElementById('routeForm'), errors, draft: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteDraftV1')) };
}
for (const language of ['ru', 'en', 'jp']) test(`React entry goals retain one native change, original form names, labels and draft restoration (${language})`, async t => {
  const ctx = await fixture(t, language), { d, w, form } = ctx;
  const host = form.querySelector('[data-goal-picker-root]'); assert.ok(host);
  assert.equal(host.querySelectorAll('[name="goal"]').length, 4); assert.equal(host.querySelectorAll('[data-route-copy]').length, 0, 'legacy localization cannot mutate React children');
  assert.equal(new w.FormData(form).get('goal'), null);
  const changes = []; form.addEventListener('change', event => { if (event.target.name === 'goal') changes.push(event.target.value); });
  for (const goal of ['study', 'work', 'move', 'travel']) {
    const card = host.querySelector(`.route-goal-card--${goal}`); card.querySelector('img').click();
    assert.equal(form.elements.goal.value, goal); assert.equal(ctx.draft().goal, goal);
    assert.equal(new w.FormData(form).get('goal'), goal); assert.equal(host.querySelectorAll('input:checked').length, 1);
  }
  assert.deepEqual(changes, ['study', 'work', 'move', 'travel']);
  const selected = host.querySelector('[value="travel"]');
  for (const next of ['en', 'jp', 'ru']) {
    w.appI18n.changeLanguage(next); assert.equal(form.elements.goal.value, 'travel'); assert.equal(host.querySelector('[value="travel"]'), selected);
    if (next !== 'ru') assert.doesNotMatch(host.textContent, /[А-Яа-яЁё]/);
  }
  assert.equal(changes.length, 4, 'translation is not another goal choice');
  const resumed = await fixture(t, language, ctx.draft());
  assert.equal(resumed.form.elements.goal.value, 'travel'); assert.equal(resumed.d.querySelector('[value="travel"][name="goal"]').checked, true);
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'travelStyle');
  assert.deepEqual(ctx.errors, []); assert.deepEqual(resumed.errors, []);
});
test('React SSW inspection changes no saved answer, preserves an inspected group on translation and restores an explicit choice', async t => {
  const ctx = await fixture(t, 'ru', { goal: 'work', workTarget: 'ssw', workSector: 'undecided', japanese: 'n4', education: 'bachelor', __question: 'workSector' });
  const { d, w, form } = ctx, host = d.querySelector('[data-work-sectors-root]'); assert.ok(host);
  const before = w.localStorage.getItem('jsgPersonalRouteDraftV1');
  const toggle = (id, open) => { const target = host.querySelector(`[data-work-option="${id}"]`); target.open = open; target.dispatchEvent(new w.Event('toggle')); return target; };
  toggle('group-0', true); toggle('care', true); toggle('cleaning', true);
  assert.equal(host.querySelectorAll('.work-field-group[open]').length, 1); assert.equal(host.querySelectorAll('[data-work-option="group-0"] .work-explorer-card[open]').length, 1);
  assert.equal(form.elements.workSector.value, 'undecided'); assert.equal(w.localStorage.getItem('jsgPersonalRouteDraftV1'), before);
  host.querySelector('[data-quiz-value="care"]').click(); assert.equal(ctx.draft().workSector, 'care');
  toggle('group-2', true); const driving = toggle('driving', true);
  for (const language of ['en', 'jp', 'ru']) {
    w.appI18n.changeLanguage(language);
    assert.equal(form.elements.workSector.value, 'care'); assert.equal(host.querySelector('[data-work-option="driving"]'), driving);
    assert.equal(driving.open, true); assert.equal(host.querySelector('[data-work-option="group-2"]').open, true);
    assert.equal(host.querySelectorAll('.work-field-group[open]').length, 1);
    if (language !== 'ru') assert.doesNotMatch(host.textContent, /[А-Яа-яЁё]/);
  }
  const resumed = await fixture(t, 'jp', ctx.draft());
  assert.equal(resumed.form.elements.workSector.value, 'care'); assert.equal(resumed.d.querySelector('[data-work-option="care"]').open, true);
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'japanese');
  assert.deepEqual(ctx.errors, []); assert.deepEqual(resumed.errors, []);
});
test('React goal and sector roots unmount without live handlers; host goal edits still synchronize their native radios', async t => {
  const ctx = await fixture(t, 'ru', { goal: 'work', workTarget: 'ssw', workSector: 'care', __question: 'workSector' }), { d, w, form } = ctx;
  form.elements.goal.value = 'travel'; form.querySelector('[value="travel"][name="goal"]').dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(form.elements.goal.value, 'travel'); assert.equal(form.querySelector('[value="travel"][name="goal"]').checked, true);
  assert.equal(form.querySelector('[data-work-sectors-root] [data-quiz-value="care"]').disabled, true);
  const oldRadio = form.querySelector('[value="work"][name="goal"]'), oldChoice = form.querySelector('[data-work-sectors-root] [data-quiz-value="care"]');
  const before = w.localStorage.getItem('jsgPersonalRouteDraftV1');
  w.JSGRouteLanguages.unmountSummaries(form);
  for (const host of form.querySelectorAll('[data-goal-picker-root], [data-work-sectors-root]')) assert.equal(host.children.length, 0);
  oldRadio.click(); oldChoice.click(); assert.equal(w.localStorage.getItem('jsgPersonalRouteDraftV1'), before);
  assert.deepEqual(ctx.errors, []);
});
