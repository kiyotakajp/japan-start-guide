import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { QuestionnaireFields, questionnaireFieldsSchema, questionnaireFieldNames, questionnaireSelectNames } from '../frontend/route/QuestionnaireFields';
import type { QuestionnaireFieldsData, QuestionnaireFieldSlot } from '../frontend/route/QuestionnaireFields';

function packet(): QuestionnaireFieldsData {
  return questionnaireFieldsSchema.parse({ prompt: 'Choose explicitly', labels: Object.fromEntries(questionnaireFieldNames.map(name => [name, `Label ${name}`])),
    options: Object.fromEntries(questionnaireSelectNames.map(name => [name, name === 'studyTarget' ? [['undecided', 'Undecided'], ['college', 'College']] : [...(['workTarget', 'workSector'].includes(name) ? [['undecided', 'Decide later']] : []), ['first', 'First'], ['second', 'Second']]])) });
}
async function fixture(t: TestContext) {
  const dom = new JSDOM('<form><input type="hidden" name="budgetUnknown" value="true"><input type="radio" name="goal" value="work" checked><div id="root"></div></form>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import('react-dom/client');
  const form = w.document.querySelector('form')!, host = w.document.getElementById('root')!, root = createRoot(host);
  const slots: QuestionnaireFieldSlot[] = questionnaireFieldNames.map(name => { const label = w.document.createElement('label'); form.append(label); return { name, host: label }; });
  const errors: unknown[] = []; w.addEventListener('error', event => errors.push(event.error));
  t.after(() => { try { act(() => root.unmount()); assert.deepEqual(errors, []); } finally { w.close(); } });
  const render = (data = packet()) => act(() => root.render(<QuestionnaireFields slots={slots} data={data} />));
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;
  return { w, form, host, root, slots, field, render };
}

test('questionnaire field contract requires every label and choice group and rejects duplicate or empty IDs', () => {
  const data = packet(), before = structuredClone(data); assert.deepEqual(questionnaireFieldsSchema.parse(data), before);
  for (const patch of [{ labels: {} }, { options: {} }, { options: { ...data.options, age: [['a', 'A'], ['a', 'Duplicate']] } }, { options: { ...data.options, city: [['', 'Invalid']] } }, { options: { ...data.options, city: [['a', 42]] } }]) {
    assert.equal(questionnaireFieldsSchema.safeParse({ ...data, ...patch }).success, false);
  }
  assert.deepEqual(data, before);
});

test('React portals own all 15 native fields with stable names, label references and unchanged numeric constraints', async t => {
  const f = await fixture(t), events: string[] = []; for (const type of ['input', 'change']) f.form.addEventListener(type, event => events.push(event.type)); f.render();
  assert.equal(f.host.childNodes.length, 0); assert.equal(f.slots.length, 15);
  for (const name of questionnaireFieldNames) {
    const field = f.field(name), label = field.closest('label')!;
    assert.equal(label.querySelectorAll('input,select').length, 1); assert.equal(label.textContent!.startsWith(`Label ${name}`), true);
    assert.equal(f.w.document.getElementById(field.getAttribute('aria-labelledby')!)!.textContent, `Label ${name}`);
    assert.equal(field.id, `route-answer-${name}`); assert.equal(f.form.querySelectorAll(`[name="${name}"]`).length, 1);
  }
  assert.equal((f.field('budget') as HTMLInputElement).min, '0'); assert.equal((f.field('budget') as HTMLInputElement).max, '50000000'); assert.equal((f.field('budget') as HTMLInputElement).step, '1');
  assert.equal((f.field('tripDays') as HTMLInputElement).min, '1'); assert.equal((f.field('tripDays') as HTMLInputElement).max, '60');
  assert.equal(f.field('targetDate').type, 'month'); assert.equal(f.field('tripDays').disabled, true); assert.equal(f.field('travelStyle').disabled, true);
  assert.equal(f.field('age').value, '');
  for (const name of ['studyTarget', 'workTarget', 'workSector']) assert.equal(f.field(name).value, 'undecided');
  assert.deepEqual(events, []);
});

test('native input drafts, explicit zero, custom validity, profile flags and focus survive translated portal renders', async t => {
  const f = await fixture(t); f.render(); const budget = f.field('budget'), month = f.field('targetDate'), trip = f.field('tripDays');
  budget.value = '0'; budget.focus(); budget.setCustomValidity('Check this invoice'); month.value = ''; (month as HTMLInputElement).min = '2026-10'; (month as HTMLInputElement).max = '2099-12';
  trip.disabled = false; trip.required = false; trip.value = '61';
  const next = packet(); for (const name of questionnaireFieldNames) next.labels[name] = `<script>${name}</script>`; f.render(next);
  assert.equal(f.field('budget'), budget); assert.equal(budget.value, '0'); assert.equal(f.w.document.activeElement, budget); assert.equal(budget.validationMessage, 'Check this invoice');
  assert.equal(month.value, ''); assert.equal((month as HTMLInputElement).min, '2026-10'); assert.equal((month as HTMLInputElement).max, '2099-12');
  assert.equal(trip.disabled, false); assert.equal(trip.required, false); assert.equal(trip.value, '61'); assert.equal(trip.checkValidity(), false);
  assert.equal(f.form.querySelector('script'), null); assert.equal(f.field('budgetUnknown').value, 'true');
});

test('native FormData remains authoritative and unmounting portals leaves unrelated answers and slot layout intact', async t => {
  const f = await fixture(t); f.render(); f.field('budget').value = '123456'; f.field('age').value = 'second';
  const values = new f.w.FormData(f.form); assert.equal(values.get('budget'), '123456'); assert.equal(values.get('age'), 'second'); assert.equal(values.get('goal'), 'work'); assert.equal(values.has('tripDays'), false);
  act(() => f.root.render(null)); for (const { host } of f.slots) { assert.equal(host.isConnected, true); assert.equal(host.childNodes.length, 0); }
  assert.equal(f.field('goal').value, 'work'); assert.equal(f.field('budgetUnknown').value, 'true');
});
