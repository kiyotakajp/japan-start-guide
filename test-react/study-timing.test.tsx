import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { StudyDurationField, StudyArrivalField, StudyDurationNotice, studyTimingState, studyTimingSchema } from '../frontend/route/StudyTiming';
import type { StudyTimingData } from '../frontend/route/StudyTiming';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data = (): StudyTimingData => ({ months: 12, allowed: [6, 9, 12, 15, 18, 21, 24], language: true, durationLabel: 'Duration', month: 'months', description: 'Language course limit', start: '2028-04', startLabel: 'Arrival', dateHint: 'The date can remain unknown', dateLater: 'No date yet', copy: { title: 'Language school', languageLabel: 'Language course duration', details: 'Previous study', history: 'Confirm your history', next: 'Confirm future study', source: 'Official source', checked: 'Checked', revise: 'Please revise', invalid: 'Choose a valid duration' } });
test('restored incompatible duration stays visible/invalid until explicitly corrected, without shortening a paid course', () => {
  const value = { ...data(), months: 48 }, ui = render(<form><label><StudyDurationField data={value} /></label></form>);
  try {
    const select = ui.container.querySelector('select')!;
    assert.equal(select.value, '48'); assert.equal(select.selectedOptions[0]?.disabled, true); assert.equal(select.checkValidity(), false);
    assert.equal(select.getAttribute('aria-describedby'), 'study-duration-hint'); assert.equal(select.getAttribute('aria-invalid'), 'true');
    ui.rerender(<form><label><StudyDurationField data={{ ...value, months: 24 }} /></label></form>);
    assert.equal(ui.container.querySelector('select'), select); assert.equal(select.value, '24'); assert.equal(select.checkValidity(), true); assert.equal(select.querySelector('[disabled]'), null);
    assert.equal(new dom.window.FormData(select.form!).get('months'), '24'); assert.equal(value.months, 48);
  } finally { cleanup(); }
});
test('college/university options come from supplied model choices, not an invented default duration', () => {
  const value = { ...data(), language: false, months: 48, allowed: [24, 48], description: 'Selected stage only' }, ui = render(<label><StudyDurationField data={value} /></label>);
  try { assert.equal(ui.container.querySelector('select')?.value, '48'); assert.equal(ui.container.querySelector('span')?.textContent, 'Duration'); assert.deepEqual([...ui.container.querySelectorAll('option')].map(option => option.value), ['24', '48']); }
  finally { cleanup(); }
});
test('duration disclosure preserves inspection while its language-only explanation can be hidden', () => {
  const value = data(), ui = render(<StudyDurationNotice data={value} />);
  try {
    const details = ui.container.querySelector('details')!; details.open = true;
    ui.rerender(<StudyDurationNotice data={{ ...value, language: false, description: 'Selected stage only' }} />);
    assert.equal(details.open, true); assert.equal(details.hidden, true); assert.equal(ui.container.querySelector<HTMLElement>('[data-duration-title]')!.hidden, true);
    assert.equal(ui.container.querySelector('[data-duration-description]')?.textContent, 'Selected stage only');
    ui.rerender(<StudyDurationNotice data={value} />); assert.equal(details.hidden, false); assert.equal(details.open, true);
    const link = ui.container.querySelector('a')!; assert.match(link.href, /^https:\/\/www\.moj\.go\.jp\//); assert.equal(link.rel, 'noopener noreferrer');
  } finally { cleanup(); }
});
test('arrival updates preserve the native field and do not emit synthetic changes or invent unknown dates', () => {
  const value = data(); let events = 0; const ui = render(<form onChange={() => { events++; }}><label><StudyArrivalField data={{ ...value, start: '' }} onLater={() => {}} /></label></form>);
  try {
    const field = ui.container.querySelector('input')!; assert.equal(field.value, ''); assert.equal(field.required, false); assert.equal(ui.container.querySelector<HTMLButtonElement>('button')!.hidden, true);
    ui.rerender(<form onChange={() => { events++; }}><label><StudyArrivalField data={value} onLater={() => {}} /></label></form>);
    assert.equal(ui.container.querySelector('input'), field); assert.equal(field.value, '2028-04'); assert.equal(events, 0);
    field.value = '2029-04'; field.dispatchEvent(new dom.window.Event('change', { bubbles: true })); assert.equal(field.value, '2029-04');
    ui.rerender(<form onChange={() => { events++; }}><label><StudyArrivalField data={{ ...value, start: '2029-04' }} onLater={() => {}} /></label></form>);
    assert.equal(field.value, '2029-04'); assert.equal(new dom.window.FormData(field.form!).get('start'), '2029-04');
  } finally { cleanup(); }
});
test('date deferral is one explicit action, is unavailable when unknown and checks inherited fieldset locking', () => {
  const value = data(); let clears = 0; const ui = render(<fieldset><label><StudyArrivalField data={value} onLater={() => { clears++; }} /></label></fieldset>);
  try {
    const button = ui.container.querySelector('button')!, fieldset = ui.container.querySelector('fieldset')!;
    fireEvent.click(button); assert.equal(clears, 1); fieldset.disabled = true; fireEvent.click(button); assert.equal(clears, 1);
    fieldset.disabled = false; ui.rerender(<fieldset><label><StudyArrivalField data={{ ...value, start: '' }} onLater={() => { clears++; }} /></label></fieldset>);
    fireEvent.click(button); assert.equal(clears, 1);
  } finally { cleanup(); }
});
test('date validity remains native and unknown is valid, while labels and warnings cannot become HTML', () => {
  const value = { ...data(), start: '1999-12', startLabel: '<img src=x>', description: '<script>bad</script>' }, ui = render(<label><StudyArrivalField data={value} onLater={() => {}} /></label>);
  try {
    const field = ui.container.querySelector('input')!; assert.equal(field.validity.valid, false); assert.equal(field.getAttribute('aria-invalid'), 'true'); assert.equal(ui.container.querySelector('img'), null);
    field.focus(); ui.rerender(<label><StudyArrivalField data={{ ...value, start: '' }} onLater={() => {}} /></label>);
    assert.equal(field.validity.valid, true); assert.equal(field.getAttribute('aria-invalid'), 'false'); assert.equal(document.activeElement, field);
  } finally { cleanup(); }
});
test('timing schema validates presentation without mutating inputs or coercing unchosen values', () => {
  const value = data(); assert.deepEqual(studyTimingSchema.parse(value), value); assert.equal(studyTimingState({ ...value, months: null }).value, '');
  assert.equal(studyTimingState({ ...value, months: null }).invalid, true); assert.equal(value.months, 12);
  for (const patch of [{ months: '12' }, { months: 12.5 }, { allowed: [] }, { allowed: [0] }, { start: null }]) assert.throws(() => studyTimingSchema.parse({ ...value, ...patch }));
});
