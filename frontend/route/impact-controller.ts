import { clone, describe, signature } from './impact-model';
import type { LegacyRouteModels, RouteAnswers } from './impact-model';
import type { ImpactPreviewProps } from './ImpactPreview';
import type { Language } from './languages';

type Trigger = { id: string; name: string | null; school: string | undefined } | null;
type Cancel = (answers: RouteAnswers, stage?: string, trigger?: Trigger) => void;
interface PreviewRenderer { render: (host: HTMLElement, props: ImpactPreviewProps) => void; unmount: (host: HTMLElement) => void }
export function createRouteImpact(models: LegacyRouteModels, renderer: PreviewRenderer) {
  function mount(result: HTMLElement, getAnswers: () => RouteAnswers, language: Language, onCancel: Cancel, busy: () => boolean = () => false) {
    let committed = clone(getAnswers()), pending: { next: RouteAnswers; apply: () => void } | null = null;
    let host: HTMLElement | null = null, queued = false, alive = true;
    let trigger: Trigger = null, stage: string | undefined;
    function removePreview() { if (host) { const previous = host; host = null; renderer.unmount(previous); previous.remove(); } }
    function close(apply = false) {
      if (!pending) return;
      const change = pending; pending = null; removePreview();
      if (!alive) return;
      if (apply && !busy()) { change.apply(); committed = clone(getAnswers()); }
      else onCancel(clone(committed), stage, trigger);
    }
    function show() {
      queued = false;
      if (!alive || !pending) return;
      if (signature(committed) === signature(pending.next)) {
        const change = pending; pending = null; removePreview();
        if (!busy()) { change.apply(); committed = clone(getAnswers()); }
        else onCancel(clone(committed), stage, trigger);
        return;
      }
      if (!host) { host = document.createElement('div'); host.dataset.routeImpactRoot = ''; document.body.append(host); }
      renderer.render(host, { before: describe(models, committed), after: describe(models, pending.next), language, cityLabel: (city, lang) => models.JSGGuideCatalog.cityLabel(city, lang), onApply: () => close(true), onCancel: () => close() });
    }
    function deferMonthInput(event: Event) {
      if (event.target instanceof HTMLInputElement && event.target.type === 'month' && event.target.closest('.study-config, .study-continuation')) event.stopImmediatePropagation();
    }
    result.addEventListener('input', deferMonthInput, true);
    return {
      current: () => clone(pending?.next ?? committed), isPending: () => Boolean(pending),
      remember() { if (alive && !pending) committed = clone(getAnswers()); },
      request(next: RouteAnswers, apply: () => void) {
        if (!alive) return false;
        if (busy()) { onCancel(clone(committed), result.dataset.flowStage); return true; }
        if (!pending && (!committed.studyPlan?.confirmed || signature(committed) === signature(next))) return false;
        if (!pending) {
          stage = result.dataset.flowStage;
          const active = document.activeElement;
          trigger = active instanceof HTMLElement && result.contains(active) ? { id: active.id, name: active.getAttribute('name'), school: active.dataset.studySchool } : null;
        }
        pending = { next: clone(next), apply };
        if (!queued) { queued = true; queueMicrotask(show); }
        return true;
      },
      destroy() { alive = false; pending = null; result.removeEventListener('input', deferMonthInput, true); removePreview(); },
    };
  }
  return Object.freeze({ mount, describe: (answers: RouteAnswers) => describe(models, answers), signature, clone });
}
