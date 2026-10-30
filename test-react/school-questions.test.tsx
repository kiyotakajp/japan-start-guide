import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { SchoolQuestions, schoolQuestionsSchema, schoolQuestionModes } from '../frontend/route/SchoolQuestions';
import type { SchoolQuestionSlot, SchoolQuestionsData } from '../frontend/route/SchoolQuestions';

function packet(): SchoolQuestionsData {
  const campus = (type: string, city: string) => ({ type, schoolId: `${type}-1`, value: `${type}-1:${city}`, city, name: `${type} campus`, cityLabel: city, url: 'https://school.example/programme' });
  const common = { value: '', filter: '', disabled: false, required: true, title: 'Choose a campus', requiredMessage: 'Choose explicitly', cities: [{ value: 'tokyo', label: 'Tokyo' }, { value: 'kyoto', label: 'Kyoto' }],
    copy: { city: 'City', allCities: 'All cities', pending: 'Not chosen', later: 'Decide later', empty: 'No matches', website: 'Official website', chosen: 'Chosen', change: 'Change type' } };
  return schoolQuestionsSchema.parse({ language: { ...common, kind: 'language', choices: [campus('language', 'Kyoto')] }, institution: { ...common, kind: 'college', choices: [campus('college', 'Kyoto'), campus('university', 'Tokyo')] } });
}
async function fixture(t: TestContext) {
  const dom = new JSDOM('<form><input name="untouched" value="keep"><span id="root" hidden></span></form>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); const { createRoot } = await import('react-dom/client');
  const form = w.document.querySelector('form')!, root = createRoot(w.document.getElementById('root')!), errors: unknown[] = [], calls: string[] = [];
  w.addEventListener('error', event => errors.push(event.error));
  const slots: SchoolQuestionSlot[] = schoolQuestionModes.map(mode => {
    const step = w.document.createElement('section'); step.innerHTML = '<header><h2>Frame heading</h2></header><span hidden></span><div></div>'; form.append(step);
    return { mode, step, fields: step.querySelector('span')!, picker: step.querySelector('div')! };
  });
  const callbacks = (mode: string) => ({ onChoose: (value: string) => { calls.push(`${mode}:${value}`); }, onFilter: (value: string) => { calls.push(`filter:${value}`); }, onChangeType: () => { calls.push('type'); } });
  const actions = { language: callbacks('language'), institution: callbacks('institution') };
  const render = (data = packet(), shown = { language: false, institution: false }) => act(() => root.render(<SchoolQuestions slots={slots} data={data} shown={shown} actions={actions} />));
  t.after(() => { try { act(() => root.unmount()); assert.deepEqual(errors, []); } finally { w.close(); } });
  return { w, form, slots, root, render, calls, field: (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement };
}

test('school question contract rejects crossed modes and validates both institution types without inventing a campus', () => {
  const data = packet(), before = structuredClone(data);
  assert.deepEqual(schoolQuestionsSchema.parse(data), before);
  assert.equal(schoolQuestionsSchema.safeParse({ ...data, language: data.institution }).success, false);
  assert.equal(schoolQuestionsSchema.safeParse({ ...data, institution: data.language }).success, false);
  assert.equal(schoolQuestionsSchema.safeParse({ language: data.language }).success, false);
  assert.deepEqual(data, before);
});

test('native campus options and metadata mount without eager picker cards, events, selection or changes to frame headings', async t => {
  const f = await fixture(t), events: string[] = []; f.form.addEventListener('change', event => events.push(event.type)); f.render();
  for (const name of ['languageSchool', 'languageSchoolCity', 'educationInstitution', 'educationInstitutionCity', 'educationBasis', 'educationWorkTarget']) assert.equal(f.field(name).value, '');
  assert.equal(f.field('languageSchool').hidden, true); assert.equal(f.field('languageSchoolCity').type, 'hidden');
  assert.deepEqual([...(f.field('educationInstitution') as HTMLSelectElement).options].map(option => option.value), ['', 'college-1:Kyoto', 'university-1:Tokyo']);
  assert.deepEqual([...(f.field('languageSchool') as HTMLSelectElement).options].map(option => option.value), ['', 'later', 'language-1:Kyoto']);
  for (const slot of f.slots) { assert.equal(slot.picker.childNodes.length, 0); assert.equal(slot.step.querySelector('h2')!.textContent, 'Frame heading'); }
  assert.deepEqual(events, []); assert.deepEqual(f.calls, []);
});

test('lazy picker uses only the requested institution kind; native identities, filters and review metadata survive rerenders', async t => {
  const f = await fixture(t); f.render(); const school = f.field('languageSchool'), filter = f.field('languageSchoolCity'), basis = f.field('educationBasis');
  school.value = 'language-1:Kyoto'; filter.value = 'tokyo'; basis.value = 'reviewed:education'; f.field('educationWorkTarget').value = 'company';
  const data = packet(); data.language.value = school.value; data.language.filter = filter.value; f.render(data, { language: true, institution: true });
  assert.equal(f.field('languageSchool'), school); assert.equal(school.value, 'language-1:Kyoto'); assert.equal(filter.value, 'tokyo'); assert.equal(basis.value, 'reviewed:education'); assert.equal(f.field('educationWorkTarget').value, 'company');
  assert.equal(f.slots[1]!.picker.querySelectorAll('[data-quiz-institution]').length, 1); assert.equal(f.slots[1]!.picker.querySelector('[data-quiz-institution]')!.getAttribute('data-quiz-institution'), 'college-1:Kyoto');
  const next = packet(); next.institution.kind = 'university'; next.institution.title = '<script>University</script>'; f.render(next, { language: true, institution: true });
  assert.equal(f.slots[1]!.picker.querySelector('[data-quiz-institution]')!.getAttribute('data-quiz-institution'), 'university-1:Tokyo'); assert.equal(f.form.querySelector('script'), null);
  assert.equal(basis.value, 'reviewed:education'); assert.equal(f.field('educationWorkTarget').value, 'company'); assert.deepEqual(f.calls, []);
});

test('portal teardown removes draft controls and picker handlers while retaining native layout, headings and unrelated answers', async t => {
  const f = await fixture(t); f.render(packet(), { language: true, institution: true }); const button = f.slots[1]!.picker.querySelector<HTMLButtonElement>('[data-quiz-institution]')!;
  act(() => f.root.render(null)); button.click(); assert.deepEqual(f.calls, []);
  assert.equal(f.field('untouched').value, 'keep'); assert.equal(f.field('educationBasis'), null);
  for (const slot of f.slots) { assert.equal(slot.fields.childNodes.length, 0); assert.equal(slot.picker.childNodes.length, 0); assert.equal(slot.step.querySelector('h2')!.textContent, 'Frame heading'); }
});
