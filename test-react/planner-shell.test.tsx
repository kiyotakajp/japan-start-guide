import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { JSDOM } from 'jsdom';
import { PlannerIntroduction, PlannerStartup, PlannerError, plannerShellSchema, plannerShellCopy } from '../frontend/route/PlannerShell';
import type { PlannerShellData } from '../frontend/route/PlannerShell';

const data = (): PlannerShellData => ({ language: 'en', intro: { eyebrow: 'YOUR PATH', title: 'Your first step towards Japan', text: 'Answer a few questions', privacy: 'Only save to an account when requested' }, validation: 'Check the required fields', login: 'Sign in', failed: 'Read failed' });
async function fixture(t: TestContext) {
  const dom = new JSDOM('<main id="root"></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); const host = w.document.getElementById('root')!, root = createRoot(host);
  t.after(() => { act(() => root.unmount()); w.close(); }); return { host, w, render: async (content: ReactNode) => { await act(async () => root.render(content)); } };
}

test('planner shell copy is validated and the introduction retains its layout with text-safe content', async t => {
  const f = await fixture(t), value = data(); assert.deepEqual(plannerShellSchema.parse(value), value); assert.equal(plannerShellSchema.safeParse({ ...value, language: 'ja' }).success, false); assert.equal(plannerShellSchema.safeParse({ ...value, intro: {} }).success, false);
  await f.render(<PlannerIntroduction data={{ ...value, intro: { ...value.intro, title: '<img src=x onerror=alert(1)>', text: '<script>bad()</script>' } }} />);
  assert.equal(f.host.querySelector('h1')!.textContent, '<img src=x onerror=alert(1)>'); assert.equal(f.host.querySelector('.ui-eyebrow')!.textContent, 'YOUR PATH'); assert.equal(f.host.querySelector('.route-privacy')!.textContent, value.intro.privacy); assert.equal(f.host.querySelector('img,script,[data-route-copy],[data-i18n]'), null);
});

test('startup inspection or localization never continues automatically and retains native button focus', async t => {
  const f = await fixture(t); let continued = 0; const onContinue = () => { continued++; };
  await f.render(<PlannerStartup language="en" pending={true} onContinue={onContinue} />); const button = f.host.querySelector<HTMLButtonElement>('button')!; button.focus(); assert.equal(continued, 0);
  assert.equal(f.host.querySelector('[role=status]')!.textContent, plannerShellCopy.en.saved); await f.render(<PlannerStartup language="jp" pending={true} onContinue={onContinue} />);
  assert.equal(f.host.querySelector('button'), button); assert.equal(f.w.document.activeElement, button); assert.equal(button.textContent, plannerShellCopy.jp.local); assert.equal(continued, 0);
  await act(async () => button.click()); assert.equal(continued, 1); await f.render(<PlannerStartup language="en" pending={false} onContinue={onContinue} />); assert.equal(button.hidden, true); await act(async () => button.click()); assert.equal(continued, 1);
});

test('all startup states are localized without adding answers, links or form controls', async t => {
  const f = await fixture(t);
  for (const language of ['ru', 'en', 'jp'] as const) for (const pending of [false, true]) {
    await f.render(<PlannerStartup language={language} pending={pending} onContinue={() => assert.fail('No automatic continuation')} />);
    assert.equal(f.host.querySelector('[data-route-startup-status]')!.textContent, pending ? plannerShellCopy[language].saved : plannerShellCopy[language].loading); assert.equal(f.host.querySelector('input,select,a'), null);
    if (language !== 'ru') assert.doesNotMatch(f.host.textContent!, /[А-Яа-яЁё]/);
  }
});

test('error kinds have explicit copy and a fixed local account link; arbitrary text is never HTML', async t => {
  const f = await fixture(t), value = data(); await f.render(<PlannerError data={value} notice={null} />); assert.equal(f.host.childElementCount, 0);
  for (const kind of ['validation', 'failed'] as const) { await f.render(<PlannerError data={value} notice={{ kind }} />); assert.equal(f.host.textContent, value[kind]); }
  await f.render(<PlannerError data={{ ...value, language: 'jp' }} notice={{ kind: 'timeout' }} />); assert.equal(f.host.textContent, plannerShellCopy.jp.timeout);
  await f.render(<PlannerError data={value} notice={{ kind: 'login' }} />); assert.equal(f.host.querySelector('a')!.getAttribute('href'), 'account.html#saved');
  await f.render(<PlannerError data={value} notice={{ kind: 'text', text: '<script>bad()</script>' }} />); assert.equal(f.host.textContent, '<script>bad()</script>'); assert.equal(f.host.querySelector('script,a'), null);
});
