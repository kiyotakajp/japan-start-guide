import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { fixture, closeFixtures, completeRoute, setValue } from './helpers/personal-route-fixture.js';

afterEach(closeFixtures);
async function setup(language = 'en', answers = {}) {
  const handles = [];
  const ctx = await fixture(language, { beforeInit(w) {
    const api = w.JSGRouteLanguages;
    w.JSGRouteLanguages = { ...api, createStudyFields(state, config, models) {
      const data = api.createStudyFields(state, config, models); handles.push({ state, config, models, data }); return data;
    } };
  } });
  await completeRoute(ctx, { studyTarget: 'language', city: 'tokyo', targetDate: '2028-04', ...answers });
  return { ...ctx, handles, saved: () => ctx.window.localStorage.getItem('jsgPersonalRouteResultV1') };
}
const options = field => [...field.options].map(option => ({ value: option.value, label: option.textContent }));
for (const language of ['ru', 'en', 'jp']) test(`field projections keep city choice explicit, campus options exact and drafts untouched (${language})`, async () => {
  const f = await setup(language), w = f.window, d = f.document, handle = f.handles.at(-1), form = d.querySelector('.study-config');
  const expected = () => JSON.parse(JSON.stringify(handle.data.school(handle.data.available())));
  assert.deepEqual(options(form.elements.city).slice(1), expected().cities); assert.deepEqual(options(form.elements.school).slice(1), expected().schools);
  setValue(w, form.elements.city, 'Kyoto'); assert.equal(handle.state.school, ''); assert.equal(form.elements.school.value, ''); assert.equal(form.elements.tuition.value, '');
  assert.deepEqual(options(form.elements.school).slice(1), expected().schools); assert.ok(handle.data.available().every(school => handle.models.cities(school).includes('Kyoto')));
  setValue(w, form.elements.school, form.elements.school.options[1].value); assert.equal(handle.state.city, 'Kyoto');
  const school = handle.data.currentSchool(), link = handle.data.link();
  assert.equal(school.id, handle.state.school); assert.equal(link.href, w.JSGGuideCatalog.campusUrl(school, 'Kyoto')); assert.equal(d.querySelector('.study-school-link').getAttribute('href'), link.href);
  assert.deepEqual([...form.elements.months.options].filter(option => !option.disabled).map(option => Number(option.value)), [...handle.data.timing().allowed]);
  form.elements.flight.value = '-1'; form.elements.flight.dispatchEvent(new w.Event('input', { bubbles: true })); form.elements.flight.focus();
  const before = f.saved(), state = JSON.stringify(handle.state);
  handle.data.timing(); handle.data.school(handle.data.available()); handle.data.link(); assert.equal(f.saved(), before); assert.equal(JSON.stringify(handle.state), state); assert.equal(form.elements.flight.value, '-1'); assert.equal(d.activeElement, form.elements.flight);
  const chosen = handle.state.school; w.appI18n.changeLanguage(language === 'jp' ? 'en' : 'jp');
  const fresh = f.handles.at(-1); assert.equal(fresh.state.school, chosen); assert.equal(fresh.state.city, 'Kyoto'); assert.equal(f.saved(), before); assert.deepEqual(f.errors, []);
});
test('direct university and work-language preparation retain their own catalogue types; English routes stay separate', async () => {
  for (const [answers, type] of [
    [{ studyTarget: 'university', japanese: 'n2', languagePath: 'skip' }, 'university'],
    [{ goal: 'work', workTarget: 'company', japanese: 'n5', languagePath: 'school', languageSchool: 'language-10:Kyoto', city: 'kyoto' }, 'language'],
    [{ studyTarget: 'university', japanese: 'none', studyTeaching: 'english', english: 'advanced', city: 'kyoto' }, null],
  ]) {
    const f = await setup('en', answers);
    try {
      if (type === null) { assert.equal(f.handles.length, 0); assert.equal(f.document.querySelector('.study-plan'), null); assert.ok(f.document.querySelector('[data-english-programme]')); }
      else { const handle = f.handles.at(-1); assert.equal(handle.config.schoolType, type); assert.ok(handle.models.schools.slice(1).every(school => school.type === type)); assert.equal(handle.data.timing().language, type === 'language'); }
      assert.deepEqual(f.errors, []);
    } finally { f.window.close(); }
  }
});
test('study host delegates catalogue/timing/link projections without a second catalogue or native DOM mutation', async () => {
  const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
  const [legacySource, data, html] = await Promise.all(['assets/js/study-plan.js', 'frontend/route/study-fields-data.ts', 'personal-route.html'].map(read));
  const host = legacySource + '\n' + await read('frontend/route/study-runtime.ts');
  assert.match(host, /createStudyFields/); assert.match(host, /studyFieldList/); assert.match(host, /fields\.school\(available\)/); assert.match(host, /shell\.schoolLink\(fields\.link\(\)\)/);
  assert.doesNotMatch(host, /schools\(catalog\)\.filter|function timingData|cities: availableCities\.map|const url = catalog\.campusUrl/);
  assert.match(host, /status: !state\.school/); // The existing status/recovery policy remains with its owner.
  assert.doesNotMatch(data, /localStorage|fetch\(|document\.|createRoot|innerHTML|Math\.|state\.[a-zA-Z]+\s*=(?!=)|:\s*any\b|as any\b|@ts-nocheck/);
  for (const file of ['study-plan.js', 'route-languages.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;study-fields=typed-v1'));
});
