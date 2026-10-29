import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { JSDOM } from 'jsdom';
import { AnswerChoices, AnswerTrail, OptionalAnswerControl, answerTrailSchema, basicChoiceNames, isBasicChoice, monthShortcut, optionalControlSchema } from '../frontend/route/QuizControls';
import type { AnswerTrailData, OptionalControlData } from '../frontend/route/QuizControls';

async function fixture(t: TestContext) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'HTMLDetailsElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = w.document.getElementById('root')!, root = createRoot(host);
  const render = async (node: ReactNode) => { await act(async () => root.render(node)); };
  const click = async (selector: string) => { await act(async () => host.querySelector<HTMLButtonElement>(selector)!.click()); };
  t.after(() => { act(() => root.unmount()); dom.window.close(); });
  return { host, w, render, click };
}
test('all ordinary answer groups render explicit text-safe choices without selecting or writing on mount', async t => {
  const f = await fixture(t), picked: string[] = [];
  for (const name of basicChoiceNames) {
    assert.equal(isBasicChoice(name), true);
    await f.render(<AnswerChoices name={name} value="" options={[["", 'Placeholder'], ['unknown', '<img src=x onerror=alert(1)>'], ['yes', 'Yes']]} disabled={false} onChoose={value => picked.push(value)} />);
    assert.equal(f.host.querySelectorAll('button').length, 2); assert.equal(f.host.querySelector('img'), null);
    assert.equal(f.host.querySelectorAll('[aria-pressed="true"]').length, 0);
  }
  assert.equal(picked.length, 0); assert.equal(isBasicChoice('workTarget'), false); assert.equal(isBasicChoice('workSector'), false);
  await f.click('[data-quiz-value="unknown"]'); assert.deepEqual(picked, ['unknown']);
  await f.render(<AnswerChoices name="city" value="unknown" options={[["unknown", 'Undecided'], ['yes', 'Yes']]} disabled onChoose={value => picked.push(value)} />);
  assert.equal(f.host.querySelector('[aria-pressed="true"]')?.getAttribute('data-quiz-value'), 'unknown');
  await f.click('[data-quiz-value="yes"]'); assert.deepEqual(picked, ['unknown']);
});
test('retired generic education remains visible only for a saved legacy answer', async t => {
  const f = await fixture(t), options = [['school', 'Legacy school'], ['school12', '12 years']] as const;
  await f.render(<AnswerChoices name="education" value="" options={options} disabled={false} onChoose={() => assert.fail('no automatic answer')} />);
  assert.equal(f.host.querySelector('[data-quiz-value="school"]'), null);
  await f.render(<AnswerChoices name="education" value="school" options={options} disabled={false} onChoose={() => {}} />);
  assert.equal(f.host.querySelector('[data-quiz-value="school"]')?.getAttribute('aria-pressed'), 'true');
});
test('optional controls distinguish unknown from a chosen value and keep shortcuts explicit and disabled-safe', async t => {
  const f = await fixture(t); let skipped = 0; const months: number[] = [];
  const data: OptionalControlData = { field: 'targetDate', visible: true, disabled: false, unknown: true, label: 'Unknown', monthsLabel: 'In {n} months' };
  const render = (patch: Partial<OptionalControlData> = {}) => f.render(<OptionalAnswerControl data={{ ...data, ...patch }} onUnknown={() => skipped++} onMonth={value => months.push(value)} />);
  await render(); assert.equal(skipped, 0); assert.deepEqual(months, []);
  assert.equal(f.host.querySelector('[data-quiz-unknown]')?.getAttribute('aria-pressed'), 'true');
  await f.click('[data-quiz-months="6"]'); assert.deepEqual(months, [6]);
  await f.click('[data-quiz-unknown]'); assert.equal(skipped, 1);
  await render({ disabled: true }); await f.click('[data-quiz-months="12"]'); await f.click('[data-quiz-unknown]');
  assert.deepEqual(months, [6]); assert.equal(skipped, 1);
  await render({ field: 'budget', unknown: false, visible: false });
  assert.equal(f.host.querySelector('.quiz-shortcuts'), null); assert.equal(f.host.querySelector<HTMLButtonElement>('.quiz-skip')?.hidden, true);
  assert.equal(f.host.querySelector('.quiz-skip')?.getAttribute('aria-pressed'), 'false');
});
test('calendar shortcuts handle year boundaries and leap days without changing the input date', () => {
  const now = new Date(2027, 11, 31, 23, 59), timestamp = now.getTime();
  assert.equal(monthShortcut(now, 6), '2028-06'); assert.equal(monthShortcut(now, 12), '2028-12'); assert.equal(monthShortcut(now, 24), '2029-12');
  assert.equal(monthShortcut(new Date(2028, 1, 29), 12), '2029-02'); assert.equal(now.getTime(), timestamp);
  for (const offset of [0, -6, 7, 6.5, Infinity, NaN]) assert.equal(monthShortcut(now, offset), null);
  assert.equal(monthShortcut(new Date(NaN), 6), null); assert.equal(monthShortcut(new Date(2099, 11, 1), 6), null);
});
test('answer trail preserves inspection on translation, escapes values and closes before returning to a question', async t => {
  const f = await fixture(t), edits: string[] = [];
  const data: AnswerTrailData = { hidden: false, disabled: false, title: 'Your answers', edit: 'Edit', unknown: 'Unknown', entries: [{ id: 'city', question: 'City?', value: '<img src=x>' }, { id: 'targetDate', question: 'When?', value: '' }] };
  const render = (patch: Partial<AnswerTrailData> = {}) => f.render(<AnswerTrail data={{ ...data, ...patch }} onEdit={id => edits.push(id)} />);
  await render(); const trail = f.host.querySelector('details')!;
  await act(async () => { trail.open = true; trail.dispatchEvent(new f.w.Event('toggle')); });
  await render({ title: '回答内容' }); assert.equal(trail.open, true); assert.equal(f.host.querySelector('img'), null);
  assert.equal(f.host.querySelector('[data-quiz-edit="targetDate"] strong')?.textContent, 'Unknown');
  await f.click('[data-quiz-edit="city"]'); assert.deepEqual(edits, ['city']); assert.equal(trail.open, false);
  await render({ disabled: true }); await f.click('[data-quiz-edit="city"]'); assert.deepEqual(edits, ['city']);
  await render({ hidden: true }); assert.equal(trail.hidden, true);
});
test('trail closes even when a click precedes the pending native open notification', async t => {
  const f = await fixture(t); let edits = 0;
  await f.render(<AnswerTrail data={{ hidden: false, disabled: false, title: 'Answers', edit: 'Edit', unknown: 'Unknown', entries: [{ id: 'goal', question: 'Goal', value: 'Travel' }] }} onEdit={() => edits++} />);
  await act(async () => { f.host.querySelector('details')!.open = true; f.host.querySelector<HTMLButtonElement>('button')!.click(); });
  assert.equal(f.host.querySelector('details')?.open, false); assert.equal(edits, 1);
});
test('typed boundaries reject retired question IDs and unsupported optional controls', () => {
  assert.equal(answerTrailSchema.safeParse({ hidden: false, disabled: false, title: '', edit: '', unknown: '', entries: [{ id: 'retired', question: '', value: '' }] }).success, false);
  assert.equal(optionalControlSchema.safeParse({ field: 'city', visible: true, disabled: false, unknown: false, label: '', monthsLabel: '' }).success, false);
});
