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
import { resultCatalogueFor } from '../frontend/route/result-catalogue-binding';

const catalogueData = () => ({ language: 'en', city: 'kyoto', anyCity: 'Any', workTitle: 'Work', canChoose: true, navigation: { path: 'language', teaching: 'japanese', city: 'kyoto' },
  copy: Object.fromEntries(['title','alternative','note','none','work','move','open','city','otherCity','interest','days','long','fitsBudget','overBudget','unknown','travelCost','schoolCost','language','university','college'].map(key => [key, key])),
  selection: { mode: 'study', alternatives: false, items: [{ kind: 'school', id: 'language-10', title: 'Kyoto', type: 'language', schoolName: 'School', campusCity: 'Kyoto', cityText: 'Kyoto', hasFees: false, city: true, budget: null, range: null, href: 'move.html#study' }] } });

const adviceData = () => ({ kind: 'optional', disabled: false, title: 'Language preparation', target: null, warning: null, explanation: null, lead: 'Choose explicitly', details: ['More information'], detailsLabel: 'Details', actions: [{ value: 'school', title: 'School', primary: true, pressed: false }], status: null, links: [{ title: 'Official', url: 'https://school.example/' }] });
const workData = () => ({ kind: 'work', language: 'en', city: '', value: { field: 'software', specialty: 'any' }, profile: { japanese: 'n5' }, rents: [], disabled: false });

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

test('preparation advice joins the result root, keeps folded disclosures and rejects malformed updates atomically', async t => {
  const f = await fixture(t); f.attach(); let allowed = true;
  const actions = { editable: () => allowed, onChoose: (value: string) => { f.calls.push(value); } };
  act(() => { f.binding.preparationAdvice({ language: 'en', advice: adviceData() }, actions); });
  const host = f.container.querySelector<HTMLElement>('[data-result-language-advice]')!, button = host.querySelector<HTMLButtonElement>('button')!, details = host.querySelector('details')!;
  details.open = true; const folded = f.w.document.createElement('details'); host.before(folded); folded.append(host); folded.className = 'flow-details flow-off';
  const before = host.innerHTML; assert.throws(() => f.binding.preparationAdvice({ language: 'jp', advice: adviceData() }, actions)); assert.equal(host.innerHTML, before);
  assert.throws(() => f.binding.preparationAdvice({ language: 'en', advice: {} }, actions)); assert.equal(host.innerHTML, before);
  act(() => { f.feedback.begin(); button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); }); assert.deepEqual(f.calls, []); assert.equal(button.disabled, true);
  act(() => { f.feedback.finish('failed'); }); assert.equal(details.open, true); assert.equal(host.querySelector('details'), details);
  allowed = false; act(() => button.click()); assert.deepEqual(f.calls, []); allowed = true;
  host.setAttribute('inert', ''); act(() => button.click()); host.removeAttribute('inert'); assert.deepEqual(f.calls, []);
  act(() => button.click()); assert.deepEqual(f.calls, ['school']); assert.equal(f.roots.size, 1); assert.equal(f.subscriptions(), 1);
  act(() => { f.binding.preparationAdvice({ language: 'en', advice: { ...adviceData(), kind: 'hidden' } }, actions); }); assert.equal(host.hidden, true); assert.equal(host.childNodes.length, 0);
});

test('work preparation keeps one picker, comparison state, native details and focus across save and fact refreshes', async t => {
  const f = await fixture(t); f.attach();
  const actions = { editable: () => true, onChange: () => { f.calls.push('field'); }, onPick: (region: { id: string }) => { f.calls.push(region.id); } };
  act(() => { f.binding.workPreparation(workData(), actions); });
  const host = f.container.querySelector<HTMLDetailsElement>('[data-result-work-preparation]')!; host.open = true; host.classList.remove('flow-off');
  const checks = host.querySelectorAll<HTMLInputElement>('.wr-compare input'); act(() => { checks[0]!.click(); checks[1]!.click(); }); assert.equal(host.querySelectorAll('.wr-comparison .wr-card').length, 2);
  const button = host.querySelector<HTMLButtonElement>('[data-work-pick]')!, field = host.querySelector<HTMLButtonElement>('[data-work-field="engineering"]')!; button.focus();
  const before = host.innerHTML; assert.throws(() => f.binding.workPreparation({ ...workData(), rents: [{ city: 'Tokyo' }] }, actions)); assert.throws(() => f.binding.workPreparation({ ...workData(), language: 'jp' }, actions)); assert.equal(host.innerHTML, before);
  act(() => { f.feedback.begin(); });
  act(() => { field.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); }); assert.deepEqual(f.calls, []);
  act(() => { f.feedback.finish('failed'); f.binding.updateFacts({ budget: 'Unknown' }); f.binding.workPreparation(workData(), actions); });
  assert.equal(host.open, true); assert.equal(host.classList.contains('flow-off'), false); assert.equal(f.container.querySelector('[data-result-work-preparation]'), host); assert.equal(host.querySelector('[data-work-pick]'), button); assert.equal(f.w.document.activeElement, button);
  assert.equal(host.querySelectorAll('.wr-comparison .wr-card').length, 2); assert.equal(f.roots.size, 1); assert.equal(f.subscriptions(), 1);
  act(() => button.click()); assert.equal(f.calls.length, 1);
  act(() => { f.binding.workPreparation({ kind: 'none' }, actions); }); assert.equal(host.childNodes.length, 0); assert.equal(host.isConnected, false); act(() => button.click()); assert.equal(f.calls.length, 1);
});

test('all preparation portals retire together and detached or inherited-disabled targets have no write authority', async t => {
  const f = await fixture(t); f.attach();
  const actions = { editable: () => true, onChoose: () => { f.calls.push('advice'); }, onChange: () => { f.calls.push('field'); }, onPick: () => { f.calls.push('city'); } };
  act(() => { f.binding.preparationAdvice({ language: 'en', advice: adviceData() }, actions); f.binding.workPreparation(workData(), actions); });
  const advice = f.container.querySelector<HTMLElement>('[data-result-language-advice]')!, work = f.container.querySelector<HTMLElement>('[data-result-work-preparation]')!, button = advice.querySelector<HTMLButtonElement>('button')!, pick = work.querySelector<HTMLButtonElement>('[data-work-pick]')!;
  const fieldset = f.w.document.createElement('fieldset'); f.container.before(fieldset); fieldset.append(f.container); fieldset.disabled = true;
  act(() => { button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); pick.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); }); fieldset.disabled = false; assert.deepEqual(f.calls, []);
  work.remove(); act(() => pick.click()); assert.deepEqual(f.calls, []); f.container.append(work);
  f.retire(); assert.equal(advice.childNodes.length, 0); assert.equal(work.childNodes.length, 0); assert.equal(f.subscriptions(), 0);
  act(() => { button.click(); pick.click(); }); assert.deepEqual(f.calls, []);
  assert.equal(f.binding.preparationAdvice(null, actions), false); assert.equal(f.binding.workPreparation(null, actions), false);
});

test('catalogue shares the result root, registry and feedback while keeping inspected details and focus', async t => {
  const f = await fixture(t); f.attach(); const actions = { busy: () => false, onChoose: (id: string) => { f.calls.push(id); } };
  act(() => { f.binding.catalogue(catalogueData(), actions); });
  const host = f.container.querySelector<HTMLElement>('[data-result-catalog-root]')!, controller = resultCatalogueFor(host)!;
  act(() => { controller.fold('More'); controller.view({ schoolLayout: true }); controller.comparison({ selected: [], available: ['language-10'], label: 'Compare' }, () => { f.calls.push('compare'); }); });
  const details = host.querySelector('details')!, button = host.querySelector<HTMLButtonElement>('[data-study-school]')!, checkbox = host.querySelector<HTMLInputElement>('[data-compare-school]')!; details.open = true; button.focus();
  act(() => { f.feedback.begin(); }); assert.equal(button.disabled, true); assert.equal(checkbox.disabled, true);
  act(() => { button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); checkbox.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true })); }); assert.deepEqual(f.calls, []);
  act(() => { f.feedback.finish('failed'); f.binding.updateFacts({ city: 'Kyoto' }); });
  assert.equal(host.querySelector('details'), details); assert.equal(details.open, true); assert.equal(f.w.document.activeElement, button); assert.equal(f.roots.size, 1); assert.equal(f.subscriptions(), 1);
  act(() => button.click()); assert.deepEqual(f.calls, ['language-10']);
  f.retire(); assert.equal(host.childNodes.length, 0); assert.equal(resultCatalogueFor(host), null); assert.equal(controller.view(null), false); assert.equal(f.binding.catalogue(null), false);
});

test('catalogue replacement is atomic, removes old portals and keeps compatibility handles retired across cities', async t => {
  const f = await fixture(t); f.attach(); const actions = { busy: () => false, onChoose: () => { f.calls.push('choose'); } };
  act(() => { f.binding.catalogue(catalogueData(), actions); }); const host = f.container.querySelector<HTMLElement>('.route-catalog')!, old = resultCatalogueFor(host)!, button = host.querySelector<HTMLButtonElement>('button')!, before = host.innerHTML;
  for (const value of [{}, { ...catalogueData(), language: 'jp' }]) assert.throws(() => f.binding.catalogue(value, actions)); assert.equal(host.innerHTML, before); assert.equal(resultCatalogueFor(host), old);
  act(() => { f.binding.catalogue({ ...catalogueData(), city: 'osaka' }, actions); }); const current = f.container.querySelector<HTMLElement>('.route-catalog')!;
  assert.notEqual(current, host); assert.equal(host.isConnected, false); assert.equal(host.childNodes.length, 0); assert.equal(resultCatalogueFor(host), null); assert.equal(old.view(null), false); act(() => button.click()); assert.deepEqual(f.calls, []); assert.equal(f.roots.size, 1);
  const currentBinding = resultCatalogueFor(current)!; act(() => { f.binding.catalogue(null); }); assert.equal(current.childNodes.length, 0); assert.equal(current.isConnected, false); assert.equal(resultCatalogueFor(current), null); assert.equal(currentBinding.lock(false), false);
});
