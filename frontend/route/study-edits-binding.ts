import { createStudyEdits, isStudyEditField } from './study-edits';
import type { StudyEditEffects, StudyEditField, StudyEditState } from './study-edits';
import { studyPlanShellFor } from './study-plan-shell-binding';

const bindings = new WeakMap<HTMLFormElement, ReturnType<typeof bindStudyEdits>>();
/** Native event adapter only; the existing calculator continues to own values. */
export function bindStudyEdits(form: HTMLFormElement, state: StudyEditState, effects: Omit<StudyEditEffects, 'write'>, onNative: (event: { target: HTMLInputElement | HTMLSelectElement }) => void) {
  const shell = studyPlanShellFor(form); if (!shell) throw Error('Study edits need a live shell');
  if (bindings.has(form)) throw Error('Study edit handlers are already mounted');
  const win = form.ownerDocument.defaultView!;
  const fieldFor = (name: string) => { const field = form.elements.namedItem(name); return field instanceof win.HTMLInputElement || field instanceof win.HTMLSelectElement ? field : null; };
  const live = (value: StudyEditField) => {
    const field = fieldFor(value.name);
    return shell.active() && form.isConnected && !!field && field.form === form && field.value === value.value && !field.disabled && !field.closest('[inert],fieldset[disabled]');
  };
  const edits = createStudyEdits(state, { ...effects, write(name, value) { const field = fieldFor(name); if (!field) throw Error('Missing study field: ' + name); field.value = value === null ? '' : String(value); } }, live);
  const native = (event: Event) => {
    const field = event.target;
    if (!(field instanceof win.HTMLInputElement || field instanceof win.HTMLSelectElement) || event.type === 'input' && field instanceof win.HTMLSelectElement || !isStudyEditField(field) || !live(field)) return;
    onNative({ target: field });
  };
  form.addEventListener('input', native); form.addEventListener('change', native);
  let unsubscribe = () => {};
  const binding = { change: edits.change, destroy() { edits.destroy(); form.removeEventListener('input', native); form.removeEventListener('change', native); unsubscribe(); if (bindings.get(form) === binding) bindings.delete(form); } };
  bindings.set(form, binding); unsubscribe = shell.onRetire(binding.destroy); return binding;
}
