import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, host] = await Promise.all(['personal-route.html', 'frontend/route/planner-runtime.ts'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
async function fixture(t, language = 'en') {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(html, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console }); t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'work', workTarget: 'company', japanese: 'n2', studyTeaching: 'japanese', english: 'advanced', languagePath: 'school', languageSchool: 'language-10:Kyoto', languageSchoolCity: 'Kyoto', city: 'kyoto', age: '20-29', education: 'bachelor', experience: 'up2', budget: '0', budgetUnknown: 'false', targetDate: '', targetUnknown: 'true', __question: 'japanese' }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error)); for (const source of sources) runInContext(source, dom.getInternalVMContext()); await tick(); assert.deepEqual(errors, []);
  let writes = 0; const set = w.Storage.prototype.setItem; w.Storage.prototype.setItem = function (key, value) { if (key === 'jsgPersonalRouteDraftV1') writes++; return set.call(this, key, value); };
  const form = d.getElementById('routeForm'), runtime = w.JSGRouteLanguages.mountQuestionnaireForm(form, {}, {});
  return { dom, w, d, form, runtime, errors, writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteDraftV1')) };
}

for (const language of ['ru', 'en', 'jp']) test(`typed coordinator retains restored schools and unknowns, saves one explicit event and does not save on localization (${language})`, async t => {
  const ctx = await fixture(t, language), { w, form } = ctx, initial = ctx.saved(); assert.equal(form.dataset.quizQuestion, 'japanese'); assert.equal(ctx.writes(), 0);
  for (const locale of ['jp', 'en', 'ru', language]) { w.appI18n.changeLanguage(locale); await tick(); assert.deepEqual(ctx.saved(), initial); assert.equal(ctx.writes(), 0); }
  form.elements.japanese.value = 'n3'; form.elements.japanese.dispatchEvent(new w.Event('change', { bubbles: true })); assert.equal(ctx.writes(), 1); assert.equal(ctx.saved().languageSchool, 'language-10:Kyoto'); assert.equal(ctx.saved().languagePath, 'school');
  form.elements.workTarget.value = 'ssw'; form.elements.workTarget.dispatchEvent(new w.Event('change', { bubbles: true })); assert.equal(ctx.writes(), 2); assert.equal(ctx.saved().workSector, 'undecided'); assert.equal(form.elements.languageSchool.value, ''); assert.equal(Object.hasOwn(ctx.saved(), 'languageSchool'), false, 'disabled school fields retain the existing draft envelope'); assert.equal(ctx.saved().languagePath, '');
  form.elements.budgetUnknown.value = 'true'; form.elements.budget.value = '0'; form.elements.budget.dispatchEvent(new w.Event('input', { bubbles: true })); assert.equal(ctx.writes(), 3); assert.equal(ctx.saved().budget, '0'); assert.equal(ctx.saved().budgetUnknown, 'false'); assert.equal(ctx.saved().targetUnknown, 'true'); assert.equal(ctx.saved().targetDate, ''); assert.deepEqual(ctx.errors, []);
});

test('hidden/inert or retired real questionnaire coordinators ignore stale actions and remove their event handlers', async t => {
  const ctx = await fixture(t), { form, runtime, d, w } = ctx, before = ctx.saved(), question = form.dataset.quizQuestion;
  for (const attribute of ['hidden', 'inert']) {
    form.setAttribute(attribute, ''); assert.equal(runtime.preparation('english'), false); assert.equal(runtime.change('goal'), false); form.dispatchEvent(new w.Event('submit', { cancelable: true })); form.removeAttribute(attribute);
  }
  assert.equal(ctx.writes(), 0); assert.deepEqual(ctx.saved(), before); runtime.destroy(); runtime.destroy();
  d.getElementById('routeNext').click(); form.dispatchEvent(new w.Event('change', { bubbles: true })); assert.equal(form.dataset.quizQuestion, question); assert.equal(ctx.writes(), 0); assert.equal(w.JSGRouteLanguages.mountQuestionnaireForm(form, {}, {}), null); assert.deepEqual(ctx.errors, []);
});

test('the legacy host delegates questionnaire transitions and owns no duplicate native event/validation algorithm', () => {
  assert.match(host, /mountQuestionnaireForm\(form,quiz/); assert.doesNotMatch(host, /form\.addEventListener\("(?:input|change|submit|educationStudy)"/);
  assert.doesNotMatch(host, /function validateStep|function advanceQuiz|event\.target\.name/); assert.match(host, /value => questionnaire\.preparation\(value\)/);
  for (const file of ['route-languages.js', 'personal-route.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;coordinator=typed-v1'));
});
