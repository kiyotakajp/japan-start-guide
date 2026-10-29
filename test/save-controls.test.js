import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [bundle, html] = await Promise.all([read('dist/client/assets/route-languages.js'), read('personal-route.html')]);
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const data = language => ({ language, copy: { saveAccount: 'Save', restart: 'Restart', login: 'Login', localSaved: 'Local', saving: 'Saving', saveFailed: 'Failed', accountSaved: 'Saved' }, success: { career: 'Career saved', work: 'Work saved', travel: 'Trip saved' } });
const base = { goal: 'move', city: 'tokyo', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 2000000, targetDate: '2028-04', studyTarget: 'language' };
function fixture(t, answers) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(answers ? html : '<main><section id="routeResult"></section></main>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', 'ru'); if (answers) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(answers));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error));
  let writes = 0; w.JapanStartAccount = { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true };
  for (const source of answers ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  return { w, d, errors, result: d.getElementById('routeResult'), writes: () => writes };
}
test('toolbar and sidebar share synchronous feedback while the legacy outer host can move and keep print tools', t => {
  const { w, d, result, errors } = fixture(t), api = w.JSGRouteLanguages, feedback = api.createSaveFeedback(); feedback.reset('study');
  let saves = 0; const actions = api.mountSaveControls(result, feedback, data('ru'), { onSave: () => { saves++; feedback.begin(); }, onRestart() {} });
  const sidebar = d.createElement('aside'); result.append(sidebar); api.sidebarSaveControls(sidebar, result, { save: 'Draft', saving: 'Saving', saved: 'Saved' });
  const tools = d.createElement('button'); tools.textContent = 'Print'; actions.append(tools); sidebar.after(actions);
  result.querySelector('[data-next-save]').click(); result.querySelector('[data-save-route]').click(); assert.equal(saves, 1);
  for (const selector of ['[data-save-route]', '[data-next-save]', '[data-restart-route]']) assert.equal(result.querySelector(selector).disabled, true);
  feedback.finish('saved', 'study'); assert.equal(result.querySelector('.route-save-status').textContent, result.querySelector('.next-save-status').textContent);
  assert.equal(result.querySelector('.route-login-link').href, result.querySelector('.next-login').href); assert.equal(actions.contains(tools), true);
  feedback.dirty('Edited'); assert.equal(result.querySelector('[data-next-save]').disabled, false); assert.equal(result.querySelector('.route-login-link').hasAttribute('data-route-saved'), false);
  assert.deepEqual(errors, []); api.unmountSummaries(result);
});
test('unmount unsubscribes old roots; a locale remount preserves the outcome without resurrecting detached controls', t => {
  const { w, result, errors } = fixture(t), api = w.JSGRouteLanguages, feedback = api.createSaveFeedback(); feedback.reset('study');
  api.mountSaveControls(result, feedback, data('ru'), { onSave() {}, onRestart() {} }); const oldRoot = result.querySelector('[data-save-controls-root]');
  feedback.begin(); api.unmountSummaries(result); result.replaceChildren(); feedback.finish('partial'); assert.equal(oldRoot.childElementCount, 0);
  api.mountSaveControls(result, feedback, data('jp'), { onSave() {}, onRestart() {} });
  assert.match(result.querySelector('.route-save-status').textContent, /タスク/); assert.equal(result.querySelector('[data-save-route]').disabled, false);
  feedback.begin(); feedback.finish('saved', 'study'); assert.equal(result.querySelector('.route-login-link').dataset.routeSaved, 'true');
  assert.equal(oldRoot.childElementCount, 0); assert.deepEqual(errors, []); api.unmountSummaries(result);
});
for (const goal of ['study', 'work', 'move']) test(`saved ${goal} feedback survives locale replacement, uses the same account record and does not rewrite local answers`, async t => {
  const answers = { ...base, goal, ...(goal === 'work' ? { workTarget: 'company', japanese: 'n2' } : {}) };
  if (goal === 'study') answers.studyPlan = { version: 2, confirmed: true, school: 'language-0', city: 'Tokyo', months: 12, start: '2028-04', housing: 'dorm', feeMode: 'manual', tuition: 900000 };
  const { w, result, errors, writes } = fixture(t, answers); await tick(); const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  result.querySelector('[data-save-route]').click(); await tick(); assert.equal(writes(), 1); assert.equal(result.querySelector('.route-login-link').dataset.routeSaved, 'true');
  for (const language of ['en', 'jp', 'ru']) {
    w.appI18n.changeLanguage(language); assert.equal(result.querySelector('[data-save-route]').disabled, true);
    assert.equal(result.querySelector('.route-login-link').getAttribute('href'), `account.html?route=${goal}#overview`);
    if (language !== 'ru') assert.doesNotMatch(result.querySelector('.route-save-status').textContent, /[А-Яа-яЁё]/);
    result.querySelector('[data-save-route]').click(); assert.equal(writes(), 1);
  }
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); assert.deepEqual(errors, []);
});
test('planner save feedback has no remaining imperative text/disabled/link writers in the legacy controllers', async () => {
  for (const file of ['personal-route', 'journey-next', 'trip-plan', 'work-plan']) {
    const source = await read(`assets/js/${file}.js`);
    assert.doesNotMatch(source, /querySelector\([^\n]*(?:route-save-status|route-login-link|data-save-route|data-restart-route)[^\n]*\)\.(?:textContent|disabled|hidden|href)\s*=/, file);
  }
});
test('denied browser writes keep the previous result and remain a storage warning after locale replacement', async t => {
  const answers = { ...base, goal: 'study', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Tokyo', months: 12, start: '2028-04', housing: 'dorm', feeMode: 'manual', tuition: 900000, flight: 100000 } };
  const { w, d, result, errors } = fixture(t, answers); await tick(); const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  const prototype = Object.getPrototypeOf(w.localStorage), set = prototype.setItem;
  prototype.setItem = function (key, value) { if (key.startsWith('jsgPersonalRoute')) throw new w.DOMException('Denied', 'QuotaExceededError'); return set.call(this, key, value); };
  const flight = d.getElementById('study-flight'); flight.value = '120000'; flight.dispatchEvent(new w.Event('change', { bubbles: true })); await tick();
  d.querySelector('[data-impact-apply]')?.click(); await tick();
  const feedback = w.JSGRouteLanguages.routeSaveFeedback(result); assert.equal(feedback.snapshot().phase, 'storage');
  w.appI18n.changeLanguage('jp'); assert.equal(feedback.snapshot().phase, 'storage');
  assert.match(result.querySelector('.route-save-status').textContent, /保存を確認できません/);
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); assert.equal(result.querySelector('[data-save-route]').disabled, false); assert.deepEqual(errors, []);
});
