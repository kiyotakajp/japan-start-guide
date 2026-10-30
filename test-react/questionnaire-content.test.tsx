import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { QuestionnaireContent, questionnaireContentCopySchema, questionnaireContentSchema } from '../frontend/route/QuestionnaireContent';
import type { QuestionnaireContentCopy, QuestionnaireContentData, QuestionnaireContentSlots } from '../frontend/route/QuestionnaireContent';
import { questionnaireSelectNames } from '../frontend/route/QuestionnaireFields';
import type { QuestionnaireSelectName } from '../frontend/route/QuestionnaireFields';
import { optionalFields } from '../frontend/route/QuizControls';
import type { OptionalField } from '../frontend/route/QuizControls';

const copy = (): QuestionnaireContentCopy => questionnaireContentCopySchema.parse({ language: 'en',
  work: { intro: 'Work', lead: 'Compare', unknown: 'Help compare', unknownHint: 'No automatic selection', selected: 'Selected', choose: 'Choose', requirements: 'Check', terms: 'Terms', glossary: ['COE'], glossarySources: [], items: [{ id: 'company', title: 'Professional work', short: 'Your profession', blocks: [], requirements: [], sources: [] }] },
  sectors: { intro: 'Fields', unknown: 'Undecided', selected: 'Selected', reviewed: 'Reviewed', choose: 'Choose', official: 'Official', groups: [] },
});
const state = (): QuestionnaireContentData => questionnaireContentSchema.parse({ question: 'targetDate',
  choices: Object.fromEntries(questionnaireSelectNames.map(name => [name, { title: name, value: 'first', disabled: false, options: [['', 'Choose'], ['first', 'First'], ['second', 'Second']] }])),
  education: { goal: 'work', workTarget: 'company', studyTarget: 'undecided', education: 'unknown', educationBasis: '', educationWorkTarget: '' },
  optional: Object.fromEntries(optionalFields.map(name => [name, { unknown: true, disabled: false, label: 'Not known', monthsLabel: 'In {n} months' }])),
  trail: { hidden: false, disabled: false, title: 'Your answers', edit: 'Edit', unknown: 'Unknown', entries: [{ id: 'city', question: 'City?', value: 'Tokyo' }] },
});
async function fixture(t: TestContext) {
  const dom = new JSDOM('<form><input name="budget" value="0"><div id="root"></div></form>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); const { createRoot } = await import('react-dom/client');
  const form = w.document.querySelector('form')!, root = createRoot(w.document.getElementById('root')!), calls: unknown[] = [], errors: unknown[] = [];
  w.addEventListener('error', event => errors.push(event.error));
  const host = (): HTMLElement => { const node = w.document.createElement('div'); form.append(node); return node; };
  const slots: QuestionnaireContentSlots = {
    choices: Object.fromEntries(questionnaireSelectNames.map(name => [name, host()])) as Record<QuestionnaireSelectName, HTMLElement>,
    optional: Object.fromEntries(optionalFields.map(name => [name, host()])) as Record<OptionalField, HTMLElement>, education: host(), trail: host(),
  };
  const actions = { choose: (name: string, value: string) => { calls.push([name, value]); }, unknown: (name: string) => { calls.push(name); }, month: (months: number) => { calls.push(months); }, education: (action: string) => { calls.push(action); }, edit: (name: string) => { calls.push(['edit', name]); } };
  const render = (data = state(), text = copy()) => act(() => root.render(<QuestionnaireContent slots={slots} copy={text} data={data} actions={actions} />));
  t.after(() => { try { act(() => root.unmount()); assert.deepEqual(errors, []); } finally { w.close(); } });
  return { w, form, root, slots, calls, render };
}

test('content boundary requires every view group and rejects unknown questions and duplicate option IDs', () => {
  const data = state(), before = structuredClone(data); assert.deepEqual(questionnaireContentSchema.parse(data), before);
  for (const patch of [{ question: 'retired' }, { choices: {} }, { optional: {} }, { choices: { ...data.choices, age: { ...data.choices.age, options: [['a', 'A'], ['a', 'Duplicate']] } } }]) assert.equal(questionnaireContentSchema.safeParse({ ...data, ...patch }).success, false);
  assert.equal(questionnaireContentCopySchema.safeParse({ ...copy(), language: 'other' }).success, false); assert.deepEqual(data, before);
});

test('one component composes choices, work, education, optional controls and the trail without editing native answers', async t => {
  const f = await fixture(t); f.render();
  assert.equal(f.slots.choices.age.querySelectorAll('button').length, 2); assert.equal(f.slots.choices.workTarget.querySelectorAll('[data-work-option="company"]').length, 1);
  assert.equal(f.slots.optional.targetDate.querySelectorAll('[data-quiz-months]').length, 3); assert.ok(f.slots.education.childNodes.length); assert.ok(f.slots.trail.querySelector('.quiz-trail'));
  assert.equal((f.form.elements.namedItem('budget') as HTMLInputElement).value, '0'); assert.deepEqual(f.calls, []);
  act(() => f.slots.choices.age.querySelector<HTMLButtonElement>('[data-quiz-value="second"]')!.click());
  act(() => f.slots.optional.targetDate.querySelector<HTMLButtonElement>('[data-quiz-unknown]')!.click());
  act(() => f.slots.optional.targetDate.querySelector<HTMLButtonElement>('[data-quiz-months="6"]')!.click());
  assert.deepEqual(f.calls, [['age', 'second'], 'targetDate', 6]); assert.equal((f.form.elements.namedItem('budget') as HTMLInputElement).value, '0');
});

test('shared-root updates retain work inspection and native trail disclosure identity and escape text', async t => {
  const f = await fixture(t); f.render(); const card = f.slots.choices.workTarget.querySelector<HTMLDetailsElement>('[data-work-option="company"]')!, trail = f.slots.trail.querySelector<HTMLDetailsElement>('details')!;
  await act(async () => { card.open = true; card.dispatchEvent(new f.w.Event('toggle')); trail.open = true; trail.dispatchEvent(new f.w.Event('toggle')); await new Promise(setImmediate); });
  const data = state(), text = copy(); text.language = 'jp'; data.choices.age.options[1]![1] = '<img src=x onerror=alert(1)>'; f.render(data, text);
  assert.equal(f.slots.choices.workTarget.querySelector('[data-work-option="company"]'), card); assert.equal(card.open, true); assert.equal(f.slots.trail.querySelector('details'), trail); assert.equal(trail.open, true); assert.equal(f.slots.choices.age.querySelector('img'), null);
});

test('teardown clears every portal, leaves native values intact and detaches all view handlers', async t => {
  const f = await fixture(t); f.render(); const button = f.slots.choices.age.querySelector<HTMLButtonElement>('button')!;
  act(() => f.root.render(null)); button.click(); assert.deepEqual(f.calls, []);
  for (const node of [...Object.values(f.slots.choices), ...Object.values(f.slots.optional), f.slots.education, f.slots.trail]) assert.equal(node.childNodes.length, 0);
  assert.equal((f.form.elements.namedItem('budget') as HTMLInputElement).value, '0');
});
