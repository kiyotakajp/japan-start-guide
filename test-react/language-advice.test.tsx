import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { LanguageAdvice, languageAdviceSchema } from '../frontend/route/LanguageAdvice';
import type { LanguageAdviceData } from '../frontend/route/LanguageAdvice';

const required: LanguageAdviceData = { kind: 'required', disabled: false, title: 'Start with preparation', target: { title: 'Aim for N1', note: 'Confirm programme requirements' }, warning: 'Choose a school', explanation: 'Planner rule, not an eligibility approval', lead: null, details: [], detailsLabel: 'More', actions: [{ value: 'school', title: 'Choose school', primary: true, pressed: null }, { value: 'english', title: 'Consider English', primary: false, pressed: null }], status: 'School first', links: [{ title: 'Official', url: 'https://www.studyinjapan.go.jp/' }] };
async function fixture(t: TestContext) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = w.document.getElementById('root')!, root = createRoot(host), chosen: string[] = [];
  const render = async (data = required) => { await act(async () => root.render(<LanguageAdvice data={data} onChoose={action => chosen.push(action)} />)); };
  const click = async (selector: string) => { await act(async () => host.querySelector<HTMLButtonElement>(selector)!.click()); };
  t.after(() => { act(() => root.unmount()); dom.window.close(); });
  return { host, w, chosen, render, click };
}
test('mandatory advice keeps visible N1 target, described warning and explicit actions without a skip', async t => {
  const f = await fixture(t); await f.render();
  assert.equal(f.host.querySelector('[data-study-language-target]')?.closest('details'), null);
  assert.equal(f.host.querySelector('[data-language-path="skip"]'), null);
  assert.equal(f.host.querySelector('[data-language-path="school"]')?.getAttribute('aria-describedby'), 'routeLanguageRequirement');
  assert.equal(f.host.querySelector('#routeLanguageRequirement')?.getAttribute('role'), 'status');
  assert.equal(f.chosen.length, 0); await f.click('[data-language-path="english"]'); assert.deepEqual(f.chosen, ['english']);
  await f.render({ ...required, disabled: true }); await f.click('[data-language-path="school"]'); assert.deepEqual(f.chosen, ['english']);
});
test('optional advice preserves a collapsed/expanded disclosure through translations and never interprets text as markup', async t => {
  const f = await fixture(t), data: LanguageAdviceData = { ...required, kind: 'optional', warning: null, explanation: null, lead: '<img src=x onerror=alert(1)>', details: ['Extra explanation'], actions: [{ value: 'school', title: 'School', primary: true, pressed: false }, { value: 'skip', title: 'Skip', primary: false, pressed: true }] };
  await f.render(data); const details = f.host.querySelector('details')!; assert.equal(details.open, false);
  details.open = true; await f.render({ ...data, detailsLabel: '詳細' }); assert.equal(details.open, true);
  assert.equal(f.host.querySelector('img'), null); assert.ok(f.host.textContent?.includes('<img src=x'));
  await f.click('[data-language-path="skip"]'); assert.deepEqual(f.chosen, ['skip']);
  await f.render({ ...data, kind: 'hidden' }); assert.equal(f.host.children.length, 0);
});
test('blank university level can show N1 alone without creating warnings or choosing school', async t => {
  const f = await fixture(t); await f.render({ ...required, kind: 'target', actions: [], warning: null, title: null });
  assert.equal(f.host.querySelectorAll('button').length, 0); assert.equal(f.host.querySelector('h3'), null);
  assert.match(f.host.textContent ?? '', /N1/); assert.equal(f.chosen.length, 0);
});
test('advice boundary rejects unsafe source links and mandatory bypass actions', () => {
  for (const url of ['javascript:alert(1)', 'http://school.example/', 'https://user:password@school.example/']) assert.equal(languageAdviceSchema.safeParse({ ...required, links: [{ title: 'Bad', url }] }).success, false);
  assert.equal(languageAdviceSchema.safeParse({ ...required, actions: [{ value: 'skip', title: '', primary: false, pressed: false }] }).success, false);
});
