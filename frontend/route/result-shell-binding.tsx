import type { ReactNode } from 'react';
import { ResultShell } from './ResultShell';
import type { ResultIntroductionSlots } from './ResultShell';
import { factKeys, resultFactPatchSchema } from './ResultIntroduction';
import type { ResultIntroductionData, ResultFactPatch } from './ResultIntroduction';
import type { SaveControlsData } from './SaveControls';
import type { SaveFeedback } from './save-feedback';

export interface ResultSaveActions { onSave: () => void; onRestart: () => void }
export interface ResultRootPorts { render: (host: HTMLElement, content: ReactNode) => void; cleanup: (host: HTMLElement, retire: () => void) => void }
interface SaveBinding { feedback: SaveFeedback; data: SaveControlsData; callbacks: ResultSaveActions; actions: HTMLElement; host: HTMLElement }
const bindings = new WeakMap<HTMLElement, ReturnType<typeof bindResultShell>>();

/** View lifecycle only: no answers, prices, account writes or persistence live here. */
export function bindResultShell(container: HTMLElement, introduction: ResultIntroductionData | null, roots: ResultRootPorts) {
  let retired = false, unsubscribe = () => {}, save: SaveBinding | null = null;
  const doc = container.ownerDocument;
  const slot = <K extends keyof HTMLElementTagNameMap,>(tag: K, className: string) => {
    const node = doc.createElement(tag); node.className = className;
    // Compatibility markers protect the entire movable target from decorators.
    node.dataset.summaryRoot = ''; node.dataset.resultIntroductionRoot = ''; return node;
  };
  const slots: ResultIntroductionSlots | null = introduction ? { heading: slot('div', 'route-result-head'), facts: slot('div', 'route-facts'), reasons: slot('div', 'route-result-grid'), source: slot('p', 'route-source-note') } : null;
  const host = doc.createElement('span'); host.hidden = true; host.dataset.resultShellRoot = '';
  if (slots) container.replaceChildren(slots.heading, slots.facts, slots.reasons, slots.source, host);
  else container.append(host);
  const active = () => !retired && container.isConnected && host.isConnected && container.contains(host);
  const saveActive = () => active() && !!save && container.contains(save.host) && save.host.isConnected;
  const commitSave = () => { if (saveActive() && save && !['saving', 'saved'].includes(save.feedback.snapshot().phase)) save.callbacks.onSave(); };
  // Flow navigation intentionally forwards global save/reset actions to this toolbar,
  // even while its page is hidden. Keep these global proxies, but respect real locks.
  const onSave = () => { if (save && !save.host.closest('[inert],fieldset[disabled]')) commitSave(); };
  const onRestart = () => { if (saveActive() && save && !save.host.closest('[inert],fieldset[disabled]') && save.feedback.snapshot().phase !== 'saving') save.callbacks.onRestart(); };
  const paint = () => {
    if (!active()) return;
    roots.render(host, <ResultShell introduction={introduction} slots={slots} save={save ? { host: save.host, state: save.feedback.snapshot(), data: save.data, onSave, onRestart } : null} />);
  };
  const binding = {
    active,
    updateFacts(value: ResultFactPatch): boolean {
      if (!active() || !introduction || !slots || !container.contains(slots.facts)) return false;
      const patch = resultFactPatchSchema.parse(value), facts = { ...introduction.facts };
      for (const key of factKeys) if (patch[key] !== undefined) facts[key] = { ...facts[key], value: patch[key] };
      introduction = { ...introduction, facts }; paint(); return true;
    },
    attachSave(feedback: SaveFeedback, data: SaveControlsData, callbacks: ResultSaveActions): HTMLElement | null {
      if (!active()) return null;
      if (!save) {
        const actions = doc.createElement('div'); actions.className = 'route-result-actions';
        const target = doc.createElement('div'); target.dataset.summaryRoot = ''; target.dataset.saveControlsRoot = ''; target.style.display = 'contents';
        actions.append(target); container.append(actions); save = { feedback, data, callbacks, actions, host: target };
      } else save = { ...save, feedback, data, callbacks };
      unsubscribe(); unsubscribe = feedback.subscribe(paint); paint(); return save.actions;
    },
    // A visible sidebar may save while the main toolbar is on another flow page.
    saving() { return saveActive() && save ? { feedback: save.feedback, data: save.data, onSave: commitSave } : null; },
  };
  roots.cleanup(host, () => { retired = true; unsubscribe(); unsubscribe = () => {}; save = null; introduction = null; if (bindings.get(container) === binding) bindings.delete(container); });
  bindings.set(container, binding); paint(); return binding;
}
export function resultShellFor(container: HTMLElement) { const binding = bindings.get(container); return binding?.active() ? binding : null; }
