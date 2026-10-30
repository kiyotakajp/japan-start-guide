import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { resultShellSchema } from '../frontend/route/ResultShell';
import { bindResultShell, resultShellFor } from '../frontend/route/result-shell-binding';
import { resultIntroductionSchema } from '../frontend/route/ResultIntroduction';
import { saveControlsSchema } from '../frontend/route/SaveControls';
import { createSaveFeedback } from '../frontend/route/save-feedback';
import type { SaveFeedback } from '../frontend/route/save-feedback';

const intro = () => resultIntroductionSchema.parse({ language: 'en', copy: { resultKicker: 'Route', scoreLabel: 'Ready', scoreHint: 'Estimate', why: 'Why', nextActions: 'Next', source: 'Source' },
  recommendation: { title: 'Plan', summary: 'Keep dates', reasons: ['Reason'], actions: [['Study', 'move.html#study']] },
  facts: Object.fromEntries(['date', 'city', 'budget', 'context'].map(key => [key, { label: key, value: key === 'budget' ? '0 ¥' : key }])), source: ['Official', 'https://www.studyinjapan.go.jp/en/'] });
const save = () => saveControlsSchema.parse({ language: 'en', copy: { saveAccount: 'Save', restart: 'Reset', login: 'Login', localSaved: 'Local', saving: 'Saving', saveFailed: 'Failed', accountSaved: 'Saved' }, success: { career: 'Career', work: 'Work', travel: 'Trip' } });
async function fixture(t: TestContext, withIntro = true) {
  const dom = new JSDOM('<main><section></section></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import('react-dom/client'), container = w.document.querySelector('section')!;
  const roots = new Map<HTMLElement, ReturnType<typeof createRoot>>(), cleanup = new Map<HTMLElement, () => void>(), errors: unknown[] = [], calls: string[] = [];
  w.addEventListener('error', event => errors.push(event.error));
  const value = intro(), before = structuredClone(value), feedback = createSaveFeedback(); feedback.reset('study');
  let subscriptions = 0;
  const tracked: SaveFeedback = { ...feedback, subscribe(listener) { subscriptions++; const unsubscribe = feedback.subscribe(listener); return () => { subscriptions--; unsubscribe(); }; } };
  const ports = { render(host: HTMLElement, node: React.ReactNode) { let root = roots.get(host); if (!root) { root = createRoot(host); roots.set(host, root); } root.render(node); }, cleanup(host: HTMLElement, retire: () => void) { cleanup.set(host, retire); } };
  let binding!: ReturnType<typeof bindResultShell>;
  act(() => { binding = bindResultShell(container, withIntro ? value : null, ports); });
  const attach = (actions = { onSave: () => { calls.push('save'); feedback.begin(); }, onRestart: () => { calls.push('reset'); } }) => act(() => { binding.attachSave(tracked, save(), actions); });
  const retire = () => act(() => { for (const [host, root] of roots) { cleanup.get(host)?.(); root.unmount(); } roots.clear(); cleanup.clear(); });
  t.after(() => { retire(); assert.deepEqual(errors, []); w.close(); });
  return { w, container, roots, binding, feedback, tracked, value, before, calls, attach, retire, subscriptions: () => subscriptions };
}
test('combined shell validates both packets and rejects mixed-language or incomplete cohorts before mounting', () => {
  const packet = { introduction: intro(), save: save() }; assert.deepEqual(resultShellSchema.parse(packet), packet);
  for (const value of [{ ...packet, save: {} }, { ...packet, introduction: {} }, { ...packet, save: { ...packet.save, language: 'jp' } }]) assert.equal(resultShellSchema.safeParse(value).success, false);
});
test('one root composes all five portals; fact updates preserve native focus, folded hosts and print siblings', async t => {
  const f = await fixture(t); f.attach(); assert.equal(f.roots.size, 1); assert.equal(f.subscriptions(), 1);
  assert.equal(f.container.querySelectorAll('[data-result-introduction-root]').length, 4);
  const facts = f.container.querySelector<HTMLElement>('.route-facts')!, details = f.w.document.createElement('details'); facts.before(details); details.append(facts); details.open = true;
  const button = f.container.querySelector<HTMLButtonElement>('[data-save-route]')!, tools = f.w.document.createElement('button'); tools.textContent = 'Print'; button.closest('.route-result-actions')!.append(tools); button.focus();
  act(() => { assert.equal(f.binding.updateFacts({ city: 'Osaka', budget: '123 ¥' }), true); });
  assert.equal(f.w.document.activeElement, button); assert.equal(details.open, true); assert.equal(f.container.querySelector('.route-facts'), facts); assert.equal(tools.isConnected, true);
  assert.equal(f.container.querySelector('[data-result-fact="city"] strong')?.textContent, 'Osaka'); assert.deepEqual(f.value, f.before);
  assert.equal(f.roots.size, 1); assert.equal(f.container.querySelectorAll('.visitor-price').length, 1);
});
test('repeat save attachment reuses the toolbar and one subscription, dispatching only the latest actions', async t => {
  const f = await fixture(t, false); f.attach(); const host = f.container.querySelector('[data-save-controls-root]'), button = f.container.querySelector<HTMLButtonElement>('[data-save-route]')!;
  f.attach({ onSave: () => { f.calls.push('latest'); f.feedback.begin(); }, onRestart: () => { f.calls.push('latest reset'); } });
  assert.equal(f.container.querySelector('[data-save-controls-root]'), host); assert.equal(f.container.querySelector('[data-save-route]'), button); assert.equal(f.subscriptions(), 1);
  act(() => { button.click(); button.click(); }); assert.deepEqual(f.calls, ['latest']);
  act(() => { f.feedback.finish('saved', 'study'); }); assert.equal(button.disabled, true);
  assert.equal(f.binding.saving()?.feedback, f.tracked); assert.equal(f.roots.size, 1);
});
test('fact patches are atomic and escaped; active locks block actions without breaking global flow proxies', async t => {
  const f = await fixture(t); f.attach(); const before = f.container.innerHTML;
  assert.throws(() => f.binding.updateFacts({ city: 'Changed', extra: 'bad' } as never)); assert.equal(f.container.innerHTML, before);
  act(() => { f.binding.updateFacts({ city: '<img src=x onerror=alert(1)>' }); }); assert.equal(f.container.querySelector('img'), null);
  const toolbar = f.container.querySelector<HTMLElement>('.route-result-actions')!, reset = f.container.querySelector<HTMLButtonElement>('[data-restart-route]')!;
  toolbar.classList.add('flow-off'); act(() => reset.click()); assert.deepEqual(f.calls, ['reset']);
  toolbar.hidden = true; act(() => reset.click()); assert.deepEqual(f.calls, ['reset', 'reset']);
  f.container.setAttribute('inert', ''); act(() => reset.click()); assert.deepEqual(f.calls, ['reset', 'reset']); f.container.removeAttribute('inert');
  act(() => { f.feedback.begin(); reset.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); }); assert.deepEqual(f.calls, ['reset', 'reset']);
});
test('retirement unsubscribes the cohort, clears every portal and invalidates stale controllers and actions', async t => {
  const f = await fixture(t); f.attach(); const old = f.container.querySelector<HTMLButtonElement>('[data-save-route]')!, facts = f.container.querySelector('.route-facts')!;
  f.retire(); assert.equal(f.subscriptions(), 0); assert.equal(facts.childNodes.length, 0); assert.equal(resultShellFor(f.container), null);
  act(() => { old.click(); f.feedback.begin(); f.feedback.finish('partial'); });
  assert.equal(f.binding.updateFacts({ city: 'Late' }), false); assert.equal(f.binding.attachSave(f.tracked, save(), { onSave() {}, onRestart() {} }), null); assert.equal(f.binding.saving(), null);
  assert.deepEqual(f.calls, []); assert.equal(f.roots.size, 0); assert.equal(f.container.querySelector('[data-save-route]'), null);
});

test('study options join the same root and subscription, validate atomically and preserve their host while switching modes', async t => {
  const f = await fixture(t); f.attach(); let editable = true;
  const actions = { editable: () => editable, onChoose: (value: string) => { f.calls.push(value); }, onJapanese: () => { f.calls.push('japanese'); } };
  act(() => { f.binding.studyOptions({ kind: 'choice', language: 'en' }, actions); });
  const host = f.container.querySelector<HTMLElement>('[data-result-study-options]')!, button = host.querySelector<HTMLButtonElement>('button')!, before = host.innerHTML;
  assert.equal(f.roots.size, 1); assert.equal(f.subscriptions(), 1); assert.throws(() => f.binding.studyOptions({ kind: 'choice', language: 'jp' }, actions)); assert.equal(host.innerHTML, before);
  editable = false; act(() => button.click()); assert.deepEqual(f.calls, []); editable = true;
  act(() => button.click()); assert.deepEqual(f.calls, ['college']);
  act(() => { f.feedback.begin(); button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); }); assert.deepEqual(f.calls, ['college']); assert.equal(button.disabled, true);
  act(() => { f.feedback.finish('failed'); });
  act(() => { f.binding.studyOptions({ kind: 'english', language: 'en', answers: { goal: 'study', studyTeaching: 'both', city: 'any' }, catalogue: [], schoolNames: {} }, actions); });
  assert.equal(f.container.querySelector('[data-result-study-options]'), host); assert.equal(host.hasAttribute('data-study-choice'), false); assert.equal(host.hasAttribute('data-language-programmes'), true);
  act(() => button.click()); assert.deepEqual(f.calls, ['college']);
  act(() => host.querySelector<HTMLButtonElement>('button')!.click()); assert.deepEqual(f.calls, ['college','japanese']);
  act(() => { f.binding.studyOptions({ kind: 'none' }, actions); }); assert.equal(host.isConnected, false); assert.equal(host.childNodes.length, 0); assert.equal(f.roots.size, 1);
});
test('study actions reject hidden, inert, inherited-disabled and retired targets, and retire with the result cohort', async t => {
  const f = await fixture(t); f.attach();
  const actions = { editable: () => true, onChoose: (value: string) => { f.calls.push(value); }, onJapanese() {} };
  act(() => { f.binding.studyOptions({ kind: 'choice', language: 'en' }, actions); });
  const host = f.container.querySelector<HTMLElement>('[data-study-choice]')!, button = host.querySelector<HTMLButtonElement>('button')!, fieldset = f.w.document.createElement('fieldset');
  f.container.before(fieldset); fieldset.append(f.container);
  for (const attr of ['hidden','inert']) { host.setAttribute(attr, ''); act(() => button.click()); host.removeAttribute(attr); }
  fieldset.disabled = true; act(() => button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true }))); fieldset.disabled = false; assert.deepEqual(f.calls, []);
  f.retire(); act(() => button.click()); assert.equal(host.childNodes.length, 0);
  assert.equal(f.binding.studyOptions(null, actions), false); assert.deepEqual(f.calls, []);
});
