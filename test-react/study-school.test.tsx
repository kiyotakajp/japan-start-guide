import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { StudySchoolField, StudySchoolSelection, studySchoolSchema } from '../frontend/route/StudySchool';
import type { StudySchoolData } from '../frontend/route/StudySchool';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'HTMLSelectElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data = (): StudySchoolData => ({ city: 'Kyoto', school: '', cities: [{ value: 'Tokyo', label: 'Tokyo' }, { value: 'Kyoto', label: 'Kyoto' }], schools: [{ value: 'language-10', label: 'ARC Kyoto' }], cityLabel: 'City', schoolLabel: 'School', cityPlaceholder: 'Choose a city', schoolPlaceholder: 'Choose a school', status: 'Not selected', confirmLabel: 'Confirm', confirmed: false });

test('school options do not select the first campus, including city changes and empty catalogue cities', () => {
  const value = data(), ui = render(<label><StudySchoolField data={value} kind="school" /></label>);
  try {
    const field = ui.container.querySelector('select')!; assert.equal(field.value, ''); assert.equal(field.disabled, false);
    ui.rerender(<label><StudySchoolField data={{ ...value, city: 'Tokyo', school: '', schools: [{ value: 'language-0', label: 'Tokyo school' }] }} kind="school" /></label>);
    assert.equal(field.value, ''); assert.deepEqual([...field.options].map(option => option.value), ['', 'language-0']);
    ui.rerender(<label><StudySchoolField data={{ ...value, school: 'removed-school', schools: [] }} kind="school" /></label>);
    assert.equal(field.value, ''); assert.equal(field.disabled, true); assert.equal(field.options.length, 1);
  } finally { cleanup(); }
});

test('native identity, focus and unique FormData survive updates without synthetic answer events', () => {
  const value = data(); let events = 0;
  const view = (d: StudySchoolData) => <form onChange={() => { events++; }}><label htmlFor="study-city"><StudySchoolField data={d} kind="city" /></label><label htmlFor="study-school"><StudySchoolField data={d} kind="school" /></label></form>;
  const ui = render(view(value));
  try {
    const field = ui.container.querySelector<HTMLSelectElement>('#study-school')!; field.focus();
    ui.rerender(view({ ...value, school: 'language-10', schoolLabel: '学校' }));
    assert.equal(ui.container.querySelector('#study-school'), field); assert.equal(document.activeElement, field); assert.equal(field.value, 'language-10'); assert.equal(events, 0);
    const form = new dom.window.FormData(field.form!); assert.deepEqual(form.getAll('school'), ['language-10']); assert.deepEqual(form.getAll('city'), ['Kyoto']);
    field.value = ''; fireEvent.change(field); assert.equal(events, 1); assert.equal(field.value, '');
  } finally { cleanup(); }
});

test('status and confirm are React-owned and confirmation requires an explicit, unlocked valid choice', () => {
  const value = { ...data(), school: 'language-10', status: 'Review' }; let confirmations = 0;
  const view = (d: StudySchoolData) => <fieldset><StudySchoolSelection data={d} onConfirm={() => { confirmations++; }} /></fieldset>;
  const ui = render(view(value));
  try {
    const button = ui.container.querySelector('button')!, fieldset = ui.container.querySelector('fieldset')!;
    assert.equal(button.hidden, false); assert.equal(ui.container.querySelector('[role="status"]')?.id, 'study-selection-status');
    fireEvent.click(button); assert.equal(confirmations, 1); fieldset.disabled = true; fireEvent.click(button); assert.equal(confirmations, 1);
    fieldset.disabled = false; ui.rerender(view({ ...value, confirmed: true, status: 'Confirmed' }));
    assert.equal(button.hidden, true); fireEvent.click(button); assert.equal(confirmations, 1);
    ui.rerender(view({ ...value, school: 'removed' })); fireEvent.click(button); assert.equal(confirmations, 1);
  } finally { cleanup(); }
});

test('retired city text remains visible only when supplied by the model and is not substituted', () => {
  const value = { ...data(), city: 'Retired city', cities: [...data().cities, { value: 'Retired city', label: 'Retired city' }], schools: [] }, ui = render(<label><StudySchoolField data={value} kind="city" /></label>);
  try { assert.equal(ui.container.querySelector('select')?.value, 'Retired city'); assert.equal(value.city, 'Retired city'); }
  finally { cleanup(); }
});

test('school names, translated labels and status are text, never HTML', () => {
  const value = { ...data(), schoolLabel: '<img src=x>', status: '<script>bad</script>', schools: [{ value: 'school', label: '<img src=x>' }] };
  const ui = render(<><label><StudySchoolField data={value} kind="school" /></label><StudySchoolSelection data={value} onConfirm={() => {}} /></>);
  try { assert.equal(ui.container.querySelector('img,script'), null); assert.ok(ui.container.textContent?.includes(value.status)); }
  finally { cleanup(); }
});

test('the typed boundary rejects malformed identities and does not coerce saved values', () => {
  const value = data(), before = structuredClone(value); assert.deepEqual(studySchoolSchema.parse(value), before);
  assert.equal(studySchoolSchema.safeParse({ ...value, school: 10 }).success, false);
  assert.equal(studySchoolSchema.safeParse({ ...value, schools: [{ value: '', label: 'Not a school' }] }).success, false);
  assert.equal(studySchoolSchema.safeParse({ ...value, confirmed: 'true' }).success, false); assert.deepEqual(value, before);
});
