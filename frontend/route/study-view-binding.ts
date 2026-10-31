import { createStudyView } from './study-view';
import type { StudyViewConfig, StudyViewEffects, StudyViewReport, StudyViewState } from './study-view';
import { studyPlanShellFor } from './study-plan-shell-binding';

export type StudyViewPorts = Omit<StudyViewEffects, 'clearTuition' | 'receipt' | 'visibility' | 'invalid' | 'report'> & {
  hasReceipt: () => boolean; receipt: () => void;
  report: (host: HTMLElement, view: StudyViewReport) => void;
};
const bindings = new WeakMap<HTMLFormElement, ReturnType<typeof bindStudyView>>();

/** Native validation/visibility adapter; every field and output keeps its owner. */
export function bindStudyView(form: HTMLFormElement, state: StudyViewState, config: StudyViewConfig, ports: StudyViewPorts) {
  const shell = studyPlanShellFor(form);
  if (!shell) throw Error('Study view needs a live shell');
  if (bindings.has(form)) throw Error('Study view is already mounted');
  const win = form.ownerDocument.defaultView!, tuition = form.elements.namedItem('tuition');
  const expenses = form.querySelectorAll('fieldset')[1], timeline = shell.section.querySelector<HTMLElement>('.study-timeline'), target = shell.section.querySelector<HTMLElement>('.study-budget');
  if (!(tuition instanceof win.HTMLInputElement) || !expenses || !timeline || !target) throw Error('Study view targets are missing');
  const controller = createStudyView(state, config, {
    ...ports,
    clearTuition() { tuition.value = ''; },
    receipt(chosen) {
      const available = ports.hasReceipt();
      shell.receipt.hidden = !chosen || !available;
      if (chosen && available) ports.receipt();
    },
    visibility(chosen, confirmed) { shell.update({ chosen, confirmed }); expenses.hidden = !chosen; timeline.hidden = !chosen; },
    invalid() {
      const inputs = [...form.querySelectorAll('input')].filter(field => !field.closest('.housing-guide'));
      const invalid = inputs.filter(field => field.value !== '' && !field.validity.valid);
      for (const field of inputs) if (!field.closest('[data-study-timing-root],[data-budget-controls-root],[data-study-money-root]')) field.setAttribute('aria-invalid', String(invalid.includes(field)));
      return invalid.length > 0;
    },
    report(view) { ports.report(target, view); },
  }, () => shell.active() && form.isConnected);
  let unsubscribe = () => {};
  const binding = { update: controller.update, destroy() { controller.destroy(); unsubscribe(); if (bindings.get(form) === binding) bindings.delete(form); } };
  bindings.set(form, binding); unsubscribe = shell.onRetire(binding.destroy);
  return binding;
}
