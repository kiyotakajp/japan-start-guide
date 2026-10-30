import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, quiz, workLayout, css] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'frontend/route/quiz-adapter.ts', 'assets/js/work-quiz-design.js', 'assets/css/route-quiz.css'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const value = () => ({ question: 'workTarget', position: 2, total: 10, title: 'Work path', hint: 'Inspect without selecting', goal: 'Work', disabled: false, copy: { question: 'Question', of: 'of', back: 'Back', next: 'Continue', build: 'Build', resume: 'Saved on this device' } });
function fixture(t, full = false, language = 'en', draft = {}) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(full ? html : '<main class="route-app"><div class="route-progress-wrap"></div><form><header class="route-step-heading"></header><footer class="route-form-actions"></footer></form></main>', { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'work', workTarget: 'company', japanese: 'n2', __question: 'workTarget', ...draft }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error)); for (const source of full ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  return { dom, w, d, errors, form: d.querySelector('form'), draft: () => w.localStorage.getItem('jsgPersonalRouteDraftV1') };
}

test('frame bridge keeps native focus/IDs, uses latest actions and never saves on presentation updates', t => {
  const { w, d, form, errors } = fixture(t), api = w.JSGRouteLanguages, actions = [], data = value(), header = form.querySelector('header');
  const frame = api.mountQuizFrame(form, { onNext: () => actions.push('next'), onBack: () => actions.push('back') });
  assert.equal(api.mountQuizFrame(form, { onNext: () => assert.fail('Duplicate binding'), onBack() {} }), frame); assert.deepEqual(actions, []);
  frame.update(header, data); const next = d.getElementById('routeNext'), back = d.getElementById('routeBack'), heading = header.querySelector('h2');
  next.focus(); frame.update(header, { ...data, title: 'Translated title', copy: { ...data.copy, next: '次へ' } }); assert.equal(d.activeElement, next); assert.equal(d.getElementById('routeNext'), next); assert.equal(header.querySelector('h2'), heading); next.click(); back.click(); assert.deepEqual(actions, ['next', 'back']);
  frame.update(header, { ...data, position: 1, question: 'goal' }); back.click(); assert.deepEqual(actions, ['next', 'back']); assert.equal(back.hidden, true);
  assert.equal(d.querySelectorAll('.work-progress-percent').length, 1); assert.equal(form.querySelector('[data-route-copy]'), null); assert.equal(w.localStorage.length, 1); assert.deepEqual(errors, []);
});

test('hidden, inert, locked and retired questionnaire controls cannot navigate or resurrect roots', t => {
  const { w, d, form, errors } = fixture(t), frame = w.JSGRouteLanguages.mountQuizFrame(form, { onNext: () => assert.fail('Inactive next'), onBack: () => assert.fail('Inactive back') }), data = value(), header = form.querySelector('header');
  frame.update(header, data); const next = d.getElementById('routeNext'), back = d.getElementById('routeBack');
  for (const attribute of ['hidden', 'inert']) { form.setAttribute(attribute, ''); next.click(); back.click(); form.removeAttribute(attribute); }
  frame.update(header, { ...data, disabled: true }); next.click(); back.click(); frame.hideResume(); assert.equal(d.querySelector('.quiz-resume').hidden, true);
  w.JSGRouteLanguages.unmount(header); assert.equal(frame.update(header, data), false); next.click(); back.click();
  frame.destroy(); frame.destroy(); assert.equal(d.querySelector('[data-quiz-frame-root] button'), null); assert.equal(d.querySelector('.quiz-resume'), null); assert.equal(w.JSGRouteLanguages.mountQuizFrame(form, { onNext() {}, onBack() {} }), null); assert.equal(frame.update(header, null), false); assert.deepEqual(errors, []);
});

test('malformed frame snapshots fail before repaint and unknown heading hosts are rejected', t => {
  const { w, d, form } = fixture(t), frame = w.JSGRouteLanguages.mountQuizFrame(form, { onNext() {}, onBack() {} }), data = value(), header = form.querySelector('header');
  frame.update(header, data); const before = d.querySelector('.route-app').innerHTML;
  assert.throws(() => frame.update(header, { ...data, position: 99 })); assert.equal(d.querySelector('.route-app').innerHTML, before);
  assert.throws(() => frame.update(d.createElement('header'), data)); assert.equal(d.querySelector('.route-app').innerHTML, before); frame.destroy();
});

test('questionnaire roots stay distinct from result summaries and visitor aids cannot rewrite React headings', async t => {
  const { dom, w, d, form, errors } = fixture(t), frame = w.JSGRouteLanguages.mountQuizFrame(form, { onNext() {}, onBack() {} }), header = form.querySelector('header');
  frame.update(header, { ...value(), title: '学費 827,500 ¥', hint: '留学・アルバイト' });
  assert.equal(d.querySelector('[data-summary-root]'), null, 'result selectors must not find the questionnaire frame');
  const before = header.innerHTML; w.fetch = async () => ({ ok: false }); runInContext(await read('assets/js/visitor-tools.js'), dom.getInternalVMContext());
  await new Promise(resolve => setTimeout(resolve, 25)); await tick(); assert.equal(header.innerHTML, before); assert.equal(header.querySelector('.visitor-price,.visitor-term'), null);
  frame.update(header, { ...value(), title: 'A translated heading' }); await tick(); assert.equal(header.querySelector('h2').textContent, 'A translated heading'); assert.deepEqual(errors, []);
});

for (const language of ['ru', 'en', 'jp']) test(`real questionnaire frame preserves work navigation, translations, resume layout and drafts (${language})`, async t => {
  const ctx = fixture(t, true, language), { w, d, form, errors } = ctx; await tick();
  const original = ctx.draft(), next = d.getElementById('routeNext'), back = d.getElementById('routeBack');
  assert.equal(form.dataset.quizQuestion, 'workTarget'); assert.equal(d.querySelector('.work-progress-percent').textContent, '20%'); assert.equal(d.querySelectorAll('.work-progress-percent').length, 1);
  assert.equal(form.querySelectorAll('.route-form-actions .quiz-resume').length, 1); assert.equal(d.getElementById('quiz-question-workTarget').textContent, w.JSGWorkGuide.questions(language).workTarget[0]);
  assert.equal(d.getElementById('routeProgressBar').getAttribute('style'), null); assert.equal(d.querySelector('[data-quiz-frame-root] [data-route-copy]'), null);
  for (const locale of ['jp', 'en', 'ru', language]) {
    w.appI18n.changeLanguage(locale); await tick(); assert.equal(ctx.draft(), original); assert.equal(form.elements.workTarget.value, 'company'); assert.equal(d.getElementById('routeNext'), next);
    assert.equal(d.getElementById('routeProgressText').textContent, `${w.JSGRouteQuiz.copy[locale].question} 2 ${w.JSGRouteQuiz.copy[locale].of} 10`);
    assert.equal(form.querySelectorAll('.route-step-heading h2').length, 1, 'inactive hosts do not retain stale translated headings');
    if (locale !== 'ru') for (const host of d.querySelectorAll('[data-quiz-frame-root]')) assert.doesNotMatch(host.textContent, /[А-Яа-яЁё]/);
  }
  next.click(); assert.equal(form.dataset.quizQuestion, 'japanese'); assert.equal(d.activeElement.id, 'quiz-question-japanese'); assert.equal(form.contains(d.querySelector('.quiz-resume')), false);
  back.click(); assert.equal(form.dataset.quizQuestion, 'workTarget'); assert.equal(d.activeElement.id, 'quiz-question-workTarget'); assert.equal(form.querySelectorAll('.route-form-actions .quiz-resume').length, 1); assert.deepEqual(errors, []);
});

test('branch changes and native form submission advance once, keep real validation and final build labels', async t => {
  const { w, d, form, errors } = fixture(t, true, 'en', { goal: 'travel', travelStyle: 'classic', tripDays: '7', city: 'any', __question: 'goal' }); await tick();
  assert.equal(d.getElementById('routeBack').hidden, true); assert.equal(d.querySelector('[role=progressbar]').getAttribute('aria-valuemax'), '7');
  for (const radio of form.querySelectorAll('[name=goal]')) assert.equal(radio.getAttribute('aria-describedby'), 'quiz-hint-goal');
  form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); assert.equal(form.dataset.quizQuestion, 'travelStyle'); assert.equal(d.querySelector('[role=progressbar]').getAttribute('aria-valuenow'), '2');
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'tripDays');
  form.elements.tripDays.value = ''; d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'tripDays'); assert.equal(d.getElementById('routeFormError').hidden, false);
  d.querySelector('[data-quiz-unknown=tripDays]').click(); d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'city');
  d.getElementById('routeNext').click(); assert.equal(form.dataset.quizQuestion, 'targetDate'); assert.equal(form.elements.targetDate.getAttribute('aria-describedby'), 'quiz-hint-targetDate');
  d.querySelector('[data-quiz-unknown=targetDate]').click(); d.getElementById('routeNext').click(); d.querySelector('[data-quiz-unknown=budget]').click(); d.getElementById('routeNext').click();
  assert.equal(form.dataset.quizQuestion, 'companions'); assert.equal(d.getElementById('routeNext').textContent, w.JSGRouteQuiz.copy.en.build); assert.equal(d.querySelector('[role=progressbar]').getAttribute('aria-valuenow'), '7'); assert.deepEqual(errors, []);
});

test('retired DOM builders are gone; the controls host retains CSS layout and all affected assets are versioned', () => {
  assert.doesNotMatch(quiz, /heading\.textContent|hint\.textContent|routeProgressText"\)\.textContent|bar\.dataset|routeNext"\)\.textContent|note\.textContent/);
  assert.doesNotMatch(workLayout, /createElement|textContent|innerHTML/); assert.match(workLayout, /actions\.prepend\(note\)/); assert.match(css, /\.quiz-frame-controls\) \{ display: contents; \}/);
  for (const name of ['route-quiz.css', 'route-languages.js', 'work-quiz-design.js', 'route-quiz.js', 'personal-route.js', 'visitor-tools.js']) {
    const line = html.split('\n').find(value => value.includes(name)); assert.ok(line.includes('&amp;frame=react-v1'), name);
  }
});
