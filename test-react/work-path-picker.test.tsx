import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { WorkPathPicker, workChoiceSchema } from '../frontend/route/WorkPathPicker';
import type { WorkChoiceData } from '../frontend/route/WorkPathPicker';
import type { Language } from '../frontend/route/languages';

const data: WorkChoiceData = {
  intro: 'Explore', lead: 'Read before choosing', unknown: 'Not sure', unknownHint: 'Decide later', selected: 'Selected', choose: 'Choose', requirements: 'Check', terms: 'Terms', glossary: ['COE'], glossarySources: [],
  items: (['company', 'ssw', 'transfer', 'hsp', 'baito'] as const).map(id => ({ id, title: id, short: `About ${id}`, blocks: (['audience', 'example', 'start', 'caution'] as const).map(key => ({ key, title: key, text: `${id}: ${key}` })), requirements: ['Verify with employer'], sources: [{ title: 'Official', url: 'https://www.mofa.go.jp/' }] })),
};
async function fixture(t: TestContext) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://guide.example', pretendToBeVisual: true });
  const w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'HTMLDetailsElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  const host = w.document.getElementById('root')!, root = createRoot(host), picked: string[] = [];
  const render = async (value: string, language: Language = 'ru', compact = false, disabled = false) => { await act(async () => root.render(<WorkPathPicker data={compact ? { ...data, items: data.items.filter(item => item.id !== 'baito') } : data} value={value} language={language} compact={compact} disabled={disabled} onChoose={id => picked.push(id)} />)); };
  t.after(() => { act(() => root.unmount()); dom.window.close(); });
  const click = async (selector: string) => { await act(async () => host.querySelector<HTMLButtonElement>(selector)!.click()); };
  return { host, w, picked, render, click };
}
test('React work-path picker never chooses through inspection or translation, and restores focus', async t => {
  const f = await fixture(t); await f.render('company');
  const ssw = f.host.querySelector<HTMLDetailsElement>('[data-work-option="ssw"]')!;
  await act(async () => { ssw.open = true; ssw.dispatchEvent(new f.w.Event('toggle')); });
  assert.deepEqual(f.picked, []);
  await act(async () => {
    const transfer = f.host.querySelector<HTMLDetailsElement>('[data-work-option="transfer"]')!;
    transfer.open = true; transfer.dispatchEvent(new f.w.Event('toggle'));
    assert.equal(f.host.querySelectorAll('.work-explorer-paths > details[open]').length, 1, 'native accordion reconciles before returning to its host');
    ssw.open = true; ssw.dispatchEvent(new f.w.Event('toggle'));
    assert.equal(transfer.open, false);
  });
  for (const lang of ['en', 'jp', 'ru'] as const) { await f.render('company', lang); assert.equal(ssw.open, true); }
  await f.click('[data-quiz-value="ssw"]'); assert.deepEqual(f.picked, ['ssw']);
  await f.render('ssw');
  await act(async () => { ssw.open = false; f.host.querySelector<HTMLButtonElement>('.work-choice-edit')!.click(); });
  assert.equal(ssw.open, true); assert.equal(f.w.document.activeElement, ssw.querySelector('summary'));
  assert.equal(f.host.querySelectorAll('.work-glossary').length, 1);
  const button = f.host.querySelector<HTMLButtonElement>('[data-quiz-value="company"]')!;
  button.focus(); await f.click('[data-quiz-value="company"]'); await f.render('company');
  assert.equal(f.w.document.activeElement, button, 'choosing after Change must not trigger another focus/scroll request');
});
test('blank and undecided answers stay distinct; disabled and compact pickers cannot silently choose', async t => {
  const f = await fixture(t); await f.render('');
  assert.equal(f.host.querySelectorAll('[aria-pressed="true"]').length, 0);
  assert.equal(f.host.querySelectorAll('.work-explorer-paths > details[open]').length, 0);
  await f.render('undecided'); assert.equal(f.host.querySelector('[data-quiz-value="undecided"]')?.getAttribute('aria-pressed'), 'true');
  await f.render('company', 'en', true, true);
  assert.equal(f.host.querySelector('[data-quiz-value="baito"]'), null);
  assert.equal(f.host.querySelector('.work-choice-summary'), null);
  await f.click('[data-quiz-value="ssw"]'); assert.deepEqual(f.picked, []);
  await f.render('company', 'en', true, false); await f.click('[data-quiz-value="ssw"]'); assert.deepEqual(f.picked, ['ssw']);
});
test('the legacy data boundary rejects non-HTTPS links and React renders titles as plain text', async t => {
  assert.equal(workChoiceSchema.safeParse({ ...data, glossarySources: [{ title: 'Bad', url: 'javascript:alert(1)' }] }).success, false);
  const f = await fixture(t); const first = data.items[0]!; const old = first.title;
  try { first.title = '<img src=x onerror=alert(1)>'; await f.render('company'); assert.equal(f.host.querySelector('img'), null); assert.ok(f.host.textContent?.includes(first.title)); }
  finally { first.title = old; }
});
