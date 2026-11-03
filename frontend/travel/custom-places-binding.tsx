import { createRoot } from 'react-dom/client';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { flushSync, createPortal } from 'react-dom';
import { CustomPlaces } from './CustomPlaces';
import { isPlaceCoordinates, isPlaceStatus, readCustomPlaces } from './custom-places';
import type { CustomPlaceDraft, PlaceCoordinates, PlaceStatus } from './custom-places';
import { MapFeedback } from './MapFeedback';
import { availableTravelControl } from './controls';
import { bindMapFeedback } from './map-feedback';
import type { MapFeedbackBinding, MapFeedbackPorts, MapFeedbackTargets, MapFeedbackPresentation } from './map-feedback';

export interface CustomPlacesPorts {
  create: (coordinates: PlaceCoordinates, draft: CustomPlaceDraft) => void;
  focus: (id: string) => void;
  status: (id: string, status: PlaceStatus) => void;
  delete: (id: string) => void;
}
export interface CustomPlacesBinding {
  refresh: (raw: unknown) => boolean;
  popup: (id: string) => HTMLElement | null;
  openEditor: (target: HTMLElement, coordinates: PlaceCoordinates) => boolean;
  closeEditor: (target: HTMLElement) => void;
  saveEditor: (lat: number, lng: number) => boolean;
  mapFeedback: (targets: MapFeedbackTargets, raw: unknown, ports: MapFeedbackPorts) => MapFeedbackBinding | null;
  panels: (draw: TravelPanelDrawing, prepare: () => void) => TravelPanelComposition | null;
  active: () => boolean;
  retire: () => void;
}
// A code-split view borrows this cohort's React factories, never another renderer/root.
export type TravelPanelDrawing = (h: typeof createElement, portal: typeof createPortal) => ReactNode;
export interface TravelPanelComposition { refresh: () => boolean; active: () => boolean; retire: () => void }
const bindings = new WeakMap<HTMLElement, CustomPlacesBinding>(), retired = new WeakSet<HTMLElement>();
export function mountCustomPlaces(root: HTMLElement, raw: unknown, ports: CustomPlacesPorts): CustomPlacesBinding | null {
  if (!root.isConnected || retired.has(root)) return null;
  const initial = readCustomPlaces(raw), win = root.ownerDocument.defaultView;
  if (!initial || !win || !ports || ['create', 'focus', 'status', 'delete'].some(key => typeof ports[key as keyof CustomPlacesPorts] !== 'function')) return null;
  const previous = bindings.get(root); if (previous) { previous.refresh(initial); return previous; }
  const mark = (target: HTMLElement) => { target.dataset.travelCustomOwned = ''; target.dataset.summaryRoot = ''; return target; };
  mark(root);
  const reactRoot = createRoot(root), popups = new Map<string, HTMLElement>();
  let view = initial, disposed = false, saving = false;
  let feedback: MapFeedbackPresentation | null = null, feedbackBinding: MapFeedbackBinding | null = null;
  let panels: { draw: TravelPanelDrawing; binding: TravelPanelComposition } | null = null;
  let editor: { target: HTMLElement; coordinates: PlaceCoordinates } | null = null;
  const active = () => !disposed && root.isConnected;
  const known = (id: string) => view.items.some(item => item.id === id);
  const enabled = (source: HTMLElement) => active() && availableTravelControl(source)
    && (root.contains(source) || editor?.target.contains(source) || [...popups.values()].some(target => target.contains(source)));
  function save(source: HTMLElement): boolean {
    if (saving || !editor || !enabled(source) || !editor.target.contains(source)) return false;
    const target = editor.target, name = target.querySelector<HTMLInputElement>('#customPlaceNameInput'),
      note = target.querySelector<HTMLTextAreaElement>('#customPlaceNoteInput'), status = target.querySelector<HTMLSelectElement>('#customPlaceStatusInput');
    if (!name || !note || !status || ![name, note, status].every(enabled) || !isPlaceStatus(status.value)) return false;
    const coordinates = { ...editor.coordinates }, draft = { name: name.value.trim(), note: note.value.trim(), status: status.value };
    if (draft.name.length > 16000 || draft.note.length > 65536) return false;
    saving = true;
    try { ports.create(coordinates, draft); return true; } finally { saving = false; }
  }
  function render() {
    flushSync(() => reactRoot.render(<><CustomPlaces view={view} popups={popups} editor={editor} save={save} act={(action, id, source) => {
      if (!enabled(source) || !known(id)) return;
      if (action === 'focus') ports.focus(id); else if (action === 'delete') ports.delete(id); else ports.status(id, action);
    }} />{feedback && <MapFeedback {...feedback} />}{panels?.draw(createElement, createPortal)}</>));
  }
  function refresh(raw: unknown): boolean {
    if (!active()) return false;
    const next = readCustomPlaces(raw); if (!next) return false;
    view = next;
    for (const id of popups.keys()) if (!known(id)) popups.delete(id);
    render(); return true;
  }
  function retire() {
    if (disposed) return; disposed = true; bindings.delete(root); retired.add(root); win!.removeEventListener('pagehide', hide);
    feedbackBinding?.retire();
    panels?.binding.retire();
    editor = null; popups.clear(); flushSync(() => reactRoot.unmount());
  }
  const hide = (event: PageTransitionEvent) => { if (!event.persisted) retire(); };
  const binding: CustomPlacesBinding = {
    refresh, active, retire,
    panels(draw, prepare) {
      if (!active() || panels || typeof draw !== 'function' || typeof prepare !== 'function') return null;
      prepare();
      let disposed = false;
      const binding: TravelPanelComposition = {
        active: () => !disposed && active(),
        refresh() { if (!binding.active()) return false; render(); return true; },
        retire() { if (disposed) return; disposed = true; panels = null; if (active()) render(); },
      };
      panels = { draw, binding }; render(); return binding;
    },
    mapFeedback(targets, raw, ports) {
      if (!active()) return null;
      if (feedbackBinding) return feedbackBinding.refresh(raw) ? feedbackBinding : null;
      feedbackBinding = bindMapFeedback(root, targets, raw, ports, active, state => { feedback = state; if (active()) render(); });
      return feedbackBinding;
    },
    popup(id) {
      if (!active() || !known(id)) return null;
      let target = popups.get(id);
      if (!target) { target = mark(root.ownerDocument.createElement('div')); popups.set(id, target); render(); }
      return target;
    },
    openEditor(target, coordinates) {
      if (!active() || !target || target.ownerDocument !== root.ownerDocument || root.contains(target) || target.contains(root) || [...popups.values()].includes(target) || !isPlaceCoordinates(coordinates)) return false;
      // Retire a previous editor first: even a reused Leaflet host starts a fresh draft.
      if (editor) { editor = null; render(); }
      editor = { target: mark(target), coordinates: { ...coordinates } }; render(); return true;
    },
    closeEditor(target) { if (active() && editor?.target === target) { editor = null; render(); } },
    saveEditor(lat, lng) {
      if (!editor || editor.coordinates.lat !== lat || editor.coordinates.lng !== lng) return false;
      const button = editor.target.querySelector<HTMLElement>('[data-travel-action="save-custom-place"]'); return button ? save(button) : false;
    },
  };
  bindings.set(root, binding); win.addEventListener('pagehide', hide); render(); return binding;
}
export function unmountCustomPlaces(root: HTMLElement | null): void { if (root) bindings.get(root)?.retire(); }
export function mountMapFeedback(root: HTMLElement | null, targets: MapFeedbackTargets, raw: unknown, ports: MapFeedbackPorts): MapFeedbackBinding | null {
  return root ? bindings.get(root)?.mapFeedback(targets, raw, ports) ?? null : null;
}
export function composeMapPanels(root: HTMLElement, draw: TravelPanelDrawing, prepare: () => void): TravelPanelComposition | null {
  return bindings.get(root)?.panels(draw, prepare) ?? null;
}
