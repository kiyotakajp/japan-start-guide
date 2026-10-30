import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { browserFixtures, runBrowserScript } from './helpers/browser-fixtures.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, adapter, workGuide, explorer] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'frontend/route/quiz-adapter.ts', 'assets/js/work-guide.js', 'assets/js/work-explorer.js'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const selectNames = ['age','workTarget','workSector','education','japanese','studyTeaching','english','studyTarget','experience','travelStyle','city','companions'], optional = ['budget','targetDate','tripDays'];
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
function fixture(t, full = true, language = 'en') {
  const pages = browserFixtures(), dom = pages.track(new JSDOM(html, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true })); t.after(() => pages.closeAll());
  const w = dom.window, d = w.document, form = d.querySelector('form'), errors = [], evaluate = source => runBrowserScript(source, dom.getInternalVMContext());
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'travel', travelStyle: 'classic', tripDays: '7', city: 'any', targetDate: '', targetUnknown: 'true', budget: '0', budgetUnknown: 'false', companions: 'solo', __question: 'targetDate' }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error)); for (const source of full ? sources : [bundle, explorer, workGuide]) evaluate(source);
  return { w, d, form, errors, evaluate, field: name => form.elements.namedItem(name), saved: () => w.localStorage.getItem('jsgPersonalRouteDraftV1') };
}
const presentation = f => ({ language: 'en', work: f.w.JSGWorkExplorer.workChoiceData('en'), sectors: f.w.JSGWorkExplorer.sectorChoiceData('en') });
function direct(t) {
  const f = fixture(t, false), names = [...selectNames, ...optional], text = { prompt: 'Choose', labels: Object.fromEntries(names.map(name => [name, name])), options: Object.fromEntries(selectNames.map(name => [name, name === 'studyTarget' ? [['undecided','Undecided'],['college','College']] : [['first','First'],['second','Second']]])) };
  f.w.JSGRouteLanguages.mountQuestionnaireFields(f.form, text); f.form.hidden = false; f.form.removeAttribute('inert');
  const state = { editable: true }, calls = [], copy = presentation(f), api = f.w.JSGRouteLanguages.mountQuestionnaireContent(f.form, copy, { editable: () => state.editable, education: action => calls.push(action), edit: name => calls.push(name) });
  const packet = question => ({ question, choices: Object.fromEntries(selectNames.map(name => [name, { title: name, value: f.field(name).value, disabled: f.field(name).disabled, options: [...f.field(name).options].map(option => [option.value, option.textContent]) }])),
    education: { goal: 'work', workTarget: 'company', studyTarget: 'undecided', education: 'bachelor', educationBasis: '', educationWorkTarget: '' }, optional: Object.fromEntries(optional.map(name => [name, { unknown: f.field(name === 'targetDate' ? 'targetUnknown' : name === 'tripDays' ? 'tripDaysUnknown' : 'budgetUnknown').value === 'true', disabled: f.field(name).disabled, label: 'Unknown', monthsLabel: 'In {n} months' }])),
    trail: { hidden: false, disabled: false, title: 'Answers', edit: 'Edit', unknown: 'Unknown', entries: [{ id: 'city', question: 'City', value: 'First' }] } });
  return { ...f, api, state, calls, copy, packet };
}

for (const language of ['ru', 'en', 'jp']) test(`shared questionnaire content preserves native drafts, disclosure state, single events and edited-question focus (${language})`, async t => {
  const f = fixture(t, true, language); await tick(); const saved = f.saved(), budget = f.field('budget'), date = f.field('targetDate'), trail = f.d.querySelector('.quiz-trail');
  assert.equal(f.form.querySelectorAll('[data-questionnaire-content-root]').length, 1); trail.open = true; trail.dispatchEvent(new f.w.Event('toggle')); await tick();
  for (const next of ['jp', 'ru', 'en', language]) { f.w.appI18n.changeLanguage(next); await tick(); assert.equal(f.saved(), saved); assert.equal(f.field('budget'), budget); assert.equal(f.field('targetDate'), date); assert.equal(budget.value, '0'); assert.equal(date.value, ''); assert.equal(f.d.querySelector('.quiz-trail'), trail); assert.equal(trail.open, true); if (next !== 'ru') assert.doesNotMatch(trail.textContent, /[А-Яа-яЁё]/); }
  const events = []; f.form.addEventListener('change', event => events.push(event.target));
  f.d.querySelector('[data-quiz-unknown="targetDate"]').click(); assert.deepEqual(events, [f.form]); assert.equal(f.field('targetUnknown').value, 'true');
  f.d.querySelector('[data-quiz-months="6"]').click(); assert.equal(events.length, 2); assert.equal(events[1], date); assert.equal(date.value, f.w.JSGRouteLanguages.monthShortcut(new f.w.Date(), 6)); assert.equal(f.field('targetUnknown').value, 'false');
  f.d.querySelector('[data-quiz-edit="city"]').click(); assert.equal(f.form.dataset.quizQuestion, 'city'); assert.equal(f.d.activeElement.id, 'quiz-question-city'); assert.equal(trail.open, false); assert.equal(JSON.parse(f.saved()).__question, 'city');
  f.w.fetch = async () => ({ ok: false }); const before = [...f.form.querySelectorAll('[data-questionnaire-content]')].map(node => node.innerHTML); f.evaluate(await read('assets/js/visitor-tools.js')); await new Promise(resolve => setTimeout(resolve, 25)); assert.deepEqual([...f.form.querySelectorAll('[data-questionnaire-content]')].map(node => node.innerHTML), before); assert.deepEqual(f.errors, []);
});

test('fresh native membership, visibility, inherited-disabled and save locks guard choices before dispatching an edit', t => {
  const f = direct(t), changes = []; f.api.update(f.packet('age')); f.form.addEventListener('change', event => changes.push(event.target.name));
  const group = f.form.querySelector('[data-questionnaire-content="age"]'), button = group.querySelector('[data-quiz-value="second"]'); button.click(); assert.equal(f.field('age').value, 'second'); assert.deepEqual(changes, ['age']);
  for (const [lock, unlock] of [
    [() => { f.state.editable = false; }, () => { f.state.editable = true; }], [() => { f.form.hidden = true; }, () => { f.form.hidden = false; }],
    [() => f.form.setAttribute('inert',''), () => f.form.removeAttribute('inert')], [() => { f.field('age').disabled = true; }, () => { f.field('age').disabled = false; }],
    [() => { group.hidden = true; }, () => { group.hidden = false; }],
  ]) { lock(); button.click(); assert.deepEqual(changes, ['age']); unlock(); }
  const fieldset = f.d.createElement('fieldset'); fieldset.disabled = true; f.form.before(fieldset); fieldset.append(f.form); button.click(); assert.deepEqual(changes, ['age']); fieldset.before(f.form); fieldset.remove();
  const forged = f.packet('age'); forged.choices.age.options.push(['forged','Forged']); f.api.update(forged); group.querySelector('[data-quiz-value="forged"]').click(); assert.deepEqual(changes, ['age']); assert.equal(f.field('age').value, 'second'); assert.deepEqual(f.errors, []);
  f.w.JSGRouteLanguages.unmount(f.form.querySelector('[data-questionnaire-fields-root]')); button.click(); assert.equal(f.api.active(), false); assert.equal(f.api.localize(f.copy), false); assert.deepEqual(changes, ['age']); assert.deepEqual(f.errors, []);
});

test('inactive question controls and stale history cannot write; invalid packets are atomic and retirement cannot recreate UI', t => {
  const f = direct(t), changes = []; f.api.update(f.packet('targetDate')); f.form.addEventListener('change', event => changes.push(event.type));
  const date = f.field('targetDate'); date.value = ''; const stale = f.d.querySelector('[data-quiz-unknown="targetDate"]'); f.api.update(f.packet('budget')); stale.click(); assert.deepEqual(changes, []); assert.equal(date.value, '');
  const snapshot = f.form.innerHTML; assert.throws(() => f.api.update({ ...f.packet('age'), choices: {} })); assert.equal(f.form.innerHTML, snapshot); assert.equal(f.api.active(), true);
  const edit = f.d.querySelector('[data-quiz-edit="city"]'); f.state.editable = false; edit.click(); assert.deepEqual(f.calls, []); f.state.editable = true;
  f.form.remove(); stale.click(); assert.deepEqual(changes, []); f.d.body.append(f.form);
  f.w.JSGRouteLanguages.unmountSummaries(f.form); stale.click(); edit.click(); assert.equal(f.api.active(), false); assert.equal(f.api.update(null), null); assert.equal(f.api.localize(null), false); assert.equal(f.w.JSGRouteLanguages.mountQuestionnaireContent(f.form,null,null), null); assert.deepEqual(f.calls, []); assert.deepEqual(f.errors, []);
});

test('missing/occupied view slots fail before partial mounting and duplicate setup is idempotent', t => {
  const f = direct(t); assert.equal(f.w.JSGRouteLanguages.mountQuestionnaireContent(f.form,null,null), f.api);
  const other = fixture(t, false); other.form.querySelector('[data-questionnaire-content="age"]').textContent = 'Existing UI';
  assert.throws(() => other.w.JSGRouteLanguages.mountQuestionnaireContent(other.form,presentation(other),{}), /occupied/); assert.equal(other.form.querySelector('[data-questionnaire-content-root]'), null);
});

test('questionnaire DOM assembly is retired, shared model presenters remain data-only and all cooperating assets are revised', () => {
  assert.doesNotMatch(adapter, /createElement|const node\s*=|wrappers|optionalHosts|refreshOptions|\.after\(|\.append\(|\.before\(|root\.JSGRouteLanguages\.(choices|optionalControl|educationNotice|answerTrail)\(/);
  assert.match(adapter, /mountQuestionnaireContent/); assert.match(adapter, /workChoiceData/);
  for (const name of ['route-languages.js','route-quiz.js','work-explorer.js','personal-route.js','visitor-tools.js']) assert.ok(html.split('\n').find(line => line.includes(name)).includes('&amp;content=react-v1'), name);
});
