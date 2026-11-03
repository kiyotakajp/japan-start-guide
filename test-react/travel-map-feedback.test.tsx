import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { mapFeedbackKeys, readMapFeedback } from '../frontend/travel/map-feedback';
import type { MapFeedbackTargets, MapFeedbackView } from '../frontend/travel/map-feedback';
import { customCopyKeys } from '../frontend/travel/custom-places';
import type { CustomPlacesView } from '../frontend/travel/custom-places';
const bootstrap = new JSDOM('<!doctype html><html><body></body></html>');
Object.defineProperty(globalThis, 'window', { value: bootstrap.window, configurable: true });
Object.defineProperty(globalThis, 'document', { value: bootstrap.window.document, configurable: true });
const { mountCustomPlaces, unmountCustomPlaces, mountMapFeedback } = await import('../frontend/travel/custom-places-binding');
bootstrap.window.close();

function packet(): MapFeedbackView {
  return { language: 'en', loading: false, failed: true,
    copy: Object.fromEntries(mapFeedbackKeys.map(key => [key, `Map ${key}`])) as MapFeedbackView['copy'] };
}
function fixture(t: TestContext, mount = true) {
  const dom = new JSDOM('<section class="map-section"><div id="custom"></div><div id="status" hidden>Keep status</div><button id="fit" type="button">Keep fit</button><p id="note">Keep note</p><details><summary id="sources">Keep sources</summary><a id="licence" href="/map-assets/LEAFLET-LICENSE.txt">Keep licence</a></details><div id="editor"></div></section>', { url: 'https://example.test', pretendToBeVisual: true });
  const w = dom.window, d = w.document, root = d.getElementById('custom')!, errors: unknown[] = [], actions: string[] = [];
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const)
    Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  w.addEventListener('error', event => errors.push(event.error)); w.localStorage.setItem('customJapanPlaces', '[keep originals');
  const targets = Object.fromEntries(['status', 'fit', 'note', 'sources', 'licence'].map(key => [key, d.getElementById(key)!])) as unknown as MapFeedbackTargets;
  const places: CustomPlacesView = { language: 'en', items: [], copy: Object.fromEntries(customCopyKeys.map(key => [key, key])) as CustomPlacesView['copy'] };
  const ports = { fit: () => actions.push('fit'), retry: () => actions.push('retry') };
  let custom!: NonNullable<ReturnType<typeof mountCustomPlaces>>, binding!: NonNullable<ReturnType<typeof mountMapFeedback>>;
  act(() => { custom = mountCustomPlaces(root, places, { create() { actions.push('create'); }, focus() {}, status() {}, delete() {} })!;
    if (mount) binding = mountMapFeedback(root, targets, packet(), ports)!; });
  t.after(() => { act(() => unmountCustomPlaces(root)); assert.deepEqual(errors, []); assert.equal(w.localStorage.getItem('customJapanPlaces'), '[keep originals'); w.close(); });
  return { w, d, root, targets, actions, custom, ports, binding,
    refresh(view: MapFeedbackView) { act(() => assert.equal(binding.refresh(view), true)); },
    retry() { const button = targets.status.querySelector<HTMLButtonElement>('button'); assert.ok(button); act(() => button.click()); },
  };
}

test('feedback projects detached bounded copy without coercion, HTML parsing or mutated input', () => {
  const raw = packet(), view = readMapFeedback(raw)!; assert.deepEqual(view, raw); view.copy.fit = 'Changed'; assert.notEqual(view.copy.fit, raw.copy.fit);
  for (const value of [null, [], {}, { ...packet(), language: { toString() { throw Error('Do not coerce'); } } },
    { ...packet(), loading: 'false' }, { ...packet(), failed: 1 }, { ...packet(), copy: {} }, { ...packet(), copy: { ...raw.copy, note: 'x'.repeat(12001) } }]) assert.equal(readMapFeedback(value), null);
});

test('one map cohort owns error/retry, fit and source text while preserving native hosts and links', t => {
  const f = fixture(t); assert.equal(f.targets.status.hidden, false); assert.equal(f.targets.status.querySelector('span')!.textContent, 'Map error');
  assert.equal(f.targets.status.querySelector('button')!.textContent, 'Map retry'); assert.equal(f.targets.fit.textContent, 'Map fit');
  assert.equal(f.targets.licence.getAttribute('href'), '/map-assets/LEAFLET-LICENSE.txt'); assert.equal(f.targets.note.textContent, 'Map note');
  for (const target of Object.values(f.targets)) assert.equal(target.dataset.summaryRoot, '');
  assert.equal(f.d.querySelectorAll('#fit').length, 1); assert.equal(f.d.querySelector('details')!.open, false);
});

test('idle, loading, failed and simultaneous loading/failure states preserve exactly the legacy priority', t => {
  const f = fixture(t);
  for (const [loading, failed] of [[false, false], [true, false], [false, true], [true, true]] as const) {
    f.refresh({ ...packet(), loading, failed }); assert.equal(f.targets.status.hidden, !loading && !failed);
    assert.equal(f.targets.status.querySelectorAll('button').length, failed && !loading ? 1 : 0);
    assert.equal(f.targets.status.textContent, loading ? 'Map loading' : failed ? 'Map errorMap retry' : '');
  }
});

test('fit uses the original native button and retry dispatches once without document delegation', t => {
  const f = fixture(t); act(() => f.targets.fit.click()); f.retry();
  assert.deepEqual(f.actions, ['fit', 'retry']);
});

test('locale and independent custom-place refreshes keep retry focus, source disclosure and native editor drafts', t => {
  const f = fixture(t), button = f.targets.status.querySelector<HTMLButtonElement>('button')!, details = f.d.querySelector('details')!;
  const editor = f.d.getElementById('editor')!; act(() => assert.equal(f.custom.openEditor(editor, { lat: 35, lng: 139 }), true));
  const field = editor.querySelector<HTMLInputElement>('input')!; field.value = 'Unfinished place'; button.focus(); details.open = true;
  for (const language of ['jp', 'ru', 'en'] as const) {
    const next = packet(); next.language = language; next.copy.retry = `Retry ${language}`; f.refresh(next);
    assert.equal(f.targets.status.querySelector('button'), button); assert.equal(f.d.activeElement, button); assert.equal(button.textContent, `Retry ${language}`);
    assert.equal(details.open, true); assert.equal(editor.querySelector('input'), field); assert.equal(field.value, 'Unfinished place');
    act(() => assert.equal(f.custom.refresh({ language, items: [], copy: Object.fromEntries(customCopyKeys.map(key => [key, key])) }), true));
    assert.equal(f.targets.status.querySelector('button'), button); assert.equal(f.actions.length, 0);
  }
});

test('disabled, hidden, inert and inherited-disabled feedback actions cannot move or reload the map', t => {
  const f = fixture(t), fit = f.targets.fit as HTMLButtonElement, retry = f.targets.status.querySelector<HTMLButtonElement>('button')!;
  fit.disabled = true; act(() => fit.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true }))); fit.disabled = false;
  retry.disabled = true; act(() => retry.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true }))); retry.disabled = false;
  const scope = f.root.parentElement!;
  for (const attribute of ['inert', 'hidden']) { scope.setAttribute(attribute, ''); act(() => { fit.click(); retry.click(); }); scope.removeAttribute(attribute); }
  scope.classList.add('hidden-content'); act(() => { fit.click(); retry.click(); }); scope.classList.remove('hidden-content');
  const fieldset = f.d.createElement('fieldset'); fieldset.disabled = true; scope.append(fieldset); fieldset.append(fit);
  act(() => fit.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true }))); assert.deepEqual(f.actions, []);
});

test('invalid updates do not replace good output and old retry buttons cannot act after success', t => {
  const f = fixture(t), button = f.targets.status.querySelector<HTMLButtonElement>('button')!;
  act(() => assert.equal(f.binding.refresh({ ...packet(), copy: {} }), false)); assert.equal(f.targets.status.querySelector('button'), button);
  const hostile = packet(); hostile.copy.error = '<img src=x onerror=alert(1)>'; hostile.copy.note = '<script>not markup</script>'; f.refresh(hostile);
  assert.equal(f.targets.status.querySelector('img'), null); assert.equal(f.targets.note.textContent, hostile.copy.note);
  f.refresh({ ...packet(), failed: false }); act(() => button.click()); assert.deepEqual(f.actions, []);
});

test('missing, duplicate, foreign and nested hosts fail atomically before native fallback content is cleared', t => {
  const f = fixture(t, false), before = Object.values(f.targets).map(node => node.textContent);
  const other = f.d.createElement('div'); f.d.body.append(other);
  const bad: MapFeedbackTargets[] = [{ ...f.targets, fit: f.targets.status }, { ...f.targets, fit: other }, { ...f.targets, fit: f.root }, { ...f.targets, note: f.targets.licence.parentElement! }];
  for (const targets of bad) act(() => assert.equal(mountMapFeedback(f.root, targets, packet(), f.ports), null));
  act(() => assert.equal(mountMapFeedback(f.root, f.targets, {}, f.ports), null));
  assert.deepEqual(Object.values(f.targets).map(node => node.textContent), before); assert.equal(mountMapFeedback(null, f.targets, packet(), f.ports), null);
});

test('detached native hosts reject actions and refreshes instead of repainting another map', t => {
  const f = fixture(t); f.targets.note.remove(); assert.equal(f.binding.active(), false);
  act(() => f.targets.fit.click()); f.retry(); assert.equal(f.binding.refresh(packet()), false); assert.deepEqual(f.actions, []);
});

test('explicit map retirement removes fit/retry callbacks but leaves the custom-place cohort usable', t => {
  const f = fixture(t), button = f.targets.status.querySelector<HTMLButtonElement>('button')!;
  act(() => { f.binding.retire(); f.binding.retire(); f.targets.fit.click(); button.click(); });
  assert.equal(f.binding.active(), false); assert.equal(f.binding.refresh(packet()), false); assert.equal(f.custom.active(), true);
  act(() => assert.equal(f.custom.openEditor(f.d.getElementById('editor')!, { lat: 0, lng: 0 }), true));
  assert.ok(f.d.querySelector('#customPlaceNameInput')); assert.deepEqual(f.actions, []);
});

test('bfcache keeps the feedback live; full navigation retires it with the shared root', t => {
  const f = fixture(t), button = f.targets.status.querySelector<HTMLButtonElement>('button')!;
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: true }))); assert.equal(f.binding.active(), true);
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: false }))); assert.equal(f.binding.active(), false);
  act(() => { button.click(); f.targets.fit.click(); }); assert.deepEqual(f.actions, []); assert.equal(f.targets.status.hidden, true);
  assert.equal(mountMapFeedback(f.root, f.targets, packet(), f.ports), null);
});

test('idempotent mounting adds no second fit listener and does not borrow replacement callbacks', t => {
  const f = fixture(t), button = f.targets.status.querySelector('button');
  act(() => assert.equal(mountMapFeedback(f.root, f.targets, packet(), { fit: () => f.actions.push('wrong fit'), retry: () => f.actions.push('wrong retry') }), f.binding));
  assert.equal(f.targets.status.querySelector('button'), button); act(() => f.targets.fit.click()); f.retry(); assert.deepEqual(f.actions, ['fit', 'retry']);
});
