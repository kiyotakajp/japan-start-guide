import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { browserFixtures, runBrowserScript } from './helpers/browser-fixtures.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, source] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'frontend/route/planner-runtime.ts'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const names = ['age', 'workTarget', 'workSector', 'education', 'japanese', 'studyTeaching', 'english', 'studyTarget', 'experience', 'travelStyle', 'city', 'companions', 'tripDays', 'budget', 'targetDate'];
const selectNames = names.slice(0, 12);
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const draft = { goal: 'work', workTarget: 'company', age: '20-29', education: 'bachelor', japanese: 'n2', experience: 'up2', city: 'kyoto', budget: '0', targetDate: '', budgetUnknown: 'false', targetUnknown: 'true', __question: 'budget' };
function fixture(t, language = 'en', full = true) {
  const pages = browserFixtures(), dom = pages.track(new JSDOM(full ? html : `<form><input type="hidden" name="untouched" value="keep">${names.map(name => `<label data-questionnaire-field="${name}"></label>`).join('')}</form>`, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true }));
  t.after(() => pages.closeAll()); const w = dom.window, d = w.document, errors = [], form = d.querySelector('form');
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify(draft));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error)); for (const item of full ? sources : [bundle]) runBrowserScript(item, dom.getInternalVMContext());
  return { w, d, form, errors, evaluate: source => runBrowserScript(source, dom.getInternalVMContext()), field: name => form.elements.namedItem(name), saved: () => w.localStorage.getItem('jsgPersonalRouteDraftV1') };
}
const packet = () => ({ prompt: 'Choose', labels: Object.fromEntries(names.map(name => [name, `Label ${name}`])), options: Object.fromEntries(selectNames.map(name => [name, name === 'studyTarget' ? [['undecided', 'Undecided'], ['college', 'College']] : [['first', 'First'], ['second', 'Second']]])) });

for (const language of ['ru', 'en', 'jp']) test(`real questionnaire fields preserve draft values, profile state, identity and focus across locales (${language})`, async t => {
  const f = fixture(t, language); await tick(); const before = f.saved(), controls = names.map(name => f.field(name)), budget = f.field('budget'), date = f.field('targetDate');
  assert.equal(f.form.dataset.quizQuestion, 'budget'); assert.equal(f.form.querySelectorAll('[data-questionnaire-fields-root]').length, 1); assert.equal(f.field('budget').value, '0'); assert.equal(date.value, '');
  budget.focus(); budget.setCustomValidity('Keep native validation');
  for (const locale of ['jp', 'ru', 'en', language]) {
    f.w.appI18n.changeLanguage(locale); await tick(); assert.equal(f.saved(), before); assert.equal(f.d.activeElement, budget); assert.equal(budget.validationMessage, 'Keep native validation');
    for (const [i, name] of names.entries()) { assert.equal(f.field(name), controls[i]); assert.equal(f.form.querySelectorAll(`[name="${name}"]`).length, 1); }
    assert.equal(f.field('workTarget').value, 'company'); assert.equal(f.field('japanese').value, 'n2'); assert.equal(f.field('city').value, 'kyoto'); assert.equal(date.value, '');
    assert.equal(f.field('travelStyle').disabled, true); assert.equal(f.field('tripDays').disabled, true);
    if (locale !== 'ru') for (const label of f.form.querySelectorAll('[data-questionnaire-field]')) assert.doesNotMatch(label.textContent, /[А-Яа-яЁё]/);
  }
  budget.setCustomValidity(''); budget.value = ''; budget.dispatchEvent(new f.w.Event('input', { bubbles: true })); assert.equal(JSON.parse(f.saved()).budget, '');
  assert.deepEqual(f.errors, []);
});

test('field bridge reconciles options without changing amounts or dispatching fake edits and retires every portal together', t => {
  const f = fixture(t, 'en', false), first = packet(), bridge = f.w.JSGRouteLanguages, binding = bridge.mountQuestionnaireFields(f.form, first), events = [];
  assert.equal(bridge.mountQuestionnaireFields(f.form, null), binding); const city = f.field('city'), budget = f.field('budget');
  f.form.addEventListener('change', event => events.push(event.type)); city.value = 'second'; city.disabled = true; city.required = false; budget.value = '0'; budget.focus();
  binding.update({ ...first, prompt: 'Translated', options: { ...first.options, city: [['first', 'One'], ['second', 'Two']] } }); assert.equal(city.value, 'second'); assert.equal(city.disabled, true); assert.equal(city.required, false); assert.equal(budget.value, '0'); assert.equal(f.d.activeElement, budget); assert.deepEqual(events, []);
  binding.update({ ...first, options: { ...first.options, city: [['first', 'Only current option']] } }); assert.equal(city.value, ''); assert.equal(budget.value, '0'); assert.deepEqual(events, []);
  assert.throws(() => binding.update({ ...first, labels: {} })); assert.equal(city.value, '');
  bridge.unmountSummaries(f.form); assert.equal(binding.update(null), false); assert.equal(bridge.mountQuestionnaireFields(f.form, first), null);
  for (const name of names) assert.equal(f.field(name), null); assert.equal(f.field('untouched').value, 'keep'); assert.deepEqual(f.errors, []);
});

test('invalid or occupied field slots fail before partial mounting, and missing data does not manufacture choices', t => {
  const f = fixture(t, 'en', false), bridge = f.w.JSGRouteLanguages;
  f.d.querySelector('[data-questionnaire-field="city"]').textContent = 'Existing content';
  assert.throws(() => bridge.mountQuestionnaireFields(f.form, packet()), /occupied/); assert.equal(f.form.querySelector('[data-questionnaire-fields-root]'), null); assert.equal(f.field('age'), null);
  f.d.querySelector('[data-questionnaire-field="city"]').textContent = '';
  assert.throws(() => bridge.mountQuestionnaireFields(f.form, { ...packet(), options: {} })); assert.equal(f.field('age'), null);
});

test('visitor aids leave React-owned labels and options untouched, including portal targets', async t => {
  const f = fixture(t); await tick(); const before = names.map(name => f.field(name).closest('label').innerHTML);
  f.w.fetch = async () => ({ ok: false }); f.evaluate(await read('assets/js/visitor-tools.js'));
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.deepEqual(names.map(name => f.field(name).closest('label').innerHTML), before); assert.deepEqual(f.errors, []);
});

test('field HTML/option builders are retired and both halves of the bridge are cache-versioned', () => {
  assert.doesNotMatch(source, /function populateSelect|select\.replaceChildren|new Option|option\.textContent\s*=|routeStudyTargetLabel"\)\.textContent/);
  assert.equal([...html.matchAll(/data-questionnaire-field=/g)].length, 15); assert.doesNotMatch(html, /<select name="(?:age|education|budget|city)"/);
  for (const name of ['route-languages.js', 'personal-route.js', 'visitor-tools.js']) assert.ok(html.split('\n').find(line => line.includes(name)).includes('&amp;fields=react-v1'), name);
});
