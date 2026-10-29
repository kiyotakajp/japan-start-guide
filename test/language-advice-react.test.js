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
  w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'study', studyTarget: 'university', studyTeaching: 'japanese', japanese: 'n3', education: 'bachelor', city: 'kyoto', __question: 'companions', ...patch }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of sources) runInContext(source, dom.getInternalVMContext());
  await tick(); assert.deepEqual(errors, []);
  return { w, d, form: d.getElementById('routeForm'), errors, draft: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteDraftV1')) };
}
const change = (ctx, name, value) => { ctx.form.elements[name].value = value; ctx.form.elements[name].dispatchEvent(new ctx.w.Event('change', { bubbles: true })); };
for (const language of ['ru', 'en', 'jp']) test(`React preparation warning and typed navigation preserve mandatory checks, English exception and restored answers (${language})`, async t => {
  const ctx = await fixture(t, language), { form, d } = ctx, advice = d.getElementById('routeLanguageAdvice');
  assert.ok(advice.hasAttribute('data-language-advice-root')); assert.equal(form.dataset.quizQuestion, 'japanese');
  assert.ok(advice.classList.contains('route-language-required')); assert.equal(advice.querySelector('[data-language-path="skip"]'), null);
  assert.match(advice.querySelector('[data-study-language-target] strong').textContent, /N1/);
  assert.equal(advice.querySelector('[data-study-language-target]').closest('details'), null);
  const english = advice.querySelector('[data-language-path="english"]'); english.click();
  assert.equal(form.dataset.quizQuestion, 'studyTeaching'); assert.equal(form.elements.studyTeaching.value, 'english');
  assert.equal(form.elements.studyTarget.value, 'university'); assert.equal(form.elements.city.value, 'kyoto');
  assert.equal(advice.classList.contains('route-language-required'), false); assert.ok(advice.querySelector('[data-language-path="skip"]'));
  assert.equal(advice.querySelector('[data-study-language-target]'), null);
  const saved = ctx.draft(); assert.equal(saved.__question, 'studyTeaching');
  const resumed = await fixture(t, language, saved);
  assert.equal(resumed.form.dataset.quizQuestion, 'studyTeaching'); assert.equal(resumed.form.elements.studyTeaching.value, 'english');
  change(ctx, 'studyTeaching', 'japanese'); assert.equal(form.dataset.quizQuestion, 'japanese');
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'japanese');
  assert.equal(d.activeElement.dataset.languagePath, 'school');
  change(ctx, 'japanese', 'n2'); assert.equal(advice.classList.contains('route-language-required'), false);
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'studyTeaching');
  if (language !== 'ru') assert.doesNotMatch(advice.textContent, /[А-Яа-яЁё]/);
  assert.deepEqual(ctx.errors, []); assert.deepEqual(resumed.errors, []);
});
test('React result advice preserves its details through translation and is unmounted before replacement', async t => {
  const ctx = await fixture(t), { d, w } = ctx, container = d.createElement('div'), host = d.createElement('section'), chosen = [];
  container.append(host); d.body.append(container);
  const answers = { goal: 'work', workTarget: 'company', japanese: 'n2', languagePath: 'skip' };
  for (const language of ['ru', 'en', 'jp']) {
    w.JSGRoutePath.panel(host, answers, language, action => chosen.push(action));
    assert.equal(host.classList.contains('route-language-required'), false);
    const details = host.querySelector('details');
    if (language === 'ru') details.open = true;
    assert.equal(details.open, true, 'React retains the inspected native disclosure');
    for (const link of host.querySelectorAll('a')) assert.equal(new URL(link.href).protocol, 'https:');
    if (language !== 'ru') assert.doesNotMatch(host.textContent, /[А-Яа-яЁё]/);
  }
  const button = host.querySelector('[data-language-path="school"]'); button.click(); assert.deepEqual(chosen, ['school']);
  w.JSGRouteLanguages.unmountSummaries(container); assert.equal(host.children.length, 0);
  button.click(); assert.deepEqual(chosen, ['school']);
  assert.deepEqual(ctx.errors, []);
});
test('mandatory language-school routing repeatedly blocks later restored questions until a real campus is chosen', async t => {
  const ctx = await fixture(t, 'ru', { goal: 'work', workTarget: 'company', japanese: 'n5', languagePath: 'school', __question: 'budget' });
  assert.equal(ctx.form.dataset.quizQuestion, 'languageSchool');
  for (let i = 0; i < 3; i++) { ctx.d.getElementById('routeNext').click(); assert.equal(ctx.form.dataset.quizQuestion, 'languageSchool'); assert.equal(ctx.d.activeElement.id, 'quizSchoolCity'); }
  ctx.d.querySelector('[data-quiz-school="language-10:Kyoto"]').click(); ctx.d.getElementById('routeNext').click();
  assert.equal(ctx.form.dataset.quizQuestion, 'education'); assert.equal(ctx.form.elements.city.value, 'kyoto');
  const saved = ctx.draft(), resumed = await fixture(t, 'jp', saved);
  assert.equal(resumed.form.dataset.quizQuestion, 'education'); assert.equal(resumed.form.elements.languageSchool.value, saved.languageSchool);
  assert.deepEqual(ctx.errors, []); assert.deepEqual(resumed.errors, []);
});
