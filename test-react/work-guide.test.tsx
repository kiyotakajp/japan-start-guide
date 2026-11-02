import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { flushSync } from 'react-dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorkGuide } from '../frontend/route/WorkGuide';
import { workGuideSchema, workGuideView } from '../frontend/route/work-guide';
import type { WorkGuidePatch } from '../frontend/route/work-guide';
import type { Language } from '../frontend/route/languages';
import { bindResultShell } from '../frontend/route/result-shell-binding';
import { createSaveFeedback } from '../frontend/route/save-feedback';
import { saveControlsSchema } from '../frontend/route/SaveControls';
import { workGuideSnapshot } from './helpers/work-guide-snapshot';
import legacy from './fixtures/work-guide-legacy.json';

const model = createContext({}) as { JSGWorkGuide: { viewData: (answers: unknown, language: string, settings?: unknown) => unknown } };
for (const file of ['work-explorer', 'work-guide']) runInContext(await readFile(`assets/js/${file}.js`, 'utf8'), model);
const packet = (language: Language = 'en', answers: Record<string, string> = {}, settings = {}) => workGuideSchema.parse(model.JSGWorkGuide.viewData({
  goal: 'work', workTarget: 'company', workSector: 'undecided', education: 'bachelor', japanese: 'n2', companions: 'solo', city: 'tokyo', ...answers,
}, language, settings));

test('React preserves all 93 frozen legacy work-guide rendering signatures', () => {
  const dom = new JSDOM('<main></main>'), main = dom.window.document.querySelector('main')!;
  try {
    for (const item of legacy) {
      const data = workGuideSchema.parse(model.JSGWorkGuide.viewData(item.answers, item.language, item.settings));
      main.innerHTML = renderToStaticMarkup(<WorkGuide data={data} disabled={false} onChange={() => {}}/>);
      assert.equal(workGuideSnapshot(main), item.sha256, JSON.stringify([item.language, item.answers, item.settings]));
    }
  } finally { dom.window.close(); }
});

test('work guide validates source identity, choices and credentials before rendering', () => {
  const data = packet(), original = structuredClone(data);
  assert.deepEqual(workGuideView(data).sources, ['company']);
  assert.deepEqual(data, original);
  for (const url of ['javascript:alert(1)', 'http://example.org', 'https://user:password@example.org']) {
    assert.equal(workGuideSchema.safeParse({ ...data, sources: { ...data.sources, company: ['Source', url] } }).success, false);
  }
  const { company: _company, ...missing } = data.sources;
  assert.equal(workGuideSchema.safeParse({ ...data, sources: missing }).success, false);
  assert.equal(workGuideSchema.safeParse({ ...data, paths: { ...data.paths, items: [data.paths.items[0], ...data.paths.items.slice(0, 4)] } }).success, false);
  assert.equal(workGuideSchema.safeParse({ ...data, sectorOptions: [...data.sectorOptions, data.sectorOptions[0]] }).success, false);
  assert.equal(workGuideSchema.safeParse({ ...data, value: { workTarget: 'company', workSector: '<img>' } }).success, false);
  assert.equal(workGuideSchema.safeParse({ ...data, paths: { ...data.paths, glossarySources: [{ title: 'Private', url: 'https://user:password@example.org' }] } }).success, false);
});

async function fixture(t: TestContext, language: Language = 'en') {
  const dom = new JSDOM('<main><section id="result"></section></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) {
    Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  }
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  const { createRoot } = await import('react-dom/client'), container = w.document.querySelector<HTMLElement>('#result')!;
  const roots = new Map<HTMLElement, ReturnType<typeof createRoot>>(), cleanup = new Map<HTMLElement, () => void>();
  const feedback = createSaveFeedback(); feedback.reset('work');
  let subscriptions = 0, busy = false;
  const tracked = { ...feedback, subscribe(listener: () => void) { subscriptions++; const unsubscribe = feedback.subscribe(listener); return () => { subscriptions--; unsubscribe(); }; } };
  const ports = {
    render(host: HTMLElement, content: React.ReactNode) {
      let root = roots.get(host);
      if (!root) { root = createRoot(host); roots.set(host, root); }
      flushSync(() => root.render(content));
    },
    cleanup(host: HTMLElement, retire: () => void) { cleanup.set(host, retire); },
  };
  let shell!: ReturnType<typeof bindResultShell>;
  act(() => {
    shell = bindResultShell(container, null, ports);
    shell.attachSave(tracked, saveControlsSchema.parse({ language, copy: { saveAccount: 'Save', restart: 'Reset', login: 'Login', localSaved: 'Local', saving: 'Saving', saveFailed: 'Failed', accountSaved: 'Saved' }, success: { career: 'Career', work: 'Work', travel: 'Trip' } }), { onSave() {}, onRestart() {} });
  });
  const changes: WorkGuidePatch[] = [];
  const attach = (data = packet(language)) => {
    const host = w.document.createElement('section'); host.className = 'work-guide'; container.append(host);
    let binding!: NonNullable<ReturnType<typeof shell.attachWorkGuide>>;
    act(() => { binding = shell.attachWorkGuide(host, data, { editable: () => !busy, onChange: value => changes.push(value) })!; });
    return { host, binding };
  };
  const retire = () => act(() => {
    for (const [host, root] of roots) { cleanup.get(host)?.(); root.unmount(); }
    roots.clear(); cleanup.clear();
  });
  t.after(() => { retire(); w.close(); });
  return { w, container, roots, cleanup, shell, feedback, changes, attach, retire, subscriptions: () => subscriptions, setBusy: (value: boolean) => { busy = value; } };
}

for (const language of ['ru', 'en', 'jp'] as const) test(`work guide shares one result root, subscription and native disclosure state (${language})`, async t => {
  const f = await fixture(t, language), { host, binding } = f.attach();
  assert.equal(f.roots.size, 1); assert.equal(f.subscriptions(), 1);
  const details = host.querySelector<HTMLDetailsElement>('#work-search')!, button = host.querySelector<HTMLButtonElement>('[data-work-choose="company"]')!;
  details.open = true; button.focus();
  act(() => { binding.update(packet(language, { city: 'osaka' })); });
  assert.equal(host.querySelector('#work-search'), details); assert.equal(details.open, true); assert.equal(f.w.document.activeElement, button);
  act(() => button.click()); assert.deepEqual(f.changes, [{ workTarget: 'company', workSector: 'undecided' }]);
  act(() => f.feedback.begin()); assert.equal(button.disabled, true);
  act(() => button.click()); assert.equal(f.changes.length, 1);
  act(() => f.feedback.finish('saved', 'work')); assert.equal(button.disabled, false);
  assert.equal(f.roots.size, 1); assert.equal(f.subscriptions(), 1);
  f.retire(); assert.equal(f.subscriptions(), 0);
});

test('busy, hidden, inert, detached and retired guide controls cannot change a route', async t => {
  const f = await fixture(t), { host, binding } = f.attach(packet('en', { workTarget: 'ssw', workSector: 'care' }));
  const snapshot = binding.snapshot(), select = host.querySelector<HTMLSelectElement>('[data-work-sector]')!;
  const button = host.querySelector<HTMLButtonElement>('[data-work-choose="company"]')!;
  f.setBusy(true); act(() => button.click()); assert.deepEqual(f.changes, []); f.setBusy(false);
  for (const attribute of ['hidden', 'inert']) {
    host.setAttribute(attribute, ''); act(() => button.click()); assert.deepEqual(f.changes, []); host.removeAttribute(attribute);
  }
  host.classList.add('flow-off'); act(() => button.click()); assert.deepEqual(f.changes, []); host.classList.remove('flow-off');
  act(() => snapshot.onChange({ workTarget: 'company', workSector: 'care' }));
  assert.deepEqual(f.changes, [{ workTarget: 'company', workSector: 'undecided' }]);
  act(() => { select.value = 'food'; select.dispatchEvent(new f.w.Event('change', { bubbles: true })); });
  assert.deepEqual(f.changes.at(-1), { workSector: 'food' });
  const count = f.changes.length;
  act(() => snapshot.onChange({ workSector: '<script>' })); assert.equal(f.changes.length, count);
  host.remove(); act(() => snapshot.onChange({ workSector: 'care' })); assert.equal(f.changes.length, count);
  assert.equal(binding.update(packet()), false);
  f.container.append(host); f.retire();
  act(() => snapshot.onChange({ workSector: 'care' })); assert.equal(f.changes.length, count);
  assert.equal(binding.update(packet()), false);
});

test('malformed or mixed-language packets leave a valid guide intact; markup remains text', async t => {
  const f = await fixture(t), { host, binding } = f.attach(), before = host.innerHTML;
  assert.throws(() => act(() => binding.update({}))); assert.equal(host.innerHTML, before);
  assert.throws(() => act(() => binding.update(packet('jp')))); assert.equal(host.innerHTML, before);
  const foreign = f.w.document.createElement('section');
  assert.throws(() => act(() => f.shell.attachWorkGuide(foreign, packet(), { editable: () => true, onChange() {} })));
  const save = f.shell.saving()!;
  assert.throws(() => act(() => f.shell.attachSave(save.feedback, { ...save.data, language: 'jp' }, { onSave() {}, onRestart() {} })));
  assert.equal(host.innerHTML, before);
  const data = packet(); data.copy.heading = '<img src=x onerror=alert(1)>';
  act(() => binding.update(data)); assert.equal(host.querySelector('img'), null); assert.match(host.textContent!, /<img/);
});

test('post-study excluded paths and external sector controls cannot be revived by stale callbacks', async t => {
  const f = await fixture(t), { host, binding } = f.attach(packet('en', { workTarget: 'ssw', workSector: 'care' }, { excludeTargets: ['baito'], externalSectorPicker: true }));
  assert.equal(host.querySelector('[data-work-choose="baito"]'), null); assert.equal(host.querySelector('select'), null);
  act(() => binding.snapshot().onChange({ workTarget: 'baito', workSector: 'undecided' }));
  act(() => binding.snapshot().onChange({ workSector: 'food' })); assert.deepEqual(f.changes, []);
  const old = binding.snapshot(); host.remove();
  f.attach(); assert.equal(f.roots.size, 1); assert.equal(host.textContent, '');
  act(() => old.onChange({ workTarget: 'company', workSector: 'undecided' })); assert.deepEqual(f.changes, []);
});

test('work anchor navigation opens and focuses its actual React disclosure and retires cleanly', async t => {
  const f = await fixture(t), { host } = f.attach(), link = f.w.document.createElement('a');
  link.href = '#work-search'; f.container.prepend(link);
  const details = host.querySelector<HTMLDetailsElement>('#work-search')!;
  act(() => link.click()); assert.equal(details.open, true); assert.equal(f.w.document.activeElement, details.querySelector('summary'));
  f.retire(); details.open = false; act(() => link.click()); assert.equal(details.open, false);
});

test('work-plan resources move only complete portal targets and city updates never mutate React text', async t => {
  const f = await fixture(t), { host, binding } = f.attach();
  const resources = f.w.document.createElement('section'); f.container.append(resources);
  const slots = binding.snapshot().slots, search = slots.search as HTMLDetailsElement;
  for (const target of [slots.search, slots.documents, slots.offer, slots.more]) resources.append(target);
  slots.steps.remove(); search.open = true;
  const screen = f.w.document.createElement('div'); screen.className = 'work-plan-screen'; screen.hidden = true;
  f.container.append(screen); screen.append(host);
  act(() => binding.snapshot().onChange({ workTarget: 'ssw', workSector: 'undecided' }));
  assert.deepEqual(f.changes, [{ workTarget: 'ssw', workSector: 'undecided' }], 'legacy screen proxies remain compatible without reviving explicitly hidden targets');
  screen.hidden = false;
  const summary = search.querySelector('summary')!; summary.focus();
  act(() => { binding.searchCity('Search in Sendai'); f.feedback.begin(); });
  assert.equal(search.querySelector('p')?.textContent, 'Search in Sendai');
  assert.equal(search.open, true); assert.equal(f.w.document.activeElement, summary);
  assert.equal(f.roots.size, 1); assert.equal(f.subscriptions(), 1);
  const link = f.w.document.createElement('a'); link.href = '#work-documents'; f.container.append(link);
  act(() => link.click()); assert.equal((slots.documents as HTMLDetailsElement).open, true);
  f.retire(); assert.equal(resources.textContent, ''); assert.equal(host.textContent, '');
  assert.equal(binding.searchCity('Stale'), false);
});

test('disabled native sector controls reject synthetic edits and removing another guide retains focus', async t => {
  const f = await fixture(t), first = f.attach(), second = f.attach(packet('en', { workTarget: 'ssw', workSector: 'care' }));
  const select = second.host.querySelector<HTMLSelectElement>('select')!;
  select.disabled = true;
  act(() => { select.value = 'food'; select.dispatchEvent(new f.w.Event('change', { bubbles: true })); });
  assert.deepEqual(f.changes, []); select.disabled = false;
  const button = second.host.querySelector<HTMLButtonElement>('button')!; button.focus();
  const search = second.binding.snapshot().slots.search as HTMLDetailsElement; search.open = true;
  first.host.remove(); f.attach();
  assert.equal(f.w.document.activeElement, button); assert.equal(search.open, true);
});
