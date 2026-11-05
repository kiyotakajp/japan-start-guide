import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [bundle, html, budgetModule, studyModule, visitors, flowModule] = await Promise.all(['dist/client/assets/route-languages.js', 'personal-route.html', 'assets/js/route-budget.js', 'assets/js/study-plan.js', 'assets/js/visitor-tools.js', 'frontend/route/route-flow-entry.ts'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const legacySources = await Promise.all(['guide-catalog', 'institution-data', 'college-data', 'study-plan'].map(name => read(`assets/js/${name}.js`)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const base = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 1500000, targetDate: '2027-04', studyTarget: 'language', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Kyoto', months: 24, start: '2027-04', housing: 'dorm', tuition: 1600000, feeMode: 'manual', rent: 41000, living: 64000, flight: 100000, setup: 200000, funds: 1500000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: false } }, careerPlan: { enabled: false } };
const raw = () => ({ complete: true, startupLow: 100, startup: 200, startupMonths: 3, totalLow: 1000, total: 2000, contingencyLow: 10, contingency: 20, monthly: 50, gap: 400, missing: [], lines: [{ key: 'tuition', low: 900, high: 1900, status: 'reference' }], tuition: { low: 900, high: 1900, sources: [{ url: 'https://school.example/fees' }] } });
function fixture(t, mode = 'minimal', language = 'en') {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const markup = mode === 'legacy' ? '<main><section id="result"><div class="route-result-grid"></div></section></main>' : '<main><div class="study-budget" aria-live="polite"></div></main>';
  const dom = new JSDOM(mode === 'full' ? html : markup, { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (mode === 'full') w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(base));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.fetch = async () => { throw new Error('offline test'); }; w.addEventListener('error', event => errors.push(event.error)); let writes = 0;
  w.JapanStartAccount = { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true };
  for (const source of mode === 'full' ? sources : mode === 'legacy' ? [bundle, ...legacySources] : [bundle, budgetModule]) runInContext(source, dom.getInternalVMContext());
  return { dom, w, d, errors, writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}
const change = (ctx, name, value) => { const field = ctx.d.querySelector('.study-config').elements[name]; field.value = value; field.dispatchEvent(new ctx.w.Event('input', { bubbles: true })); };

test('budget root updates preserve disclosure inspection, focus, safe context text and exact source links', t => {
  const { w, d, errors } = fixture(t), host = d.querySelector('.study-budget');
  w.JSGRouteBudget.render(host, raw(), 'en', '<img src=x>'); const ui = w.JSGRouteLanguages.budgetReportFor(host); ui.fold('Budget breakdown');
  const details = host.querySelector('details'); details.open = true; const source = host.querySelector('.route-budget-source'); source.focus();
  w.JSGRouteBudget.render(host, { ...raw(), gap: 0 }, 'en', 'Updated context'); assert.equal(host.querySelector('details'), details); assert.equal(details.open, true); assert.equal(d.activeElement, source);
  assert.equal(host.querySelector('img'), null); assert.equal(host.querySelector('.route-budget-context').textContent, 'Updated context'); assert.equal(source.href, 'https://school.example/fees');
  assert.equal(host.dataset.budgetReportRoot, ''); assert.equal(host.querySelectorAll('.study-breakdown').length, 1); assert.deepEqual(errors, []);
});

test('pending/invalid messages are React text and retired budget hosts cannot be resurrected by stale updates', t => {
  const { w, d, errors } = fixture(t), host = d.querySelector('.study-budget'), api = w.JSGRouteLanguages;
  api.budgetReportMessage(host, '<script>bad</script>'); assert.equal(host.querySelector('script'), null); assert.equal(host.querySelector('[role="status"]').textContent, '<script>bad</script>');
  const ui = api.budgetReportFor(host); ui.fold('Budget breakdown'); w.JSGRouteBudget.render(host, raw(), 'en'); assert.ok(host.querySelector('details'));
  api.unmountSummaries(d.querySelector('main')); assert.equal(api.budgetReportFor(host), null); assert.equal(host.childElementCount, 0);
  assert.equal(w.JSGRouteBudget.render(host, null, 'en'), false); assert.equal(api.budgetReportMessage(host, 'stale'), false); assert.equal(ui.fold('stale'), false); assert.equal(host.childElementCount, 0); assert.deepEqual(errors, []);
});

for (const language of ['ru', 'en', 'jp']) test(`live budget states keep partial/invalid/zero amounts and locale changes never save a new plan (${language})`, async t => {
  const ctx = fixture(t, 'full', language); await tick(); const { w, d, errors } = ctx;
  let host = d.querySelector('.study-budget'); assert.equal(host.dataset.budgetReportRoot, ''); assert.ok(host.querySelector('[data-budget-breakdown]'));
  change(ctx, 'flight', ''); await tick(); host = d.querySelector('.study-budget'); assert.ok(host.querySelector('.study-missing')); assert.equal(host.querySelector('.study-stats').children.length, 1);
  change(ctx, 'flight', '0'); change(ctx, 'funds', ''); await tick(); assert.equal(ctx.saved().studyPlan.flight, 0); assert.equal(host.querySelector('.study-missing'), null); assert.equal(host.querySelector('.study-stats').children.length, 1);
  change(ctx, 'reserve', '101'); await tick(); assert.ok(host.querySelector('[role="status"]')); assert.equal(host.querySelector('.route-budget-totals'), null);
  change(ctx, 'reserve', '15'); change(ctx, 'funds', '1800000'); await tick(); assert.ok(host.querySelector('.route-budget-totals')); assert.ok(host.querySelector('[data-budget-breakdown]'));
  const committed = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp'); host = d.querySelector('.study-budget');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), committed); assert.equal(d.querySelectorAll('[data-budget-report-root]').length, 1); assert.equal(host.querySelectorAll('.study-breakdown').length, 1);
  if (language !== 'jp') assert.doesNotMatch(host.textContent, /[А-Яа-яЁё]/); assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});

test('visitor converter does not mutate the React report and printing opens/restores the same disclosure', async t => {
  const ctx = fixture(t, 'full'); await tick(); const { w, d, errors } = ctx, host = d.querySelector('.study-budget'), before = host.innerHTML, saved = w.localStorage.getItem('jsgPersonalRouteResultV1');
  runInContext(visitors, ctx.dom.getInternalVMContext()); await tick(); assert.equal(host.innerHTML, before); assert.equal(host.querySelector('.visitor-term'), null);
  host.querySelector('.route-budget-total .visitor-price').click(); await tick(); assert.equal(d.getElementById('currencyConverter').open, true); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), saved);
  const details = host.querySelector('[data-budget-breakdown]'); details.open = false; w.dispatchEvent(new w.Event('beforeprint')); assert.equal(details.open, true);
  change(ctx, 'flight', '120000'); await tick(); assert.equal(host.querySelector('[data-budget-breakdown]'), details); assert.equal(details.open, true);
  w.dispatchEvent(new w.Event('afterprint')); assert.equal(details.open, false); assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});

test('the legacy calculator fallback also uses React and preserves monthly savings and date-unknown behavior', t => {
  const ctx = fixture(t, 'legacy'), { w, d, errors } = ctx; const controller = w.JSGStudyPlan.mount(d.getElementById('result'), base, 'en', () => {});
  const host = d.querySelector('.study-budget'); assert.equal(host.dataset.budgetReportRoot, ''); assert.ok(host.querySelector('.study-total')); assert.equal(host.querySelector('.study-stats').children.length, 3);
  const expected = w.JSGStudyPlan.calculate(controller.state()); assert.match(host.querySelector('.study-stats > div:nth-child(2) strong').textContent.replace(/\D/g, ''), new RegExp(`^${expected.gap}$`));
  const field = d.getElementById('study-start'); field.value = ''; field.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(host.querySelector('.study-stats > div:last-child strong').textContent, '—'); assert.deepEqual(errors, []);
});

test('legacy scripts no longer build budget markup or move React breakdown children', async () => {
  const composition = studyModule + '\n' + await read('frontend/route/study-runtime.ts');
  assert.doesNotMatch(budgetModule, /innerHTML|createElement/); assert.match(budgetModule, /JSGRouteLanguages\.renderBudgetReport/);
  assert.doesNotMatch(composition, /target\.innerHTML|target\.prepend|\.study-budget"\)\.textContent|renderLegacyBudgetReport/); assert.match(composition, /mountStudyView/);
  const entry = await read('frontend/route/language-entry.tsx');
  assert.match(entry, /bindStudyView\(form, state, config/); assert.match(entry, /view\.kind === 'legacy'\) renderLegacyBudgetReport\(host, view\.data\)/);
  assert.doesNotMatch(flowModule, /budget\.querySelector\(":scope > \.study-breakdown/); assert.match(flowModule, /budgetReportFor\(budget\)/);
});
