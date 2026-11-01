import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { fixture, closeFixtures, completeRoute, setValue, tick } from './helpers/personal-route-fixture.js';
afterEach(closeFixtures);

for (const language of ['ru', 'en', 'jp']) test(`study runtime composes one live form and retires old edits on locale/reset (${language})`, async () => {
  const runtimes = [], states = [], changes = [];
  const f = await fixture(language, { beforeInit(w) {
    const api = w.JSGRouteLanguages;
    w.JSGRouteLanguages = { ...api, mountStudyRuntime(container, state, answers, lang, config, hooks) {
      states.push(state);
      const binding = api.mountStudyRuntime(container, state, answers, lang, config, { ...hooks, onChange(...args) { changes.push(args); hooks.onChange(...args); } });
      runtimes.push(binding); return binding;
    } };
  } });
  await completeRoute(f, { studyTarget: 'language', city: 'tokyo', targetDate: '2028-04' });
  const w = f.window, d = f.document, current = runtimes.at(-1), state = states.at(-1), form = d.querySelector('.study-config');
  assert.equal(d.querySelectorAll('.study-config').length, 1); assert.equal(d.querySelectorAll('[data-study-plan-shell-root]').length, 1);
  assert.equal(current.controller.state().school, state.school); const count = changes.length;
  setValue(w, form.elements.flight, '0'); assert.equal(state.flight, 0); assert.equal(changes.length, count + 1);
  const saved = () => w.localStorage.getItem('jsgPersonalRouteResultV1'), before = saved();
  form.elements.setup.value = '-1'; form.elements.setup.focus(); current.controller.title(); current.controller.tasks();
  assert.equal(form.elements.setup.value, '-1'); assert.equal(d.activeElement, form.elements.setup); assert.equal(saved(), before);
  const school = state.school; w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  assert.notEqual(runtimes.at(-1), current); assert.equal(states.at(-1).school, school); assert.equal(saved(), before);
  const n = changes.length; assert.equal(current.change({ name: 'flight', value: '0' }), false); assert.equal(current.controller.selectSchool(school), false); assert.equal(changes.length, n);
  const live = runtimes.at(-1); d.querySelector('[data-restart-route]').click(); d.querySelector('[data-confirm-reset]').click(); await tick();
  assert.equal(live.change({ name: 'flight', value: '0' }), false); assert.equal(live.controller.selectSchool(school), false); assert.equal(saved(), null); assert.deepEqual(f.errors, []);
});
test('study runtime has no second answer store, model normalization, pricing formula, native listener or React root', async () => {
  const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
  const [host, runtime, html] = await Promise.all(['assets/js/study-plan.js', 'frontend/route/study-runtime.ts', 'personal-route.html'].map(read));
  assert.match(host, /mountStudyRuntime/); assert.match(host, /return runtime\.controller/); assert.match(host, /return runtime\.change/);
  assert.doesNotMatch(host, /mountStudyPlanShell|mountStudyMoneyFields|mountStudyView|mountStudyEdits|mountStudyActions/);
  assert.match(host, /function normalize/); assert.match(host, /function calculate/); assert.match(host, /status: !state\.school/);
  assert.doesNotMatch(runtime, /localStorage|fetch\(|createRoot|innerHTML|addEventListener|JSON\.(parse|stringify)|Math\.|state\.[a-zA-Z]+\s*=(?!=)|:\s*any\b|as any\b|@ts-nocheck/);
  for (const file of ['study-plan.js', 'route-languages.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;study-runtime=typed-v1'));
});
