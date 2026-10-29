import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { JSDOM } from 'jsdom';
import { QuizProgress, QuizHeading, QuizActions, quizFrameSchema } from '../frontend/route/QuizFrame';
import type { QuizFrameData } from '../frontend/route/QuizFrame';
import { questionIds } from '../frontend/route/questionnaire';

const data = (): QuizFrameData => ({ question: 'workTarget', position: 2, total: 10, title: 'Which work path?', hint: 'Inspect before choosing', goal: 'Work', disabled: false,
  copy: { question: 'Question', of: 'of', back: 'Back', next: 'Continue', build: 'Find my starting point', resume: 'Answers stay in this browser' } });
async function fixture(t: TestContext) {
  const dom = new JSDOM('<main id="root"></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); const host = w.document.getElementById('root')!, root = createRoot(host);
  t.after(() => { act(() => root.unmount()); w.close(); });
  return { host, w, render: async (node: ReactNode) => { await act(async () => root.render(node)); }, click: async (id: string) => { await act(async () => host.querySelector<HTMLButtonElement>(id)!.click()); } };
}

test('frame boundary rejects invalid snapshots without inventing a current question', () => {
  const value = data(); assert.deepEqual(quizFrameSchema.parse(value), value);
  for (const patch of [{ question: 'removed' }, { position: 0 }, { position: 11 }, { position: 1.5 }, { total: 0 }, { total: 19 }, { position: NaN }, { disabled: 'false' }, { copy: {} }]) assert.equal(quizFrameSchema.safeParse({ ...value, ...patch }).success, false);
  assert.equal(quizFrameSchema.safeParse({ ...value, position: 18, total: 18 }).success, true);
});

test('progress uses the navigation snapshot for every question and CSP-safe attributes, with one decorative work percentage', async t => {
  const f = await fixture(t), value = data(), before = structuredClone(value);
  for (const [index, question] of questionIds.entries()) {
    const current = { ...value, question, position: index + 1, total: questionIds.length }; await f.render(<QuizProgress data={current} />);
    const bar = f.host.querySelector('[role="progressbar"]')!;
    assert.equal(bar.getAttribute('aria-valuemin'), '1'); assert.equal(bar.getAttribute('aria-valuenow'), String(index + 1)); assert.equal(bar.getAttribute('aria-valuemax'), '18');
    assert.equal(bar.getAttribute('aria-labelledby'), 'routeProgressText'); assert.equal(f.host.querySelector('#routeProgressText')!.textContent, `Question ${index + 1} of 18`);
    assert.equal(f.host.querySelector<HTMLElement>('#routeProgressBar')!.dataset.quizTotal, '18'); assert.equal(f.host.querySelector<HTMLElement>('#routeProgressBar')!.dataset.step, String(index + 1));
    assert.equal(f.host.querySelector('#routeProgressName')!.textContent, question === 'goal' ? '' : 'Work');
    const percent = f.host.querySelector<HTMLElement>('.work-progress-percent')!; assert.equal(percent.hidden, question !== 'workTarget'); assert.equal(percent.getAttribute('aria-hidden'), 'true');
    assert.equal(f.host.querySelector('[style]'), null);
  }
  await f.render(<QuizProgress data={value} />); assert.equal(f.host.querySelector('.work-progress-percent')!.textContent, '20%'); assert.deepEqual(value, before);
});

test('question headings preserve the native focus target while changing text, ordinal and hint reference', async t => {
  const f = await fixture(t), value = data(); await f.render(<QuizHeading data={value} />);
  const heading = f.host.querySelector<HTMLHeadingElement>('h2')!; heading.focus(); assert.equal(f.w.document.activeElement, heading);
  assert.equal(heading.id, 'quiz-question-workTarget'); assert.equal(heading.tabIndex, -1); assert.equal(f.host.querySelector('p')!.id, 'quiz-hint-workTarget');
  assert.equal(f.host.querySelector('span')!.textContent, '02'); assert.equal(f.host.querySelector('span')!.getAttribute('aria-hidden'), 'true');
  await f.render(<QuizHeading data={{ ...value, question: 'budget', position: 9, title: '<img src=x onerror=alert(1)>', hint: '<script>bad()</script>' }} />);
  assert.equal(f.host.querySelector('h2'), heading); assert.equal(f.w.document.activeElement, heading); assert.equal(heading.id, 'quiz-question-budget');
  assert.equal(f.host.querySelector('p')!.id, 'quiz-hint-budget'); assert.equal(f.host.querySelector('img,script,[data-route-copy]'), null); assert.equal(heading.textContent, '<img src=x onerror=alert(1)>');
});

test('back, continue and final build actions are explicit and retain the same native buttons across updates', async t => {
  const f = await fixture(t), calls: string[] = [], value = data(), actions = { onNext: () => { calls.push('next'); }, onBack: () => { calls.push('back'); } };
  await f.render(<QuizActions data={{ ...value, question: 'goal', position: 1 }} {...actions} />); assert.deepEqual(calls, []);
  const next = f.host.querySelector<HTMLButtonElement>('#routeNext')!, back = f.host.querySelector<HTMLButtonElement>('#routeBack')!;
  assert.equal(next.type, 'button'); assert.equal(back.type, 'button'); assert.equal(back.hidden, true); await f.click('#routeBack'); assert.deepEqual(calls, []);
  await f.click('#routeNext'); assert.deepEqual(calls, ['next']);
  await f.render(<QuizActions data={value} {...actions} />); assert.equal(f.host.querySelector('#routeNext'), next); assert.equal(back.hidden, false); await f.click('#routeBack');
  await f.render(<QuizActions data={{ ...value, question: 'companions', position: 10 }} {...actions} />); assert.equal(next.textContent, value.copy.build); await f.click('#routeNext'); assert.deepEqual(calls, ['next', 'back', 'next']);
});

test('disabled snapshots and inherited native fieldsets cannot invoke questionnaire actions', async t => {
  const f = await fixture(t), value = data(), actions = { onNext: () => assert.fail('Locked next'), onBack: () => assert.fail('Locked back') };
  await f.render(<QuizActions data={{ ...value, disabled: true }} {...actions} />); assert.equal(f.host.querySelector<HTMLButtonElement>('#routeNext')!.disabled, true); await f.click('#routeNext'); await f.click('#routeBack');
  await f.render(<fieldset disabled><QuizActions data={value} {...actions} /></fieldset>); await f.click('#routeNext'); await f.click('#routeBack');
});
