import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [bundle, html, routePath, studyPlan, studyPresentation] = await Promise.all(['dist/client/assets/route-languages.js', 'personal-route.html', 'assets/js/route-path.js', 'assets/js/study-plan.js', 'frontend/route/study-presentation.ts'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const base = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n5', experience: 'none', companions: 'solo', budget: 3000000, targetDate: '2028-01', studyTarget: 'university', languagePath: 'school', studyPlan: { version: 2, confirmed: true, school: 'language-0', city: 'Kyoto', months: 24, start: '2028-01', housing: 'dorm', tuition: 1000000, feeMode: 'manual', rent: 41000, living: 64000, flight: 100000, setup: 200000, funds: 3000000, reserve: 15, budgetOptions: { extras: 0 }, continuation: { enabled: false } }, careerPlan: { enabled: false } };
function fixture(t, full = false, language = 'en', account) {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(full ? html : '<main><fieldset><section id="calendar"></section></fieldset><section id="timeline"></section></main>', { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  t.after(() => dom.window.close()); const w = dom.window, d = w.document;
  w.localStorage.setItem('siteLanguage', language); if (full) w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(base));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error)); let writes = 0;
  w.JapanStartAccount = account ?? { ready: Promise.resolve(true), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => true };
  for (const source of full ? sources : [bundle, routePath]) runInContext(source, dom.getInternalVMContext());
  return { w, d, errors, writes: () => writes, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}

test('calendar actions require a live suggestion and respect fieldset locks; inspection never changes the period', t => {
  const { w, d, errors } = fixture(t), host = d.getElementById('calendar'), state = { school: 'language-0', start: '2028-01', months: 24 }, answers = { goal: 'study', studyTarget: 'university' }; let chosen = 0;
  const paint = () => w.JSGRoutePath.renderCalendar(host, answers, state, 'en', () => { chosen++; }); paint();
  const button = host.querySelector('button'), details = host.querySelector('details'); details.open = true; assert.equal(chosen, 0); assert.equal(state.months, 24);
  host.closest('fieldset').disabled = true; button.click(); assert.equal(chosen, 0); host.closest('fieldset').disabled = false; button.click(); assert.equal(chosen, 1);
  state.start = '2028-04'; paint(); assert.equal(host.querySelector('details'), details); assert.equal(details.open, true); assert.equal(host.querySelector('button'), null); button.click(); assert.equal(chosen, 1);
  state.start = ''; paint(); assert.equal(host.hidden, true); assert.equal(host.childElementCount, 0); assert.deepEqual(errors, []);
});

test('calendar stays hidden for language-only, non-study, direct-degree and English routes without adding dates', t => {
  const { w, d, errors } = fixture(t), host = d.getElementById('calendar'), state = { school: 'language-0', start: '2028-01', months: 24 };
  for (const answers of [{ goal: 'work' }, { goal: 'move' }, { goal: 'travel' }, { goal: 'study', studyTarget: 'language' }, { goal: 'study', studyTarget: 'university', studyTeaching: 'english' }]) {
    const before = JSON.stringify(state); w.JSGRoutePath.renderCalendar(host, answers, state, 'en', () => assert.fail('No automatic duration')); assert.equal(host.hidden, true); assert.equal(host.childElementCount, 0); assert.equal(JSON.stringify(state), before);
  }
  w.JSGRoutePath.renderCalendar(host, { goal: 'study', studyTarget: 'university' }, { ...state, school: 'university-0' }, 'en', () => assert.fail('Not a language stage'));
  assert.equal(host.hidden, true); assert.equal(host.childElementCount, 0); assert.deepEqual(errors, []);
});

test('retired calendar/timeline roots cannot be repainted or reactivated by stale calls', t => {
  const { w, d, errors } = fixture(t), calendar = d.getElementById('calendar'), timeline = d.getElementById('timeline'), state = { school: 'language-0', start: '2028-01', months: 24 }, answers = { goal: 'study', studyTarget: 'university' }; let calls = 0;
  w.JSGRoutePath.renderCalendar(calendar, answers, state, 'en', () => { calls++; }); const button = calendar.querySelector('button');
  const value = { title: 'Preparation', note: 'No fixed deadlines', stages: [{ title: 'Choose school', note: 'Confirm course' }] }; w.JSGRouteLanguages.renderStudyTimeline(timeline, value);
  w.JSGRouteLanguages.unmountSummaries(d.querySelector('main')); button.click(); assert.equal(calls, 0);
  assert.equal(w.JSGRoutePath.renderCalendar(calendar, answers, state, 'en', () => { calls++; }), false); assert.equal(w.JSGRouteLanguages.renderStudyTimeline(timeline, value), false);
  assert.equal(calendar.childElementCount, 0); assert.equal(timeline.childElementCount, 0); assert.deepEqual(errors, []);
});

for (const language of ['ru', 'en', 'jp']) test(`calendar choice preserves the explicit change workflow, fee recalculation and language settings (${language})`, async t => {
  const ctx = fixture(t, true, language); await tick(); const { w, d, errors } = ctx;
  assert.equal(d.querySelector('.route-academic-calendar').hidden, false); assert.equal(d.getElementById('study-months').value, '24'); assert.equal(d.getElementById('study-tuition').value, '1000000');
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); d.querySelector('.route-academic-calendar details').open = true; assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  d.querySelector('[data-calendar-duration="15"]').click(); await tick(); if (d.querySelector('[data-impact-apply]')) { assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); d.querySelector('[data-impact-apply]').click(); await tick(); }
  assert.equal(ctx.saved().studyPlan.months, 15); assert.equal(d.getElementById('study-months').value, '15'); assert.equal(d.getElementById('study-tuition').value, '1233750'); assert.equal(d.querySelector('[data-calendar-duration]'), null);
  const saved = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), saved); assert.equal(d.getElementById('study-months').value, '15'); assert.equal(d.querySelectorAll('[data-study-calendar-root]').length, 1); assert.equal(d.querySelectorAll('[data-study-timeline-root]').length, 1);
  assert.equal(d.querySelectorAll('.study-timeline ol > li').length, 6); if (language !== 'jp') { assert.doesNotMatch(d.querySelector('.route-academic-calendar').textContent, /[А-Яа-яЁё]/); assert.doesNotMatch(d.querySelector('.study-timeline').textContent, /[А-Яа-яЁё]/); }
  assert.equal(ctx.writes(), 0); assert.deepEqual(errors, []);
});

test('account save locks calendar duration actions and printing restores calendar/timeline disclosure state', async t => {
  let release; const pending = new Promise(resolve => { release = resolve; });
  const ctx = fixture(t, true, 'en', { ready: Promise.resolve(true), saveItem: () => pending, saveChecklistItems: async () => true }); await tick(); const { w, d, errors } = ctx;
  const calendarDetails = d.querySelector('.route-academic-calendar details'), timelineDetails = d.querySelector('.study-timeline').closest('details'); calendarDetails.open = timelineDetails.open = false;
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.dispatchEvent(new w.Event('beforeprint')); assert.equal(calendarDetails.open, true); assert.equal(timelineDetails.open, true);
  w.dispatchEvent(new w.Event('afterprint')); assert.equal(calendarDetails.open, false); assert.equal(timelineDetails.open, false); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  d.querySelector('[data-save-route]').click(); await tick(); assert.equal(d.querySelector('.study-config fieldset').disabled, true); d.querySelector('[data-calendar-duration="15"]').click();
  assert.equal(d.getElementById('study-months').value, '24'); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); release(true); await tick(); assert.deepEqual(errors, []);
});

test('calendar/timeline DOM builders are removed while the original calendar model and task titles remain', async () => {
  const composition = studyPlan + '\n' + await read('frontend/route/study-runtime.ts');
  const typedPath = await read('frontend/route/path-model.ts');
  assert.doesNotMatch(typedPath, /createElement|replaceChildren|host\.append/); assert.match(typedPath, /function calendar\(/); assert.match(typedPath, /JSGRouteLanguages\.renderStudyCalendar/);
  assert.doesNotMatch(composition, /<section class="study-timeline"><h3>/); assert.match(composition, /JSGRouteLanguages\.renderStudyTimeline/);
  assert.match(composition, /tasks: presentation\.tasks/); assert.match(studyPresentation, /tasks: \(\) => copy\.stages\.map/);
});
