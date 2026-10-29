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
  w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'work', workTarget: 'company', education: 'bachelor', japanese: 'n5', languagePath: 'school', languageSchool: '', city: '', __question: 'languageSchool', ...patch }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of sources) runInContext(source, dom.getInternalVMContext());
  await tick(); assert.deepEqual(errors, []);
  return { w, d, errors, form: d.getElementById('routeForm'), draft: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteDraftV1')) };
}
function change(ctx, element, value) { element.value = value; element.dispatchEvent(new ctx.w.Event('change', { bubbles: true })); }
for (const language of ['ru', 'en', 'jp']) test(`React school filter saves once, never chooses a campus, and retains choice and focus (${language})`, async t => {
  const ctx = await fixture(t, language), { form, d, w } = ctx;
  assert.ok(d.querySelector('.quiz-school-step [data-school-picker-root]'));
  assert.equal(form.elements.languageSchoolCity.type, 'hidden', 'legacy field remains outside the React-owned UI');
  const events = []; form.addEventListener('change', event => events.push(event.target.name));
  change(ctx, d.getElementById('quizSchoolCity'), 'kyoto');
  assert.deepEqual(events, ['languageSchoolCity']);
  assert.equal(ctx.draft().languageSchoolCity, 'kyoto'); assert.equal(ctx.draft().languageSchool, '');
  assert.equal(form.elements.city.value, '');
  assert.ok([...d.querySelectorAll('[data-quiz-school]')].every(button => button.dataset.quizSchool.endsWith(':Kyoto')));
  const button = d.querySelector('[data-quiz-school="language-10:Kyoto"]'); button.click();
  assert.equal(d.activeElement, button); assert.equal(ctx.draft().languageSchool, 'language-10:Kyoto');
  assert.equal(ctx.draft().city, 'kyoto');
  for (const next of ['en', 'jp', 'ru']) {
    w.appI18n.changeLanguage(next);
    assert.equal(form.elements.languageSchool.value, 'language-10:Kyoto');
    assert.equal(d.querySelector('[data-quiz-school="language-10:Kyoto"]'), button, 'React keeps the same keyed card');
    assert.equal(d.activeElement, button);
    if (next !== 'ru') assert.doesNotMatch(d.querySelector('.quiz-school-step').textContent, /[А-Яа-яЁё]/);
  }
  change(ctx, d.getElementById('quizSchoolCity'), 'tokyo');
  assert.equal(form.elements.city.value, 'kyoto'); assert.equal(ctx.draft().languageSchool, 'language-10:Kyoto');
  assert.equal(d.querySelector('.quiz-school-grid').getAttribute('aria-invalid'), 'false');
  assert.match(d.getElementById('quizSchoolRequirement').textContent, /Kyoto/);
  const snapshot = ctx.draft(), resumed = await fixture(t, 'jp', snapshot);
  assert.equal(resumed.form.elements.languageSchool.value, snapshot.languageSchool);
  assert.equal(resumed.d.getElementById('quizSchoolCity').value, 'tokyo');
  assert.deepEqual(ctx.errors, []); assert.deepEqual(resumed.errors, []);
});
test('institution choice after language school keeps the first city and offers only the requested institution type', async t => {
  const ctx = await fixture(t, 'ru', { goal: 'study', studyTarget: 'college', studyTeaching: 'japanese', japanese: 'n3', educationWorkTarget: 'company', languageSchool: 'language-10:Kyoto', city: 'kyoto', __question: 'educationInstitution' });
  const { d, form } = ctx;
  assert.equal(form.dataset.quizQuestion, 'educationInstitution');
  change(ctx, d.getElementById('quizInstitutionCity'), 'tokyo');
  assert.equal(form.elements.city.value, 'kyoto'); assert.equal(form.elements.educationInstitution.value, '');
  const buttons = [...d.querySelectorAll('[data-quiz-institution]')];
  assert.ok(buttons.length > 0); assert.ok(buttons.every(button => /^college-\d+:Tokyo$/.test(button.dataset.quizInstitution)));
  buttons[0].click();
  assert.equal(form.elements.languageSchool.value, 'language-10:Kyoto'); assert.equal(form.elements.city.value, 'kyoto');
  assert.equal(ctx.draft().educationInstitution, buttons[0].dataset.quizInstitution);
  assert.equal(d.querySelector('.quiz-institution-step .quiz-school-grid').getAttribute('aria-invalid'), 'false');
  d.querySelector('.quiz-institution-step .btn-secondary').click(); assert.equal(form.dataset.quizQuestion, 'studyTarget');
  assert.deepEqual(ctx.errors, []);
});
test('picker roots can be unmounted without leaving live selection handlers', async t => {
  const ctx = await fixture(t), button = ctx.d.querySelector('[data-quiz-school]');
  const before = ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1');
  ctx.w.JSGRouteLanguages.unmountSummaries(ctx.form);
  assert.equal(ctx.d.querySelector('[data-school-picker-root]').children.length, 0);
  button.click(); assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1'), before);
  assert.deepEqual(ctx.errors, []);
});
