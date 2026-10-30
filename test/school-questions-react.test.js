import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { browserFixtures, runBrowserScript } from './helpers/browser-fixtures.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, adapter] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'frontend/route/quiz-adapter.ts'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const slot = mode => `<section data-school-question="${mode}" data-route-step="${mode}" ${mode === 'institution' ? 'hidden' : ''}><header class="route-step-heading"></header><span data-school-question-fields hidden></span><div data-school-picker-root></div></section>`;
function packet() {
  const campus = (type, city) => ({ type, schoolId: `${type}-1`, value: `${type}-1:${city}`, city, name: `${type} campus`, cityLabel: city, url: 'https://school.example/programme' });
  const common = { value: '', filter: '', disabled: false, required: false, title: 'Choose explicitly', requiredMessage: 'School required', cities: [{ value: 'kyoto', label: 'Kyoto' }, { value: 'tokyo', label: 'Tokyo' }], copy: { city: 'City', allCities: 'All', pending: 'Not chosen', later: 'Later', empty: 'No matches', website: 'Official school', chosen: 'Chosen', change: 'Change type' } };
  return { language: { ...common, kind: 'language', choices: [campus('language', 'Kyoto'), campus('language', 'Tokyo')] }, institution: { ...common, kind: 'college', choices: [campus('college', 'Kyoto'), campus('university', 'Tokyo')] } };
}
function fixture(t, full = false, language = 'en') {
  const pages = browserFixtures(), dom = pages.track(new JSDOM(full ? html : `<form><input name="untouched" value="keep">${slot('language')}${slot('institution')}</form>`, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true })); t.after(() => pages.closeAll());
  const w = dom.window, d = w.document, form = d.querySelector('form'), errors = [];
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.localStorage.setItem('siteLanguage', language);
  if (full) w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'work', workTarget: 'company', education: 'bachelor', japanese: 'n5', languagePath: 'school', languageSchool: 'language-10:Kyoto', languageSchoolCity: 'tokyo', city: 'kyoto', educationBasis: '', educationWorkTarget: '', __question: 'languageSchool' }));
  w.addEventListener('error', event => errors.push(event.error)); const evaluate = source => runBrowserScript(source, dom.getInternalVMContext()); for (const source of full ? sources : [bundle]) evaluate(source);
  return { w, d, form, errors, evaluate, field: name => form.elements.namedItem(name), step: mode => d.querySelector(`[data-school-question="${mode}"]`), saved: () => w.localStorage.getItem('jsgPersonalRouteDraftV1') };
}
function binding(f) {
  const calls = [], state = { editable: true }, data = packet(), bridge = f.w.JSGRouteLanguages;
  const callbacks = mode => ({ onChoose: value => { calls.push([mode, value]); }, onFilter: value => { calls.push(['filter', value]); }, onChangeType: () => { calls.push(['type']); } });
  const api = bridge.mountSchoolQuestions(f.form, data, { editable: () => state.editable, language: callbacks('language'), institution: callbacks('institution') });
  return { api, data, bridge, calls, state };
}

test('school bodies are lazy, native answers override forged view selections and catalogue refresh preserves metadata without fake edits', t => {
  const f = fixture(t), b = binding(f), events = []; f.form.addEventListener('change', event => events.push(event.target.name));
  assert.equal(f.d.querySelector('[data-quiz-school]'), null); assert.equal(f.field('languageSchool').value, '');
  b.api.show('language', { ...b.data.language, value: 'language-1:Tokyo', filter: 'tokyo' }); assert.equal(f.field('languageSchool').value, ''); assert.equal(f.d.getElementById('quizSchoolCity').value, '');
  f.field('languageSchool').value = 'language-1:Kyoto'; f.field('languageSchoolCity').value = 'tokyo'; f.field('educationBasis').value = 'review-token'; f.field('educationWorkTarget').value = 'company';
  const control = f.field('languageSchool'); control.required = true;
  b.api.refresh('language', b.data.language); assert.equal(f.field('languageSchool'), control); assert.equal(control.value, 'language-1:Kyoto'); assert.equal(control.required, true); assert.equal(f.d.getElementById('quizSchoolCity').value, 'tokyo');
  b.api.show('institution', b.data.institution); assert.equal(f.field('educationBasis').value, 'review-token'); assert.equal(f.field('educationWorkTarget').value, 'company');
  b.api.refresh('language', { ...b.data.language, choices: [] }); assert.equal(control.value, ''); assert.equal(f.field('educationWorkTarget').value, 'company'); assert.deepEqual(events, []); assert.deepEqual(b.calls, []); assert.deepEqual(f.errors, []);
});

test('live controls reject hidden, inert, disabled, inherited-disabled, detached and save-locked actions; retirement cannot resurrect portals', t => {
  const f = fixture(t), b = binding(f); b.api.show('language', b.data.language); const button = f.d.querySelector('[data-quiz-school]'); button.click(); assert.equal(b.calls.length, 1);
  for (const [lock, unlock] of [
    [() => { b.state.editable = false; }, () => { b.state.editable = true; }],
    [() => { f.form.hidden = true; }, () => { f.form.hidden = false; }],
    [() => f.form.setAttribute('inert', ''), () => f.form.removeAttribute('inert')],
    [() => { f.step('language').hidden = true; }, () => { f.step('language').hidden = false; }],
    [() => { f.field('languageSchool').disabled = true; }, () => { f.field('languageSchool').disabled = false; }],
  ]) { lock(); button.click(); assert.equal(b.calls.length, 1); unlock(); }
  const fieldset = f.d.createElement('fieldset'); fieldset.disabled = true; f.form.before(fieldset); fieldset.append(f.form); button.click(); assert.equal(b.calls.length, 1); fieldset.before(f.form); fieldset.remove();
  f.form.remove(); button.click(); assert.equal(b.calls.length, 1); f.d.body.append(f.form);
  b.bridge.unmountSummaries(f.form); button.click(); assert.equal(b.calls.length, 1); assert.equal(b.api.show('language', null), null); assert.equal(b.api.refresh('institution', null), null); assert.equal(b.bridge.mountSchoolQuestions(f.form, null, null), null);
  for (const mode of ['language', 'institution']) assert.equal(f.step(mode).querySelector('[data-school-picker-root]').childNodes.length, 0); assert.equal(f.field('educationBasis'), null); assert.equal(f.field('untouched').value, 'keep'); assert.deepEqual(f.errors, []);
});

test('required preparation cannot defer; wrong-mode packets and occupied slots fail without changing an existing question', t => {
  const f = fixture(t), b = binding(f); b.api.show('language', { ...b.data.language, required: true }); const later = f.d.querySelector('[data-quiz-school-later]'); assert.equal(later.disabled, true); later.click(); assert.deepEqual(b.calls, []);
  assert.equal(b.bridge.mountSchoolQuestions(f.form, null, null), b.api); assert.throws(() => b.api.show('institution', b.data.language)); assert.throws(() => b.api.refresh('unknown', {})); assert.equal(f.field('languageSchool').value, '');
  const other = fixture(t); other.step('language').querySelector('[data-school-question-fields]').textContent = 'Existing content'; assert.throws(() => other.w.JSGRouteLanguages.mountSchoolQuestions(other.form, packet(), {}), /occupied/); assert.equal(other.d.querySelector('[data-school-questions-root]'), null); assert.equal(other.field('educationBasis'), null);
});

for (const language of ['ru', 'en', 'jp']) test(`full school question keeps the exact campus, off-filter selection, native identity and focus across locales (${language})`, async t => {
  const f = fixture(t, true, language); await tick(); const before = f.saved(), select = f.field('languageSchool'), filter = f.field('languageSchoolCity'), header = f.step('language').querySelector('h2');
  assert.equal(f.form.dataset.quizQuestion, 'languageSchool'); assert.equal(f.form.querySelectorAll('[data-school-questions-root]').length, 1); assert.equal(select.value, 'language-10:Kyoto'); assert.equal(filter.value, 'tokyo');
  const events = []; f.form.addEventListener('change', event => events.push(event.target.name)); const button = f.d.querySelector('[data-quiz-school]'); button.focus();
  for (const next of ['jp', 'ru', 'en', language]) {
    f.w.appI18n.changeLanguage(next); await tick(); assert.equal(f.saved(), before); assert.equal(f.field('languageSchool'), select); assert.equal(f.field('languageSchoolCity'), filter); assert.equal(select.value, 'language-10:Kyoto'); assert.equal(filter.value, 'tokyo'); assert.equal(f.step('language').querySelector('h2'), header); assert.equal(f.d.activeElement, button);
    if (next !== 'ru') assert.doesNotMatch(f.step('language').textContent, /[А-Яа-яЁё]/);
  }
  f.w.fetch = async () => ({ ok: false }); const contents = f.step('language').innerHTML; f.evaluate(await read('assets/js/visitor-tools.js')); await new Promise(resolve => setTimeout(resolve, 25)); assert.equal(f.step('language').innerHTML, contents); assert.deepEqual(events, []); assert.deepEqual(f.errors, []);
});

test('imperative school step/option builders are removed and every changed client asset has a coordinated revision', () => {
  assert.doesNotMatch(adapter, /new Option|institutionValue\.replaceChildren|schoolValue\.replaceChildren|institutionStep\.append|schoolStep\.append|schoolHeading|institutionHeading/);
  assert.match(adapter, /mountSchoolQuestions/); assert.equal([...html.matchAll(/data-school-question="/g)].length, 2);
  for (const name of ['route-languages.js', 'route-quiz.js', 'personal-route.js', 'visitor-tools.js']) assert.ok(html.split('\n').find(line => line.includes(name)).includes('&amp;school-questions=react-v1'), name);
});
