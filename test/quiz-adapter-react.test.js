import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { browserFixtures, runBrowserScript } from './helpers/browser-fixtures.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, facade, adapter] = await Promise.all(['personal-route.html', 'assets/js/route-quiz.js', 'frontend/route/quiz-adapter.ts'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(async path => [path, await read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)]));
const pages = browserFixtures(); afterEach(() => pages.closeAll());
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
async function fixture(language = 'en') {
  const dom = pages.track(new JSDOM(html, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true })), w = dom.window;
  w.localStorage.setItem('siteLanguage', language);
  w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({ goal: 'work', workTarget: 'company', japanese: 'n2', budget: '1234567', budgetUnknown: 'false', targetDate: '2027-04', targetUnknown: 'false', __question: 'targetDate' }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  const errors = []; w.addEventListener('error', event => errors.push(event.error));
  let controller, args;
  for (const [path, source] of sources) {
    if (path.startsWith('assets/js/personal-route.js')) {
      const api = w.JSGRouteQuiz;
      w.JSGRouteQuiz = { ...api, mount(...input) { args = input; controller = api.mount(...input); return controller; } };
    }
    runBrowserScript(source, dom.getInternalVMContext());
  }
  await tick(); assert.deepEqual(errors, []); assert.ok(controller);
  return { dom, w, d: w.document, form: w.document.getElementById('routeForm'), controller, args, errors, saved: () => w.localStorage.getItem('jsgPersonalRouteDraftV1') };
}

test('classic quiz entry is a data-free facade over the compiled typed API', () => {
  const dom = new JSDOM('', { runScripts: 'outside-only' });
  try {
    const api = Object.freeze({ mountRouteQuiz() {}, quizCopy: {}, selectedQuizSchool() {}, selectedQuizInstitution() {} });
    dom.window.JSGRouteLanguages = api; runBrowserScript(facade, dom.getInternalVMContext());
    assert.equal(dom.window.JSGRouteQuiz.mount, api.mountRouteQuiz); assert.equal(dom.window.JSGRouteQuiz.copy, api.quizCopy);
    assert.equal(dom.window.JSGRouteQuiz.selectedSchool, api.selectedQuizSchool); assert.equal(dom.window.JSGRouteQuiz.selectedInstitution, api.selectedQuizInstitution); assert.ok(Object.isFrozen(dom.window.JSGRouteQuiz));
  } finally { dom.window.close(); }
  assert.doesNotMatch(facade, /createElement|querySelector|localStorage|const copy|schoolChoices/);
  assert.doesNotMatch(adapter, /:\s*any\b|as any\b|@ts-ignore|@ts-nocheck|createElement|innerHTML|localStorage/);
  for (const name of ['route-languages.js', 'route-quiz.js', 'personal-route.js']) assert.ok(html.split('\n').find(line => line.includes(name)).includes('&amp;adapter=typed-v1'), name);
});
for (const language of ['ru', 'en', 'jp']) test(`typed quiz restores existing drafts and keeps localization presentation-only (${language})`, async () => {
  const f = await fixture(language), before = f.saved(), controls = f.controller.fields(), api = f.w.JSGRouteLanguages;
  assert.equal(f.controller.current(), 'targetDate'); assert.equal(f.form.elements.budget.value, '1234567');
  assert.equal(f.form.elements.targetDate.value, '2027-04'); assert.equal(controls[0], f.form.elements.targetDate);
  assert.equal(f.controller.copy(), api.quizCopy[language]); f.controller.refresh();
  assert.equal(f.saved(), before); assert.equal(f.controller.current(), 'targetDate'); assert.equal(f.form.elements.targetDate.value, '2027-04');
  assert.deepEqual(f.errors, []);
});
test('repeated compatibility loading and mount reuse one controller; retired views cannot restart it', async () => {
  const f = await fixture(), before = f.saved(), roots = f.form.querySelectorAll('[data-questionnaire-content-root],[data-school-questions-root]').length;
  runBrowserScript(facade, f.dom.getInternalVMContext());
  assert.equal(f.w.JSGRouteQuiz.mount(...f.args), f.controller); assert.equal(f.form.querySelectorAll('[data-questionnaire-content-root],[data-school-questions-root]').length, roots);
  assert.equal(f.saved(), before); f.controller.go(1); assert.equal(f.controller.current(), 'budget');
  const retiredHost = f.form.querySelector('[data-questionnaire-content-root]');
  f.w.JSGRouteLanguages.unmountSummaries(f.form); const current = f.controller.current(), saved = f.saved();
  f.controller.go(1); f.controller.restore('goal'); f.controller.reset(); f.controller.refresh(); f.controller.render(); f.controller.focus(); f.controller.invalidFocus(); f.controller.hideNote();
  assert.equal(f.controller.current(), current); assert.equal(f.controller.sequence().length, 0); assert.equal(f.controller.fields().length, 0);
  assert.equal(f.controller.validateEducation(), false); assert.equal(f.controller.validatePreparation(), false);
  assert.equal(f.w.JSGRouteQuiz.mount(...f.args), f.controller); assert.equal(f.form.querySelector('[data-questionnaire-content-root]'), retiredHost); assert.equal(retiredHost.childNodes.length, 0); assert.equal(f.saved(), saved); assert.deepEqual(f.errors, []);
});
