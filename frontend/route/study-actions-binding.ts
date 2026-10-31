import { createStudyActions } from './study-actions';
import type { StudyAction, StudyActionEffects, StudyActionState } from './study-actions';
import { studyPlanShellFor } from './study-plan-shell-binding';

type Field = HTMLInputElement | HTMLSelectElement;
type Ports = Pick<StudyActionEffects, 'numeric' | 'schoolCities' | 'reference' | 'update' | 'notify' | 'noticeCity'>;
const bindings = new WeakMap<HTMLFormElement, ReturnType<typeof bindStudyActions>>();
const fields: Record<StudyAction, readonly string[]> = {
  confirm: ['school', 'city'], housing: ['housing', 'rent'], select: ['city'], later: ['start'], duration: ['months'],
};

/** Native field writes/focus only; React continues to own the controls' children. */
export function bindStudyActions(form: HTMLFormElement, state: StudyActionState, ports: Ports, onEdit: (field: Field) => boolean) {
  const shell = studyPlanShellFor(form);
  if (!shell) throw Error('Study actions need a live shell');
  if (bindings.has(form)) throw Error('Study actions are already mounted');
  const win = form.ownerDocument.defaultView!;
  const fieldFor = (name: string): Field | null => {
    const field = form.elements.namedItem(name);
    return field instanceof win.HTMLInputElement || field instanceof win.HTMLSelectElement ? field : null;
  };
  const editable = (field: Field | null): field is Field => !!field && field.form === form && !field.disabled && !field.closest('[inert],fieldset[disabled]');
  const live = (action: StudyAction) => shell.active() && form.isConnected && fields[action].every(name => editable(fieldFor(name)))
    && (action !== 'confirm' || fieldFor('school')!.value === state.school && fieldFor('city')!.value === state.city);
  const actions = createStudyActions(state, {
    ...ports,
    durationAllowed(months) {
      const field = fieldFor('months');
      return field instanceof win.HTMLSelectElement && [...field.options].some(option => option.value === String(months) && !option.disabled && !option.closest('optgroup[disabled]'));
    },
    write(name, value) {
      const field = fieldFor(name);
      if (!field) throw Error('Missing study action field: ' + name);
      field.value = value;
    },
    edit(name) { const field = fieldFor(name); return editable(field) && onEdit(field); },
    focus(name) { fieldFor(name)?.focus(); },
    scroll() { shell.section.scrollIntoView({ block: 'start', behavior: 'auto' }); },
  }, live);
  let unsubscribe = () => {};
  const binding = { ...actions, destroy() { actions.destroy(); unsubscribe(); if (bindings.get(form) === binding) bindings.delete(form); } };
  bindings.set(form, binding);
  unsubscribe = shell.onRetire(binding.destroy);
  return binding;
}
