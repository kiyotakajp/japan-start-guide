import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { fixture, closeFixtures, completeRoute, tick } from './helpers/personal-route-fixture.js';

afterEach(closeFixtures);
async function setup(language = 'en', account) {
  const handles = [], notices = [], callbacks = {};
  const ctx = await fixture(language, { account, beforeInit(w) {
    const api = w.JSGRouteLanguages;
    w.JSGRouteLanguages = { ...api,
      mountStudyActions(form, state, ports, edit) {
        const actions = api.mountStudyActions(form, state, { ...ports, notify(next) { notices.push(JSON.parse(JSON.stringify(next))); ports.notify(next); } }, edit);
        handles.push({ actions, form, state }); return actions;
      },
      mountStudySchool(form, value, actions) { callbacks.confirm = actions.onConfirm; return api.mountStudySchool(form, value, actions); },
      mountStudyTiming(form, value, actions) { callbacks.later = actions.onLater; return api.mountStudyTiming(form, value, actions); },
      renderStudyCalendar(host, value, lang, copy, source, duration) { callbacks.duration = duration; return api.renderStudyCalendar(host, value, lang, copy, source, duration); },
    };
    const housing = w.JSGHousingGuide;
    w.JSGHousingGuide = { ...housing, mount(host, options) { if (options.onApply) callbacks.housing = options.onApply; return housing.mount(host, options); } };
  } });
  await completeRoute(ctx, { studyTarget: 'language', city: 'tokyo', targetDate: '2028-04' });
  return { ...ctx, handles, notices, callbacks, saved: () => ctx.window.localStorage.getItem('jsgPersonalRouteResultV1') };
}
for (const language of ['ru', 'en', 'jp']) test(`study callbacks share native state and retire across locale replacement/reset (${language})`, async () => {
  const f = await setup(language), w = f.window, d = f.document, handle = f.handles.at(-1), old = { ...f.callbacks }, before = JSON.parse(JSON.stringify(handle.state));
  const flight = handle.form.elements.flight; flight.value = '-1';
  assert.equal(old.housing({ housing: 'share', rent: 0, reference: null, setup: 0 }), true);
  assert.equal(handle.state.rent, 0); assert.equal(handle.form.elements.rent.value, '0'); assert.equal(handle.form.elements.housing.value, 'share'); assert.equal(flight.value, '-1');
  for (const key of ['tuition', 'setup', 'living', 'flight', 'funds', 'reserve', 'budgetOptions']) assert.deepEqual(JSON.parse(JSON.stringify(handle.state[key])), before[key]);
  assert.equal(old.duration(6), true); assert.equal(handle.state.months, 6); assert.equal(handle.form.elements.months.value, '6');
  assert.equal(old.later(), true); assert.equal(handle.state.start, '');
  const saved = f.saved(), count = f.notices.length; w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.equal(old.confirm(), false); assert.equal(old.housing({ housing: 'apartment', rent: 999 }), false); assert.equal(old.duration(12), false); assert.equal(old.later(), false); assert.equal(handle.actions.selectSchool(handle.state.school), false);
  assert.equal(f.saved(), saved); assert.equal(f.notices.length, count);
  const live = f.handles.at(-1).actions; d.querySelector('[data-restart-route]').click(); d.querySelector('[data-confirm-reset]').click(); await tick();
  assert.equal(live.deferArrival(), false); assert.equal(live.applyHousing({ housing: 'share', rent: 0 }), false); assert.equal(f.saved(), null); assert.deepEqual(f.errors, []);
});
test('pending account save blocks every action before changing native fields or the saved model', async () => {
  let settle, writes = 0;
  const f = await setup('en', { ready: Promise.resolve(true), saveItem: () => { writes++; return new Promise(resolve => { settle = resolve; }); }, saveChecklistItems: async () => true });
  f.document.querySelector('[data-save-route]').click(); await tick(); assert.equal(writes, 1);
  const { actions, state, form } = f.handles.at(-1), before = JSON.stringify(state), saved = f.saved(), count = f.notices.length, native = ['school', 'rent', 'housing', 'months', 'start'].map(name => form.elements[name].value);
  assert.equal(actions.confirmSchool(), false); assert.equal(actions.selectSchool(state.school), false); assert.equal(actions.applyHousing({ housing: 'share', rent: 0 }), false); assert.equal(actions.deferArrival(), false); assert.equal(actions.setDuration(6), false);
  assert.equal(JSON.stringify(state), before); assert.equal(f.saved(), saved); assert.equal(f.notices.length, count); assert.deepEqual(['school', 'rent', 'housing', 'months', 'start'].map(name => form.elements[name].value), native);
  settle(false); await tick(); assert.deepEqual(f.errors, []);
});
test('legacy host delegates study actions without new roots, saved state or duplicated housing-reference rules', async () => {
  const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
  const [legacySource, controller, binding, html] = await Promise.all(['assets/js/study-plan.js', 'frontend/route/study-actions.ts', 'frontend/route/study-actions-binding.ts', 'personal-route.html'].map(read));
  const host = legacySource + '\n' + await read('frontend/route/study-runtime.ts');
  for (const name of ['confirmSchool', 'applyHousing', 'deferArrival', 'setDuration', 'selectSchool']) assert.ok(host.includes('actions.' + name));
  assert.match(host, /mountStudyActions/); assert.doesNotMatch(host, /state\.housing = value\.housing|state\.confirmed = Boolean\(state\.school\)|selectSchool\(id\) \{/);
  assert.doesNotMatch(controller, /window\.|document\.|localStorage|fetch\(|checked:|:\s*any\b|as any\b|@ts-nocheck/); assert.match(controller, /effects\.reference/);
  assert.match(binding, /shell\.onRetire/); assert.doesNotMatch(binding, /createRoot|\.innerHTML|replaceChildren/);
  for (const file of ['study-plan.js', 'route-languages.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;study-actions=typed-v1'));
});
