import test from 'node:test';
import assert from 'node:assert/strict';
import { campusChoices, schoolPickerSchema, schoolPickerState } from '../frontend/route/school-choice';

const choice = { value: 'language-1:Kyoto', schoolId: 'language-1', type: 'language', city: 'Kyoto', name: 'Kyoto campus', cityLabel: 'Киото', url: 'https://school.example/kyoto' };
const base = {
  kind: 'language', value: '', filter: '', disabled: false, required: false, title: 'Choose', requiredMessage: 'Preparation required',
  cities: [{ value: 'tokyo', label: 'Токио' }, { value: 'kyoto', label: 'Киото' }], choices: [choice, { ...choice, value: 'language-1:Tokyo', city: 'Tokyo', name: 'Tokyo campus' }],
  copy: { city: 'Город школы', allCities: 'Все города', pending: 'Выбери школу', later: 'Решу позже', empty: 'Нет вариантов', website: 'Сайт школы', chosen: 'Выбрано', change: 'Изменить тип' },
};
test('campus filtering does not choose a school or erase an explicit campus outside the filter', () => {
  const input = structuredClone({ ...base, value: choice.value, filter: 'tokyo' }), before = JSON.stringify(input);
  const state = schoolPickerState(schoolPickerSchema.parse(input));
  assert.equal(state.selected?.value, choice.value); assert.equal(state.visible.length, 1);
  assert.equal(state.visible[0]?.city, 'Tokyo'); assert.match(state.status, /Kyoto campus/);
  assert.equal(JSON.stringify(input), before);
  const blank = schoolPickerState(schoolPickerSchema.parse({ ...base, filter: 'kyoto' }));
  assert.equal(blank.selected, null); assert.equal(blank.status, base.copy.pending);
  assert.equal(schoolPickerState(schoolPickerSchema.parse({ ...base, filter: 'untrusted-city' })).filter, '');
});
test('blank, explicitly later, invalid and wrong-type campuses are never interchangeable', () => {
  const state = (value: string, required: boolean, kind = 'language') => schoolPickerState(schoolPickerSchema.parse({ ...base, value, required, kind }));
  assert.equal(state('', false).status, base.copy.pending);
  assert.equal(state('later', false).status, base.copy.later);
  for (const value of ['', 'later', 'language-1:Invalid', 'language-999:Kyoto']) { assert.equal(state(value, true).invalid, true); assert.equal(state(value, true).status, base.requiredMessage); }
  assert.equal(state(choice.value, true).invalid, false);
  assert.equal(state(choice.value, true, 'college').selected, null);
  assert.equal(state(choice.value, true, 'university').visible.length, 0);
});
test('catalogue boundary drops malformed, mismatched and duplicate campus identities without trusting saved labels', () => {
  const entries = campusChoices([null, choice, choice, { ...choice, value: 'language-1:Tokyo' }, { ...choice, schoolId: 'college-1' }, { ...choice, type: 'university' }, { ...choice, city: 'Kyoto:injected' }]);
  assert.equal(entries.length, 1); assert.equal(entries[0]?.value, choice.value);
  assert.deepEqual(campusChoices('not an array'), []);
});
test('school URLs must be HTTPS without credentials; unsafe or missing links never hide a valid school', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,test', 'http://school.example', '//school.example', 'https://user:password@school.example', '', null, {}]) {
    const entries = campusChoices([{ ...choice, url }]); assert.equal(entries.length, 1); assert.equal(entries[0]?.url, null);
  }
  assert.equal(campusChoices([choice])[0]?.url, choice.url);
});
test('language campuses outside supported destination cities are not silently offered as another city', () => {
  const data = schoolPickerSchema.parse({ ...base, choices: [{ ...choice, value: 'language-1:Unknown', city: 'Unknown' }] });
  assert.equal(schoolPickerState(data).visible.length, 0);
  assert.equal(schoolPickerState({ ...data, value: 'language-1:Unknown' }).selected, null);
});
