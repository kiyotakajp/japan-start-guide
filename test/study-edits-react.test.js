import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { fixture, closeFixtures, completeRoute, tick } from './helpers/personal-route-fixture.js';
afterEach(closeFixtures);

async function setup(language = 'en', account) {
  const controls = [], notices = [];
  const ctx = await fixture(language, { account, beforeInit(w) {
    const api = w.JSGRouteLanguages;
    w.JSGRouteLanguages = { ...api, mountStudyEdits(form, state, effects, native) {
      const control = api.mountStudyEdits(form, state, { ...effects, notify(next) { notices.push(JSON.parse(JSON.stringify(next))); effects.notify(next); } }, native);
      controls.push(control); return control;
    } };
  } });
  await completeRoute(ctx, { studyTarget: 'language', city: 'tokyo', targetDate: '2028-04' });
  return { ...ctx, controls, notices, saved: () => ctx.window.localStorage.getItem('jsgPersonalRouteResultV1') };
}
for (const language of ['ru', 'en', 'jp']) test(`typed study edits keep raw drafts and retire native callbacks on locale replacement and reset (${language})`, async () => {
  const f = await setup(language), d = f.document, w = f.window, control = f.controls.at(-1), form = d.querySelector('.study-config'), flight = form.elements.flight;
  const initial = f.notices.length; flight.value = '-1'; flight.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(f.notices.length, initial + 1); assert.equal(f.notices.at(-1).flight, null); assert.equal(flight.value, '-1');
  const saved = f.saved(), count = f.notices.length; w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(control.change({ name: 'flight', value: '-1' }), false); flight.dispatchEvent(new w.Event('change', { bubbles: true })); assert.equal(f.notices.length, count); assert.equal(f.saved(), saved);
  const live = f.controls.at(-1); d.querySelector('[data-restart-route]').click(); d.querySelector('[data-confirm-reset]').click(); await tick();
  assert.equal(live.change({ name: 'city', value: 'Tokyo' }), false); assert.equal(f.saved(), null); assert.equal(d.getElementById('routeResult').childNodes.length, 0); assert.deepEqual(f.errors, []);
});
test('pending account save blocks native and direct edits without losing the existing model', async () => {
  let settle, writes = 0;
  const f = await setup('en', { ready: Promise.resolve(true), saveItem: () => { writes++; return new Promise(resolve => { settle = resolve; }); }, saveChecklistItems: async () => true }), w = f.window, d = f.document;
  d.querySelector('[data-save-route]').click(); await tick(); assert.equal(writes, 1);
  const flight = d.querySelector('.study-config').elements.flight, oldValue = flight.value, before = f.saved(), count = f.notices.length; flight.value = '777'; flight.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.equal(f.controls.at(-1).change({ name: 'flight', value: '777' }), false); assert.equal(f.notices.length, count); assert.equal(f.saved(), before);
  flight.value = oldValue; settle(false); await tick(); assert.deepEqual(f.errors, []);
});
test('study host delegates edits, rent reference and native listener lifecycle without a second answer store', async () => {
  const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
  const [legacySource, controller, binding, html] = await Promise.all(['assets/js/study-plan.js', 'frontend/route/study-edits.ts', 'frontend/route/study-edits-binding.ts', 'personal-route.html'].map(read));
  const host = legacySource + '\n' + await read('frontend/route/study-runtime.ts');
  const body = host.slice(host.indexOf('        function changed('));
  assert.match(body, /mountStudyEdits/); assert.match(body, /edits\.change/); assert.doesNotMatch(body, /state\[key\]|form\.addEventListener|state\.housingReference\s*=/);
  assert.doesNotMatch(controller, /window\.|document\.|localStorage|fetch\(|57000|41000|:\s*any\b|as any\b|@ts-nocheck/); assert.match(binding, /shell\.onRetire/);
  for (const file of ['study-plan.js', 'route-languages.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;study-edits=typed-v1'), file);
});
