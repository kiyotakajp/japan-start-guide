import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { customCopyKeys, isPlaceCoordinates, readCustomPlaces } from '../frontend/travel/custom-places';
import type { CustomPlacesView, CustomPlaceDraft, PlaceCoordinates } from '../frontend/travel/custom-places';
// Load React DOM after a real test document exists (otherwise it selects its old-IE input fallback).
const bootstrap = new JSDOM('<!doctype html><html><body></body></html>');
Object.defineProperty(globalThis, 'window', { value: bootstrap.window, configurable: true });
Object.defineProperty(globalThis, 'document', { value: bootstrap.window.document, configurable: true });
const { mountCustomPlaces, unmountCustomPlaces } = await import('../frontend/travel/custom-places-binding');
bootstrap.window.close();

function packet(): CustomPlacesView {
  return { language: 'en', copy: Object.fromEntries(customCopyKeys.map(key => [key, key])) as CustomPlacesView['copy'], items: [
    { id: '__proto__', name: '<img src=x onerror=alert(1)>', note: '<script>Not markup</script>', status: 'want' },
    { id: 'two', name: 'My place', note: '', status: 'none' },
  ] };
}
function fixture(t: TestContext) {
  const dom = new JSDOM('<div id="list"></div><div id="map"></div>', { url: 'https://example.test', pretendToBeVisual: true });
  const w = dom.window, d = w.document, root = d.getElementById('list')!, map = d.getElementById('map')!, actions: unknown[] = [], errors: unknown[] = [];
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const)
    Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  w.addEventListener('error', event => errors.push(event.error));
  w.localStorage.setItem('customJapanPlaces', '[keep existing records');
  let view = packet(), binding!: NonNullable<ReturnType<typeof mountCustomPlaces>>;
  const ports = {
    create(coordinates: PlaceCoordinates, draft: CustomPlaceDraft) { actions.push({ coordinates, draft }); },
    focus(id: string) { actions.push(`focus:${id}`); },
    status(id: string, status: string) { actions.push(`status:${id}:${status}`); },
    delete(id: string) { actions.push(`delete:${id}`); },
  };
  act(() => { binding = mountCustomPlaces(root, view, ports)!; });
  t.after(() => { act(() => unmountCustomPlaces(root)); assert.deepEqual(errors, []); assert.equal(w.localStorage.getItem('customJapanPlaces'), '[keep existing records'); w.close(); });
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => { const node = d.querySelector<T>(selector); assert.ok(node, selector); return node; };
  function open(coordinates: PlaceCoordinates = { lat: 0, lng: 0 }) {
    const target = d.createElement('div'); act(() => { assert.equal(binding.openEditor(target, coordinates), true); }); map.append(target); return target;
  }
  return { w, d, root, map, actions, binding, ports, find, open,
    refresh(next: CustomPlacesView) { view = next; act(() => { assert.equal(binding.refresh(next), true); }); },
    click(selector: string) { act(() => find<HTMLButtonElement>(selector).click()); },
  };
}

test('custom-place presentation is detached data and accepts finite zero/edge coordinates', () => {
  const raw = packet(), view = readCustomPlaces(raw)!; assert.deepEqual(view, raw);
  view.items[0]!.name = 'Changed'; view.copy.add = 'Changed'; assert.notDeepEqual(view, raw);
  for (const coordinates of [{ lat: 0, lng: 0 }, { lat: -90, lng: 180 }, { lat: 90, lng: -180 }]) assert.equal(isPlaceCoordinates(coordinates), true);
  for (const coordinates of [{ lat: NaN, lng: 1 }, { lat: 91, lng: 0 }, { lat: 0, lng: Infinity }, { lat: 0, lng: -181 }]) assert.equal(isPlaceCoordinates(coordinates), false);
});

test('malformed, duplicate or oversized custom-place projections are rejected without coercion', () => {
  const invalid: unknown[] = [null, {}, [], { ...packet(), language: 'ja' }, { ...packet(), items: {} }];
  for (const change of [{ id: '' }, { id: 1 }, { status: 'unknown' }, { name: null }, { note: {} }, { note: 'x'.repeat(65537) }]) {
    const raw = packet(); Object.assign(raw.items[0]!, change); invalid.push(raw);
  }
  const duplicate = packet(); duplicate.items.push(duplicate.items[0]!); invalid.push(duplicate);
  for (const value of invalid) assert.equal(readCustomPlaces(value), null);
});

test('saved list and Leaflet popup render hostile names/notes only as text, with status labels', t => {
  const f = fixture(t); let target!: HTMLElement;
  act(() => { target = f.binding.popup('__proto__')!; }); f.map.append(target);
  assert.equal(f.root.querySelectorAll('.custom-place-item').length, 2);
  assert.equal(target.querySelector('h3')!.textContent, packet().items[0]!.name);
  assert.equal(f.d.querySelector('script,img'), null);
  assert.equal(f.find('[data-status="want"]').getAttribute('aria-pressed'), 'true');
  assert.equal(f.find('[data-status="visited"]').getAttribute('aria-label'), 'visited');
  assert.equal(f.binding.popup('missing'), null);
});

test('list and popup actions dispatch exactly once without relying on document delegation', t => {
  const f = fixture(t); let target!: HTMLElement;
  act(() => { target = f.binding.popup('two')!; }); f.map.append(target);
  f.click('[data-travel-action="focus-custom-place"]'); f.click('[data-status="favorite"]');
  act(() => target.querySelector<HTMLButtonElement>('[data-status="visited"]')!.click());
  act(() => target.querySelector<HTMLButtonElement>('.delete-marker-btn')!.click());
  assert.deepEqual(f.actions, ['focus:__proto__', 'status:__proto__:favorite', 'status:two:visited', 'delete:two']);
});

test('locale refresh preserves native editor drafts, status, caret, focus and popup/list identities', t => {
  const f = fixture(t), target = f.open({ lat: 35, lng: 139 }), name = f.find<HTMLInputElement>('#customPlaceNameInput'),
    note = f.find<HTMLTextAreaElement>('#customPlaceNoteInput'), status = f.find<HTMLSelectElement>('#customPlaceStatusInput'), row = f.find('.custom-place-item');
  name.value = '  Test draft  '; note.value = 'Keep\nnotes'; status.value = 'favorite'; name.focus(); name.setSelectionRange(2, 6);
  for (const language of ['jp', 'ru', 'en'] as const) {
    const next = packet(); next.language = language; next.copy.name = `Name ${language}`; f.refresh(next);
    assert.equal(f.find('#customPlaceNameInput'), name); assert.equal(f.find('.custom-place-item'), row); assert.equal(name.placeholder, `Name ${language}`);
    assert.equal(name.value, '  Test draft  '); assert.equal(note.value, 'Keep\nnotes'); assert.equal(status.value, 'favorite');
    assert.equal(f.d.activeElement, name); assert.equal(name.selectionStart, 2); assert.equal(name.selectionEnd, 6);
    assert.ok(target.contains(name)); assert.equal(f.actions.length, 0);
  }
});

test('editor saves trimmed values and original coordinates, never a second storage record', t => {
  const f = fixture(t); f.open({ lat: 0, lng: 0 });
  f.find<HTMLInputElement>('#customPlaceNameInput').value = '  Shrine  ';
  f.find<HTMLTextAreaElement>('#customPlaceNoteInput').value = ' Note ';
  f.find<HTMLSelectElement>('#customPlaceStatusInput').value = 'visited';
  f.click('[data-travel-action="save-custom-place"]');
  assert.deepEqual(f.actions, [{ coordinates: { lat: 0, lng: 0 }, draft: { name: 'Shrine', note: 'Note', status: 'visited' } }]);
  assert.equal(f.binding.saveEditor(1, 0), false); assert.equal(f.actions.length, 1);
});

test('editor removal, replacement and late close events retire old fields without clearing a new draft', t => {
  const f = fixture(t), old = f.open(), oldButton = old.querySelector<HTMLButtonElement>('button')!;
  f.find<HTMLInputElement>('#customPlaceNameInput').value = 'Old';
  const next = f.open({ lat: 1, lng: 2 }); f.find<HTMLInputElement>('#customPlaceNameInput').value = 'New';
  act(() => { f.binding.closeEditor(old); oldButton.click(); });
  assert.equal(f.find<HTMLInputElement>('#customPlaceNameInput').value, 'New'); assert.equal(old.children.length, 0); assert.equal(f.actions.length, 0);
  act(() => f.binding.closeEditor(next)); assert.equal(next.children.length, 0); assert.equal(f.binding.saveEditor(1, 2), false);
});

test('invalid refreshes and invalid editor coordinates are atomic and never erase the current view', t => {
  const f = fixture(t), row = f.find('.custom-place-item'), target = f.open();
  act(() => { assert.equal(f.binding.refresh({ ...packet(), language: 'invalid' }), false);
    assert.equal(f.binding.openEditor(f.d.createElement('div'), { lat: Infinity, lng: 0 }), false);
    assert.equal(f.binding.openEditor(f.root, { lat: 0, lng: 0 }), false);
    assert.equal(f.binding.openEditor(f.d.body, { lat: 0, lng: 0 }), false); });
  assert.equal(f.find('.custom-place-item'), row); assert.ok(target.querySelector('input'));
});

test('disabled/inert/hidden/detached list, popup and editor actions cannot write', t => {
  const f = fixture(t), button = f.find<HTMLButtonElement>('button');
  button.disabled = true; act(() => button.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true }))); button.disabled = false;
  for (const attribute of ['inert', 'hidden']) { f.root.setAttribute(attribute, ''); act(() => button.click()); f.root.removeAttribute(attribute); }
  f.root.classList.add('hidden-content'); act(() => button.click()); f.root.classList.remove('hidden-content');
  let popup!: HTMLElement; act(() => { popup = f.binding.popup('two')!; }); act(() => popup.querySelector<HTMLButtonElement>('button')!.click());
  const editor = f.open(); f.find<HTMLInputElement>('#customPlaceNameInput').disabled = true; assert.equal(f.binding.saveEditor(0, 0), false);
  f.find<HTMLInputElement>('#customPlaceNameInput').disabled = false; editor.remove(); assert.equal(f.binding.saveEditor(0, 0), false);
  assert.deepEqual(f.actions, []);
});

test('removed place popups retire their actions while unrelated saved rows retain identity', t => {
  const f = fixture(t), row = f.root.children[2]; let target!: HTMLElement;
  act(() => { target = f.binding.popup('__proto__')!; }); f.map.append(target); const button = target.querySelector<HTMLButtonElement>('button')!;
  const next = packet(); next.items.shift(); f.refresh(next); act(() => button.click());
  assert.equal(target.children.length, 0); assert.equal(f.root.children[1], row); assert.deepEqual(f.actions, []);
});

test('bfcache preserves the editor; full navigation retires every popup and rejects stale callbacks', t => {
  const f = fixture(t), target = f.open(), button = target.querySelector<HTMLButtonElement>('button')!;
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: true }))); assert.equal(f.binding.active(), true);
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: false })));
  act(() => button.click()); assert.equal(f.binding.active(), false); assert.equal(f.binding.refresh(packet()), false);
  assert.equal(f.binding.popup('two'), null); assert.equal(f.binding.saveEditor(0, 0), false);
  assert.equal(mountCustomPlaces(f.root, packet(), f.ports), null); assert.equal(target.children.length, 0); assert.deepEqual(f.actions, []);
});

test('mount is idempotent and invalid initial packets never erase native fallback content', t => {
  const f = fixture(t), row = f.find('.custom-place-item');
  act(() => assert.equal(mountCustomPlaces(f.root, packet(), f.ports), f.binding)); assert.equal(f.find('.custom-place-item'), row);
  const other = f.d.createElement('div'); other.textContent = 'Keep native'; f.d.body.append(other);
  assert.equal(mountCustomPlaces(other, {}, f.ports), null); assert.equal(other.textContent, 'Keep native');
  f.root.remove(); assert.equal(f.binding.active(), false); assert.equal(f.binding.refresh(packet()), false);
});
