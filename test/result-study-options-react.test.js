import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { JSDOM } from 'jsdom';
import { browserFixtures, runBrowserScript } from './helpers/browser-fixtures.js';
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, visitor, hostSource] = await Promise.all(['personal-route.html','dist/client/assets/route-languages.js','assets/js/visitor-tools.js','frontend/route/planner-runtime.ts'].map(read));
const excluded = new Set(['theme-init.js','account-sync.js','site-ui.js','visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const pages = browserFixtures(); afterEach(() => pages.closeAll());
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const english = { goal: 'study', studyTarget: 'university', education: 'bachelor', japanese: 'n2', english: 'unknown', studyTeaching: 'both', age: '20-29', experience: 'none', companions: 'solo', city: 'kyoto', targetDate: '', targetUnknown: true, budget: null, budgetUnknown: true };
async function fixture(language = 'en', answers, account) {
  const dom = pages.track(new JSDOM(answers ? html : '<main><section id="routeResult"></section></main>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true })), w = dom.window, errors = [];
  w.localStorage.setItem('siteLanguage', language); if (answers) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(answers)); if (account) w.JapanStartAccount = account;
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of answers ? sources : [bundle]) runBrowserScript(source, dom.getInternalVMContext()); await tick();
  assert.deepEqual(errors, []); return { w, d: w.document, dom, errors, api: w.JSGRouteLanguages, result: w.document.getElementById('routeResult'), saved: () => w.localStorage.getItem('jsgPersonalRouteResultV1') };
}
for (const language of ['ru','en','jp']) test(`English shortlist shares the result root, keeps exact preferences and retires stale controls (${language})`, async () => {
  const f = await fixture(language, english), panel = f.result.querySelector('[data-language-programmes]'), before = f.saved(), stale = panel.querySelector('button'), nativeTeaching = f.d.getElementById('routeForm').elements.studyTeaching.value;
  assert.equal(f.result.querySelectorAll('[data-result-shell-root]').length, 1); assert.equal(panel.hasAttribute('data-summary-root'), true); assert.ok(panel.querySelector('[data-english-programme="ritsu-gs"]'));
  assert.equal(f.result.querySelector('.study-plan'), null); runBrowserScript(visitor, f.dom.getInternalVMContext()); await tick(); assert.equal(panel.querySelector('.visitor-term'), null); assert.equal(f.saved(), before);
  f.w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp'); assert.equal(panel.childNodes.length, 0); assert.equal(f.result.querySelectorAll('[data-result-shell-root]').length, 1);
  stale.click(); assert.equal(f.saved(), before); assert.equal(f.d.getElementById('routeForm').elements.studyTeaching.value, nativeTeaching); assert.equal(JSON.parse(f.saved()).studyTeaching, 'both');
  f.result.querySelector('[data-language-programmes] button').click();
  assert.equal(f.d.getElementById('routeForm').elements.studyTeaching.value, 'japanese'); assert.equal(JSON.parse(f.saved()).studyTeaching, 'japanese'); assert.equal(f.result.querySelector('[data-language-programmes]'), null); assert.ok(f.result.querySelector('.study-plan')); assert.deepEqual(f.errors, []);
});
for (const language of ['ru','en','jp']) test(`preliminary study choice stays explicit and transfers only the requested category (${language})`, async () => {
  const f = await fixture(language, { ...english, studyTarget: 'undecided', education: 'other', japanese: 'unknown', studyTeaching: 'any' }), before = f.saved(), panel = f.result.querySelector('[data-study-choice]');
  assert.ok(panel); assert.equal(f.result.querySelector('.study-plan'), null); assert.equal(f.result.querySelectorAll('[data-result-shell-root]').length, 1); assert.equal(JSON.parse(before).studyTarget, 'undecided');
  panel.querySelector('[data-study-target="college"]').click();
  assert.equal(f.d.getElementById('routeForm').elements.studyTarget.value, 'college'); assert.equal(f.result.querySelector('[data-study-choice]'), null);
  const school = f.d.getElementById('study-school'); assert.ok(school); assert.equal(school.value, ''); assert.ok([...school.options].every(option => !option.value || option.value.startsWith('college-'))); assert.equal(f.result.querySelectorAll('[data-result-shell-root]').length, 1); assert.deepEqual(f.errors, []);
});
test('pending account save locks programme actions and restores them without switching or duplicating the route', async () => {
  let resolveSave, writes = 0;
  const f = await fixture('en', english, { ready: Promise.resolve(true), saveItem: () => { writes++; return new Promise(resolve => { resolveSave = resolve; }); }, saveChecklistItems: async () => true });
  const before = f.saved(), button = f.result.querySelector('[data-language-programmes] button'), nativeTeaching = f.d.getElementById('routeForm').elements.studyTeaching.value;
  f.result.querySelector('[data-save-route]').click(); await tick(); assert.equal(writes, 1); assert.equal(button.disabled, true);
  button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); assert.equal(f.saved(), before); assert.equal(f.d.getElementById('routeForm').elements.studyTeaching.value, nativeTeaching); assert.equal(JSON.parse(f.saved()).studyTeaching, 'both');
  resolveSave(true); await tick(); assert.equal(button.disabled, false); assert.equal(f.saved(), before); assert.equal(f.result.querySelectorAll('[data-result-shell-root]').length, 1); assert.deepEqual(f.errors, []);
});
test('main coordinator no longer creates, mounts or separately tears down optional study roots', () => {
  assert.match(hostSource, /introduction\.studyOptions/); assert.doesNotMatch(hostSource, /JSGRouteLanguages\.(programmes|studyChoice)\(|host\.dataset\.(languageProgrammes|studyChoice)|unmount\(result\.querySelector\('\[data-(language-programmes|study-choice)/);
  for (const name of ['route-languages.js','personal-route.js']) assert.ok(html.split('\n').find(line => line.includes(name)).includes('&amp;study-options=react-v1'), name);
});
