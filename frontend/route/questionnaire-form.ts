import { createQuestionnaireRuntime } from './questionnaire-runtime';
import type { QuestionnaireQuiz, QuestionnaireRuntimePorts } from './questionnaire-runtime';
import { isQuestionnaireField, questionnaireFields } from './questionnaire-policy';
import type { AnswerPatch, QuestionnaireField, QuestionnaireValues } from './questionnaire-policy';

interface NativeQuiz extends QuestionnaireQuiz { fields: () => readonly (HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)[] }
type FormPorts = Omit<QuestionnaireRuntimePorts, 'values' | 'patch' | 'profile' | 'nativeValid' | 'quiz' | 'change'> & { continueLocal: () => void };
type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const bindings = new WeakMap<HTMLFormElement, ReturnType<typeof bind>>(), retiredForms = new WeakSet<HTMLFormElement>();
function bind(form: HTMLFormElement, quiz: NativeQuiz, ports: FormPorts) {
  const view = form.ownerDocument.defaultView; if (!view) throw new Error('Questionnaire document has no window');
  let retired = false;
  const field = (name: string) => form.elements.namedItem(name);
  const read = (name: string) => { const value = field(name); return value && 'value' in value && typeof value.value === 'string' ? value.value : ''; };
  const control = (name: string): NativeControl => {
    const value = field(name);
    if (value instanceof view.HTMLInputElement || value instanceof view.HTMLSelectElement || value instanceof view.HTMLTextAreaElement) return value;
    throw new Error(`Missing native questionnaire control: ${name}`);
  };
  function patch(values: AnswerPatch) {
    for (const [name, value] of Object.entries(values)) {
      if (!isQuestionnaireField(name) || typeof value !== 'string') continue;
      const target = field(name); if (!target || !('value' in target)) throw new Error(`Missing questionnaire answer: ${name}`);
      target.value = value;
    }
  }
  const runtime = createQuestionnaireRuntime({ ...ports, quiz,
    active: () => !retired && form.isConnected && !form.hidden && !form.hasAttribute('inert') && ports.active(),
    values: (): QuestionnaireValues => Object.fromEntries(questionnaireFields.map(name => [name, read(name)])), patch,
    change: name => control(name).dispatchEvent(new view.Event('change', { bubbles: true })),
    profile(profile) {
      const relocation = form.querySelector<HTMLElement>('[data-relocation-profile]'), travel = form.querySelector<HTMLElement>('[data-travel-profile]');
      if (!relocation || !travel) throw new Error('Questionnaire profile hosts are missing');
      relocation.hidden = profile.travel; travel.hidden = !profile.travel;
      for (const select of relocation.querySelectorAll('select')) { select.disabled = profile.travel; select.required = !profile.travel; }
      for (const item of travel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select')) { item.disabled = !profile.travel; item.required = profile.travel; }
      for (const state of profile.controls) { const target = control(state.name); target.disabled = state.disabled; target.required = state.required; }
      const label = control('studyTarget').closest('label'); if (label) label.hidden = control('studyTarget').disabled;
    },
    nativeValid: () => quiz.fields().filter(item => !item.disabled && item.required).every(item => item.type === 'radio' ? !!read(item.name) : !!item.value && item.checkValidity()),
  });
  const name = (event: Event): QuestionnaireField | undefined => {
    const target = event.target;
    return (target instanceof view.HTMLInputElement || target instanceof view.HTMLSelectElement || target instanceof view.HTMLTextAreaElement) && target.form === form && isQuestionnaireField(target.name) ? target.name : undefined;
  };
  const capture = () => ports.continueLocal(), change = (event: Event) => { runtime.change(name(event)); }, input = (event: Event) => { runtime.input(name(event)); };
  const education = (event: Event) => { runtime.educationStudy('detail' in event ? event.detail : undefined); };
  const submit = (event: Event) => { event.preventDefault(); ports.continueLocal(); runtime.advance(); };
  for (const event of ['input', 'change', 'click', 'educationStudy']) form.addEventListener(event, capture, true);
  form.addEventListener('change', change); form.addEventListener('input', input); form.addEventListener('educationStudy', education); form.addEventListener('submit', submit);
  return Object.freeze({ ...runtime, destroy() {
    if (retired) return; retired = true; runtime.destroy(); retiredForms.add(form); bindings.delete(form);
    for (const event of ['input', 'change', 'click', 'educationStudy']) form.removeEventListener(event, capture, true);
    form.removeEventListener('change', change); form.removeEventListener('input', input); form.removeEventListener('educationStudy', education); form.removeEventListener('submit', submit);
  } });
}
export function mountQuestionnaireForm(form: HTMLFormElement, quiz: NativeQuiz, ports: FormPorts) {
  if (retiredForms.has(form)) return null;
  const existing = bindings.get(form); if (existing) return existing;
  const binding = bind(form, quiz, ports); bindings.set(form, binding); return binding;
}
