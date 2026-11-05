import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { browserFixtures, runBrowserScript as runInContext } from './helpers/browser-fixtures.js';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const pages = browserFixtures(); afterEach(() => pages.closeAll());
const [html, bundle, hostSource, flowSource, schoolSource, compareSource] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'frontend/route/planner-runtime.ts', 'assets/js/route-flow.js', 'assets/js/journey-school.js', 'assets/js/school-compare.js'].map(read));
const catalogueCopySource=await read('frontend/route/planner-copy.ts');
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const base = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 1500000, targetDate: '2028-04', studyTarget: 'language', languagePath: 'school', careerPlan: { enabled: false }, studyPlan: { version: 2, school: '', confirmed: false, city: 'Kyoto', months: 12, start: '2028-04', tuition: null, rent: 41000, living: 64000, flight: 100000, setup: 150000, funds: 1500000, reserve: 15, housing: 'dorm', continuation: { enabled: false } } };
function fixture(t, full = true, language = 'en', answers = base) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = pages.track(new JSDOM(full ? html : '<main><section class="route-catalog"></section></main>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console })); t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(answers));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error)); for (const source of full ? sources : [bundle]) runInContext(source, dom.getInternalVMContext());
  return { dom, w, d, errors, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}

for (const language of ['ru', 'en', 'jp']) test(`result catalogue keeps model choices, exact campus photos, comparison-only inspection and localization (${language})`, async t => {
  const ctx = fixture(t, true, language), { w, d, errors } = ctx; await tick(); w.JSGRouteFlow.goPage('school'); const before = w.localStorage.getItem('jsgPersonalRouteResultV1'), catalog = d.querySelector('[data-result-catalog-root]');
  assert.ok(catalog); assert.equal(d.querySelectorAll('[data-result-catalog-root]').length, 1); assert.equal(ctx.saved().studyPlan.confirmed, false);
  const cards = [...catalog.querySelectorAll('article')]; assert.ok(cards.length > 0);
  for (const card of cards) {
    const id = card.querySelector('[data-study-school]').dataset.studySchool, school = w.JSGStudyPlan.schools(w.JSGGuideCatalog).find(item => item.id === id), media = w.JSGSchoolMedia.get(school.name, 'Kyoto');
    assert.equal(card.querySelector('img')?.getAttribute('src'), media?.src); assert.equal(card.querySelector('[data-study-school]').getAttribute('aria-pressed'), 'false');
  }
  const details = cards[0].querySelector('details'); details.open = true; cards[0].querySelector('[data-compare-school]').click(); assert.equal(d.querySelectorAll('.compare-selected button').length, 1); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  assert.equal(ctx.saved().studyPlan.confirmed, false); w.JSGRouteFlow.goPage('dates'); w.JSGRouteFlow.goPage('school'); assert.equal(details.open, true);
  for (const locale of ['jp', 'en', language]) { w.appI18n.changeLanguage(locale); await tick(); assert.equal(ctx.saved().studyPlan.confirmed, false); assert.equal(d.querySelectorAll('[data-result-catalog-root]').length, 1); }
  assert.deepEqual(errors, []);
});

test('city replacement retires old cards and live compare/choice bindings cannot change another campus', async t => {
  const ctx = fixture(t), { w, d, errors } = ctx; await tick(); w.JSGRouteFlow.goPage('school'); const previous = d.querySelector('[data-result-catalog-root]'), oldButton = previous.querySelector('[data-study-school]'), oldBinding = w.JSGRouteLanguages.resultCatalogueFor(previous);
  const city = d.getElementById('study-city'); city.value = 'Osaka'; city.dispatchEvent(new w.Event('change', { bubbles: true })); assert.equal(previous.isConnected, false); oldButton.click();
  assert.equal(ctx.saved().studyPlan.city, 'Osaka'); assert.equal(ctx.saved().studyPlan.confirmed, false); assert.equal(oldBinding.view(null), false); assert.equal(oldBinding.comparison(null, () => assert.fail('Retired toggle')), false); assert.equal(w.JSGRouteLanguages.mountResultCatalogue(previous, null, {}), null);
  const current = d.querySelector('[data-result-catalog-root]'), button = current.querySelector('[data-study-school]'); button.click(); assert.equal(ctx.saved().studyPlan.school, button.dataset.studySchool); assert.equal(ctx.saved().studyPlan.city, 'Osaka'); assert.equal(ctx.saved().studyPlan.confirmed, true); assert.deepEqual(errors, []);
});

test('root binding enforces live save locks, stale comparison limits and safe cleanup without extra actions', t => {
  const ctx = fixture(t, false), { w, d, errors } = ctx, host = d.querySelector('section'), source = 'const catalogCopy ='+catalogueCopySource.match(/const catalogCopy[^=]*=([\s\S]*?)\n return\{/)[1];
  runInContext(`${source};globalThis.testCatalogueCopy=catalogCopy;`, ctx.dom.getInternalVMContext());
  const packet = { language: 'en', city: 'kyoto', anyCity: 'Any', workTitle: 'Work', canChoose: true, navigation: { path: 'language', teaching: 'japanese', city: 'kyoto' }, copy: w.testCatalogueCopy.en, selection: { mode: 'study', alternatives: false, items: [{ id: 'language-10', kind: 'school', title: 'School', type: 'language', schoolName: 'School', campusCity: 'Kyoto', cityText: 'Kyoto', city: true, budget: null, range: null, href: 'move.html?school=language-10#study', hasFees: false }] } };
  let busy = false, choices = 0, comparisons = 0; const binding = w.JSGRouteLanguages.mountResultCatalogue(host, packet, { onChoose: () => choices++, busy: () => busy });
  const button = host.querySelector('[data-study-school]'); binding.lock(true); button.click(); assert.equal(choices, 0); binding.lock(false); busy = true; button.click(); assert.equal(choices, 0); busy = false; button.click(); assert.equal(choices, 1);
  binding.comparison({ selected: ['language-0', 'language-1', 'language-2'], available: ['language-10'], label: 'Compare' }, () => comparisons++); const checkbox = host.querySelector('[data-compare-school]'); assert.equal(checkbox.disabled, true); checkbox.click(); assert.equal(comparisons, 0);
  binding.comparison({ selected: [], available: ['language-10'], label: 'Compare' }, () => comparisons++); checkbox.click(); assert.equal(comparisons, 1);
  w.JSGRouteLanguages.unmount(host); button.click(); assert.equal(choices, 1); assert.equal(binding.view(null), false); assert.equal(w.JSGRouteLanguages.mountResultCatalogue(host, null, {}), null); assert.deepEqual(errors, []);
});

test('travel ranges retain the existing currency converter and visitor aids cannot rewrite React catalogue nodes', async t => {
  const answers = { goal: 'travel', city: 'kyoto', companions: 'solo', travelStyle: 'classic', tripDays: 7, budget: 350000, targetDate: '2027-04' }, ctx = fixture(t, true, 'en', answers), { w, d, errors } = ctx; await tick();
  const root = d.querySelector('[data-result-catalog-root]'), before = root.innerHTML; w.fetch = async () => ({ ok: false }); runInContext(await read('assets/js/visitor-tools.js'), ctx.dom.getInternalVMContext()); await new Promise(resolve => setTimeout(resolve, 25)); assert.equal(root.innerHTML, before);
  const button = root.querySelector('.visitor-price'), price = button.closest('strong').querySelector('span').textContent, values = w.JSGVisitorTools.parseYen(price); button.click(); assert.equal(d.getElementById('currencyConverter').open, true); assert.equal(Number(d.querySelector('#currencyConverter [name=yen]').value), values.at(-1));
  assert.equal(root.querySelector('[data-study-school]'), null); assert.deepEqual(errors, []);
});

test('legacy card builders/decorators are gone and only whole React hosts can be moved by layout scripts', () => {
  assert.doesNotMatch(hostSource, /section\.innerHTML|button\.addEventListener\("click", \(\) => selectStudySchool|JSGRouteLanguages\.mountResultCatalogue|unmount\(previousCatalog\)/); assert.match(hostSource, /introduction\.catalogue/);
  assert.doesNotMatch(schoolSource, /choose\.textContent|image\.src|figure\.append|schoolChoiceLabel/); assert.doesNotMatch(compareSource, /checkbox\.checked|checkbox\.addEventListener/); assert.doesNotMatch(flowSource, /fold\(card\.querySelector/);
  for (const file of ['route-languages.js', 'personal-route.js', 'journey-school.js', 'school-compare.js', 'route-flow.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;catalogue=react-v1'), file);
  for (const file of ['route-languages.js', 'personal-route.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;catalogue-cohort=react-v1'), file);
});

test('catalogue cohort locks both school choice and comparison with live save feedback without losing inspection', async t => {
  const ctx = fixture(t), { w, d, errors } = ctx; await tick(); w.JSGRouteFlow.goPage('school');
  const host = d.querySelector('[data-result-catalog-root]'), button = host.querySelector('[data-study-school]'), check = host.querySelector('[data-compare-school]'), details = host.querySelector('details'), before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  const binding = w.JSGRouteLanguages.resultCatalogueFor(host), feedback = w.JSGRouteLanguages.routeSaveFeedback(d.getElementById('routeResult')); details.open = true;
  // A compatibility lookup reuses this cohort; it must not create a nested root.
  assert.equal(w.JSGRouteLanguages.mountResultCatalogue(host, null, {}), binding); feedback.begin(); binding.lock(false);
  assert.equal(button.disabled, true); assert.equal(check.disabled, true); button.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); check.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); assert.equal(d.querySelectorAll('.compare-selected button').length, 0);
  feedback.finish('failed'); assert.equal(button.disabled, false); assert.equal(check.disabled, false); assert.equal(details.open, true); assert.equal(host.querySelector('details'), details); assert.equal(d.querySelectorAll('[data-result-shell-root]').length, 1); assert.deepEqual(errors, []);
});

test('locale replacement and reset clear catalogue portals and invalidate every old compatibility handle', async t => {
  const ctx = fixture(t), { w, d, errors } = ctx; await tick(); const result = d.getElementById('routeResult'), previous = result.querySelector('.route-catalog'), old = w.JSGRouteLanguages.resultCatalogueFor(previous), button = previous.querySelector('[data-study-school]');
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.appI18n.changeLanguage('jp'); assert.equal(previous.childNodes.length, 0); assert.equal(w.JSGRouteLanguages.resultCatalogueFor(previous), null); assert.equal(old.fold('Late'), false); button.click(); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  const current = result.querySelector('.route-catalog'), binding = w.JSGRouteLanguages.resultCatalogueFor(current); result.querySelector('[data-restart-route]').click(); d.querySelector('[data-confirm-reset]').click(); await tick();
  assert.equal(result.childNodes.length, 0); assert.equal(current.childNodes.length, 0); assert.equal(binding.lock(false), false); assert.equal(w.JSGRouteLanguages.resultCatalogueFor(current), null); assert.deepEqual(errors, []);
});
