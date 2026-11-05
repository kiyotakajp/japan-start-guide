import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { browserFixtures, runBrowserScript } from './helpers/browser-fixtures.js';
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, hostSource, bridgeSource, component] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'frontend/route/planner-runtime.ts', 'frontend/route/language-entry.tsx', 'frontend/route/ResultShell.tsx'].map(read));
const excluded = new Set(['theme-init.js','account-sync.js','site-ui.js','visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const pages = browserFixtures(); afterEach(() => pages.closeAll());
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const packet = () => ({ introduction: { language: 'en', copy: { resultKicker: 'Route', scoreLabel: 'Ready', scoreHint: 'Estimate', why: 'Why', nextActions: 'Next', source: 'Official' },
  recommendation: { title: 'Plan', summary: 'Context', reasons: ['Reason'], actions: [['Study', 'move.html#study']] },
  facts: Object.fromEntries(['date','city','budget','context'].map(key => [key, { label: key, value: key }])), source: ['Source', 'https://www.studyinjapan.go.jp/en/'] },
  save: { language: 'en', copy: { saveAccount: 'Save', restart: 'Reset', login: 'Login', localSaved: 'Local', saving: 'Saving', saveFailed: 'Failed', accountSaved: 'Saved' }, success: { career: 'Career', work: 'Work', travel: 'Travel' } } });
function fixture(language = 'en', full = false) {
  const dom = pages.track(new JSDOM(full ? html : '<main><section id="routeResult"></section></main>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true })), w = dom.window, errors = [];
  w.localStorage.setItem('siteLanguage', language);
  if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify({ goal: 'study', city: 'tokyo', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 2000000, targetDate: '2028-04', studyTarget: 'language', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Tokyo', months: 12, start: '2028-04', housing: 'dorm', feeMode: 'manual', tuition: 900000 } }));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of full ? sources : [bundle]) runBrowserScript(source, dom.getInternalVMContext());
  return { w, d: w.document, result: w.document.getElementById('routeResult'), api: w.JSGRouteLanguages, errors, saved: () => w.localStorage.getItem('jsgPersonalRouteResultV1') };
}
test('combined validation is atomic; invalid replacement cannot unmount a valid result or its save subscriber', () => {
  const f = fixture(), feedback = f.api.createSaveFeedback(); feedback.reset('study');
  let saves = 0; const actions = { onSave: () => { saves++; feedback.begin(); }, onRestart() {} }, controller = f.api.mountResultShell(f.result, packet(), feedback, actions);
  const root = f.result.querySelector('[data-result-shell-root]'), button = f.result.querySelector('[data-save-route]'), before = f.result.innerHTML;
  for (const value of [{ ...packet(), save: {} }, { ...packet(), introduction: {} }, { ...packet(), save: { ...packet().save, language: 'jp' } }]) assert.throws(() => f.api.mountResultShell(f.result, value, feedback, actions));
  assert.equal(f.result.innerHTML, before); assert.equal(f.result.querySelector('[data-result-shell-root]'), root); assert.equal(controller.updateFacts({ city: 'Kyoto' }), true);
  button.click(); button.click(); assert.equal(saves, 1); assert.equal(button.disabled, true); assert.deepEqual(f.errors, []);
});
test('visible sidebar can save while the main toolbar is on another page; teardown removes its authority', () => {
  const f = fixture(), feedback = f.api.createSaveFeedback(); feedback.reset('study'); let saves = 0;
  const controller = f.api.mountResultShell(f.result, packet(), feedback, { onSave: () => { saves++; feedback.begin(); }, onRestart() {} });
  const sidebar = f.d.createElement('aside'); f.result.append(sidebar); f.api.sidebarSaveControls(sidebar, f.result, { save: 'Save', saving: 'Saving', saved: 'Saved' });
  f.result.querySelector('.route-result-actions').classList.add('flow-off'); const button = sidebar.querySelector('[data-next-save]');
  sidebar.setAttribute('inert', ''); button.click(); assert.equal(saves, 0); sidebar.removeAttribute('inert'); button.click(); assert.equal(saves, 1);
  f.api.unmountSummaries(f.result); feedback.finish('partial'); button.click(); assert.equal(saves, 1); assert.equal(controller.active(), false); assert.throws(() => f.api.routeSaveFeedback(f.result)); assert.equal(f.result.querySelector('[data-save-route]'), null); assert.deepEqual(f.errors, []);
});
for (const language of ['ru','en','jp']) test(`real result has one shell root, keeps exact data and retires the whole cohort on locale replacement (${language})`, async () => {
  const f = fixture(language, true); await tick(); assert.equal(f.result.hidden, false);
  const root = f.result.querySelector('[data-result-shell-root]'), facts = f.result.querySelector('.route-facts'), save = f.result.querySelector('.route-result-actions [data-save-controls-root]'), school = f.d.getElementById('study-school'), before = f.saved(), feedback = f.api.routeSaveFeedback(f.result);
  assert.equal(f.result.querySelectorAll('[data-result-shell-root]').length, 1); assert.equal(f.result.querySelectorAll('[data-result-introduction-root]').length, 4);
  feedback.begin(); feedback.finish('partial'); assert.equal(f.result.querySelector('.route-facts'), facts); assert.equal(f.d.getElementById('study-school'), school);
  f.w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(f.result.querySelectorAll('[data-result-shell-root]').length, 1); assert.notEqual(f.result.querySelector('[data-result-shell-root]'), root);
  assert.equal(facts.childNodes.length, 0); assert.equal(save.childNodes.length, 0); assert.equal(f.api.routeSaveFeedback(f.result), feedback); assert.equal(feedback.snapshot().phase, 'partial');
  assert.equal(f.saved(), before); assert.equal(f.d.getElementById('study-school').value, school.value);
  f.result.querySelector('[data-restart-route]').click(); f.d.querySelector('[data-confirm-reset]').click(); await tick(); assert.equal(f.result.childNodes.length, 0); assert.equal(f.d.getElementById('routeForm').hidden, false); assert.deepEqual(f.errors, []);
});
test('main host mounts one shell packet; the four-root and separate toolbar renderers are retired and assets are revised', () => {
  assert.match(hostSource, /JSGRouteLanguages\.mountResultShell/); assert.doesNotMatch(hostSource, /JSGRouteLanguages\.(resultIntroduction|mountSaveControls)\(/);
  assert.doesNotMatch(bridgeSource, /render\((heading|facts|reasons|source), <Result|render\(host, <SaveControls|feedbackHosts/);
  assert.match(component, /createPortal/);
  for (const name of ['route-languages.js','personal-route.js']) assert.ok(html.split('\n').find(line => line.includes(name)).includes('&amp;result-shell=react-v1'), name);
});
