import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { createStudyFields, studyFieldList } from '../frontend/route/study-fields-data';
import type { StudyFieldSchool, StudyFieldState, StudyFieldsConfig, StudyFieldsModels } from '../frontend/route/study-fields-data';
import { studySchoolSchema } from '../frontend/route/StudySchool';
import { studyTimingSchema } from '../frontend/route/StudyTiming';

const source = await readFile(new URL('../assets/js/study-plan.js', import.meta.url), 'utf8');
const context = createContext({});
for (const name of ['guide-catalog', 'institution-data', 'college-data', 'study-plan']) runInContext(await readFile(new URL(`../assets/js/${name}.js`, import.meta.url), 'utf8'), context);
const legacy = context.JSGStudyPlan as { schools: (catalogue: unknown) => StudyFieldSchool[]; cities: (school: StudyFieldSchool) => string[]; durationOptions: (id: string) => number[] };
const catalogue = context.JSGGuideCatalog as { campusName: (school: StudyFieldSchool, city: string) => string; campusUrl: (school: StudyFieldSchool, city: string) => string };
const languageStage = runInNewContext('(' + source.match(/const languageStage = (.+);/)![1] + ')') as (id: string) => boolean;
const schools = legacy.schools(catalogue), snapshot = JSON.stringify(schools);
function fixture(state: StudyFieldState, schoolType: string | null, language: string, fixed?: string) {
  const text = (key: string) => language + ':' + key;
  const config: StudyFieldsConfig = { schoolType,
    copy: { city: text('city'), school: text('school'), duration: text('duration'), month: text('month'), start: text('start'), dateHint: text('hint'), dateLater: text('later'), schoolLink: text('link') },
    choices: { city: text('chooseCity'), school: text('chooseSchool'), confirm: text('confirm') },
    timing: { title: text('title'), languageLabel: text('language'), details: text('details'), history: text('history'), next: text('next'), source: text('source'), checked: text('checked'), revise: text('revise'), invalid: text('invalid'), text: text('languageText'), general: text('general') },
  };
  const list = studyFieldList(schools, schoolType, config.choices.school);
  const cities = [...new Set(list.flatMap(legacy.cities))].sort();
  const models: StudyFieldsModels = { schools: list, cities: legacy.cities, availableCities: () => cities,
    campusName: catalogue.campusName, campusUrl: catalogue.campusUrl, schoolLabel: name => name.includes('ISI') ? 'Badge: ' + name : '',
    languageStage, durationOptions: legacy.durationOptions, fixedDescription: () => fixed,
  };
  return { config, list, models, data: createStudyFields(state, config, models) };
}
// Frozen pre-migration projections; neither reference nor implementation calculates fees.
function reference(state: StudyFieldState, config: StudyFieldsConfig, models: StudyFieldsModels) {
  const current = models.schools.find(school => school.id === state.school) || models.schools[0]!;
  const display = (school: StudyFieldSchool) => school.id ? models.campusName(school, state.city) : config.choices.school;
  const available = models.schools.filter(school => school.id && models.cities(school).includes(state.city));
  const language = models.languageStage(state.school) || !state.school && config.schoolType === 'language';
  const url = models.campusUrl(current, state.city);
  return { current, available, school: {
    city: state.city, school: state.school, confirmed: Boolean(state.confirmed), cities: models.availableCities().map(city => ({ value: city, label: city })),
    schools: available.map(school => ({ value: school.id, label: models.schoolLabel(display(school)) || display(school) })),
    cityLabel: config.copy.city, schoolLabel: config.copy.school, cityPlaceholder: config.choices.city, schoolPlaceholder: config.choices.school, confirmLabel: config.choices.confirm,
  }, timing: {
    months: state.months, allowed: models.durationOptions(language ? 'language-' : state.school), language,
    durationLabel: config.copy.duration, month: config.copy.month, description: language ? config.timing.text : models.fixedDescription() || config.timing.general,
    start: state.start, startLabel: config.copy.start, dateHint: config.copy.dateHint, dateLater: config.copy.dateLater, copy: config.timing,
  }, link: { label: config.copy.schoolLink, visible: Boolean(state.school), href: /^https:\/\//.test(url) ? url : `move.html?school=${encodeURIComponent(current.id)}#study` } };
}
test('school, timing and source projections preserve the old outputs across 4500 catalogue/state combinations', () => {
  let checked = 0;
  for (const type of [null, 'language', 'college', 'university', 'unsupported']) for (const school of ['', 'language-0', 'college-0', 'university-0', 'retired-999']) for (const city of ['', 'Tokyo', 'Kyoto', 'Osaka', 'Retired City']) for (const confirmed of [false, true]) for (const months of [null, 12, 48]) for (const fixed of [undefined, 'fixed programme']) for (const language of ['ru', 'en', 'jp']) {
    const state = Object.freeze({ school, city, confirmed, months, start: '' }), f = fixture(state, type, language, fixed), old = reference(state, f.config, f.models);
    assert.equal(f.data.currentSchool(), old.current); assert.deepEqual(f.data.available(), old.available); assert.deepEqual(f.data.school(f.data.available()), old.school); assert.deepEqual(f.data.timing(), old.timing); assert.deepEqual(f.data.link(), old.link);
    assert.equal(studySchoolSchema.safeParse({ ...f.data.school(f.data.available()), status: '' }).success, true); assert.equal(studyTimingSchema.safeParse(f.data.timing()).success, true); checked++;
  }
  assert.equal(checked, 4500); assert.equal(JSON.stringify(schools), snapshot);
});
test('list filtering keeps exact IDs, catalogue order and object identity; unknown schools remain the placeholder', () => {
  for (const type of [null, 'language', 'college', 'university', 'unsupported']) {
    const result = studyFieldList(schools, type, 'Choose'), expected = schools.filter(school => !type || school.type === type);
    assert.equal(result[0]!.id, ''); assert.equal(result.length, expected.length + 1);
    for (let i = 0; i < expected.length; i++) assert.equal(result[i + 1], expected[i]);
    const state = { school: 'retired-999', city: 'Tokyo', confirmed: false, months: 12, start: '' }, f = fixture(state, type, 'en');
    assert.equal(f.data.currentSchool().id, ''); assert.equal(state.school, 'retired-999'); assert.equal(f.data.displayName(f.data.currentSchool()), f.config.choices.school);
  }
  assert.equal(JSON.stringify(schools), snapshot);
});
test('fresh projections read current state and borrowed city/duration/label ports without clamping or writing values', () => {
  const state = { school: '', city: '', confirmed: false, months: 48, start: '' }, f = fixture(state, 'language', 'en');
  let durationId = '';
  const data = createStudyFields(state, f.config, { ...f.models, availableCities: () => ['Retired City', 'Tokyo'], durationOptions: id => { durationId = id; return [17]; } });
  assert.equal(data.timing().language, true); assert.deepEqual(data.timing().allowed, [17]); assert.equal(durationId, 'language-'); assert.equal(state.months, 48);
  assert.deepEqual(data.school(data.available()).cities.map(city => city.value), ['Retired City', 'Tokyo']);
  state.school = 'language-0'; state.city = 'Tokyo'; state.confirmed = true; state.months = 12; state.start = '2028-04';
  assert.equal(data.currentSchool().id, 'language-0'); assert.equal(data.school(data.available()).confirmed, true); assert.equal(data.timing().start, '2028-04'); assert.ok(data.link().visible);
  state.city = 'Retired City'; assert.equal(data.available().length, 0); assert.equal(state.school, 'language-0');
});
test('source projection uses only the current catalogue school/campus and preserves the existing URL boundary', () => {
  const state = { school: 'language-0', city: 'Tokyo', confirmed: false, months: 12, start: '' }, f = fixture(state, 'language', 'en');
  for (const url of ['', 'http://school.example', 'javascript:alert(1)', 'https://school.example/programmes', 'https://user:pass@school.example']) {
    const data = createStudyFields(state, f.config, { ...f.models, campusUrl(school, city) { assert.equal(school.id, state.school); assert.equal(city, state.city); return url; } });
    assert.equal(data.link().href, url.startsWith('https://') ? url : 'move.html?school=language-0#study');
  }
  assert.throws(() => createStudyFields(state, f.config, { ...f.models, schools: [] }));
  assert.throws(() => createStudyFields(state, f.config, { ...f.models, schools: schools.slice(0, 1) }));
});
