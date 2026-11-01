import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { fixture, closeFixtures, completeRoute, setValue } from './helpers/personal-route-fixture.js';

afterEach(closeFixtures);
for (const language of ['ru', 'en', 'jp']) test(`typed study text and metadata keep native edits, locale changes and saved answers (${language})`, async () => {
  const handles = [], controllers = [], shells = [], moneyPackets = [];
  const f = await fixture(language, { beforeInit(w) {
    const api = w.JSGRouteLanguages, study = w.JSGStudyPlan;
    w.JSGRouteLanguages = { ...api, mountStudyPlanShell(container, data) { shells.push(data); return api.mountStudyPlanShell(container, data); }, mountStudyMoneyFields(form, data) { moneyPackets.push(data); return api.mountStudyMoneyFields(form, data); }, createStudyPresentation(state, copy, limit, name) {
      const view = api.createStudyPresentation(state, copy, limit, name); handles.push({ state, copy, view }); return view;
    } };
    w.JSGStudyPlan = { ...study, mount(...args) { const controller = study.mount(...args); controllers.push(controller); return controller; } };
  } });
  await completeRoute(f, { studyTarget: 'language', city: 'tokyo', targetDate: '2028-04' });
  const { window: w, document: d } = f, form = d.querySelector('.study-config'), handle = handles.at(-1), controller = controllers.at(-1);
  assert.equal(shells.at(-1).copy.title, handle.copy.title); // Flow supplies its own visible stage heading after mount.
  assert.equal(d.querySelector('.study-timeline h3').textContent, handle.copy.timeline);
  assert.deepEqual([...d.querySelectorAll('.study-timeline li h4')].map(el => el.textContent), [...handle.copy.stages]);
  for (const [name, info] of Object.entries(handle.view.money.fields)) {
    assert.ok(form.elements[name].closest('label').textContent.includes(info.label));
    assert.equal(form.elements[name].placeholder, handle.copy.unknown);
  }
  assert.equal(moneyPackets.at(-1).fields.tuition.help, handle.copy.tuitionNote);
  assert.ok(form.querySelector('#study-tuition-hint').textContent); // The live tariff controller legitimately replaces this initial hint.
  assert.equal(controller.selected(), true); assert.equal(controller.title(), handle.view.title());
  assert.deepEqual([...controller.tasks()], [...handle.view.tasks()]);
  setValue(w, form.elements.months, '24'); assert.equal(handle.state.months, 24); assert.equal(controller.title(), handle.view.title());
  const saved = () => w.localStorage.getItem('jsgPersonalRouteResultV1');
  form.elements.flight.value = '-1'; form.elements.flight.dispatchEvent(new w.Event('input', { bubbles: true })); form.elements.flight.focus();
  const before = saved(), state = JSON.stringify(handle.state);
  controller.title(); controller.tasks(); controller.selected();
  assert.equal(saved(), before); assert.equal(JSON.stringify(handle.state), state); assert.equal(form.elements.flight.value, '-1'); assert.equal(d.activeElement, form.elements.flight);
  const selected = handle.state.school;
  w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  const fresh = handles.at(-1), current = controllers.at(-1);
  assert.notEqual(fresh, handle); assert.equal(fresh.state.school, selected); assert.equal(fresh.state.months, 24);
  assert.equal(saved(), before); assert.equal(current.title(), fresh.view.title()); assert.equal(shells.at(-1).copy.title, fresh.copy.title);
  assert.deepEqual(f.errors, []);
});
test('legacy study host borrows typed copy and presentation without duplicating strings, pricing or DOM builders', async () => {
  const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
  const [legacySource, text, view, entry, html] = await Promise.all(['assets/js/study-plan.js', 'frontend/route/study-plan-copy.ts', 'frontend/route/study-presentation.ts', 'frontend/route/language-entry.tsx', 'personal-route.html'].map(read));
  const host = legacySource + '\n' + await read('frontend/route/study-runtime.ts');
  assert.match(host, /JSGRouteLanguages\.studyPlanText\(lang\)/); assert.match(host, /JSGRouteLanguages\.createStudyPresentation/);
  assert.match(host, /selected: presentation\.selected, title: presentation\.title, tasks: presentation\.tasks/);
  assert.doesNotMatch(host, /const (copy|dateCopy|durationCopy|choiceCopy) =|c\.stages\.map|fields: Object\.fromEntries/);
  assert.match(text, /satisfies Record<Language, BaseCopy>/); assert.match(entry, /export \{ studyPlanText \}/); assert.match(entry, /export \{ createStudyPresentation \}/);
  for (const source of [text, view]) assert.doesNotMatch(source, /localStorage|fetch\(|document\.|createRoot|innerHTML|Math\.|state\.[a-zA-Z]+\s*=(?!=)|:\s*any\b|as any\b|@ts-nocheck/);
  assert.match(host, /function normalize/); assert.match(host, /function calculate/); // Account consumers still use the unchanged shared models.
  for (const file of ['study-plan.js', 'route-languages.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;study-presentation=typed-v1'));
});
