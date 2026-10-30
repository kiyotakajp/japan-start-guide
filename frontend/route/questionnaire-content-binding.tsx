import type { ReactNode } from 'react';
import { QuestionnaireContent, questionnaireContentCopySchema, questionnaireContentSchema } from './QuestionnaireContent';
import type { QuestionnaireContentData, QuestionnaireContentHandlers, QuestionnaireContentSlots } from './QuestionnaireContent';
import { questionnaireSelectNames } from './QuestionnaireFields';
import type { QuestionnaireSelectName } from './QuestionnaireFields';
import { monthShortcut, optionalFields } from './QuizControls';
import type { OptionalField } from './QuizControls';
import type { QuestionId } from './questionnaire';

export interface QuestionnaireContentActions { editable: () => boolean; education: (action: string) => void; edit: (question: QuestionId) => void }
export interface ContentRootPorts { render: (host: HTMLElement, node: ReactNode) => void; cleanup: (host: HTMLElement, retire: () => void) => void }
const bindings = new WeakMap<HTMLFormElement, ReturnType<typeof bind>>(), retiredForms = new WeakSet<HTMLFormElement>();
const unknownFlags = { budget: 'budgetUnknown', targetDate: 'targetUnknown', tripDays: 'tripDaysUnknown' } as const;

function bind(form: HTMLFormElement, value: unknown, callbacks: QuestionnaireContentActions, roots: ContentRootPorts) {
  let copy = questionnaireContentCopySchema.parse(value), data: QuestionnaireContentData | null = null, retired = false;
  const doc = form.ownerDocument, view = doc.defaultView; if (!view) throw new Error('Questionnaire content needs a window');
  const maybeField = (name: string) => {
    const node = form.elements.namedItem(name);
    if (node instanceof view.HTMLSelectElement || node instanceof view.HTMLInputElement) return node;
    return null;
  };
  const field = (name: string) => { const node = maybeField(name); if (!node) throw new Error(`Missing questionnaire field: ${name}`); return node; };
  const slot = (name: string) => {
    const nodes = form.querySelectorAll<HTMLElement>(`[data-questionnaire-content="${name}"]`), node = nodes[0];
    if (nodes.length !== 1 || !node || node.closest('form') !== form || node.childNodes.length) throw new Error(`Missing or occupied questionnaire content slot: ${name}`);
    return node;
  };
  const slots: QuestionnaireContentSlots = {
    choices: Object.fromEntries(questionnaireSelectNames.map(name => [name, slot(name)])) as Record<QuestionnaireSelectName, HTMLElement>,
    optional: Object.fromEntries(optionalFields.map(name => [name, slot(`optional-${name}`)])) as Record<OptionalField, HTMLElement>,
    education: slot('education-notice'), trail: slot('trail'),
  };
  const steps = [...form.querySelectorAll<HTMLElement>('[data-route-step]')], labels = [...form.querySelectorAll<HTMLLabelElement>('[data-questionnaire-field]')], advice = form.querySelector<HTMLElement>('#routeLanguageAdvice');
  if (!advice || !steps.length) throw new Error('Questionnaire layout hosts are missing');
  const controls = [...questionnaireSelectNames, ...optionalFields, ...Object.values(unknownFlags)].map(field);
  const host = doc.createElement('span'); host.hidden = true; host.dataset.questionnaireContentRoot = ''; form.append(host);
  const active = () => !retired && form.isConnected && host.isConnected && !!form.elements.namedItem('goal') && controls.every(control => control.isConnected && control.form === form);
  const live = () => active() && !!data && !form.hidden && !form.hasAttribute('inert') && !form.closest<HTMLFieldSetElement>('fieldset')?.disabled && callbacks.editable();
  const visibleField = (name: QuestionnaireSelectName | OptionalField) => {
    const control = maybeField(name), body = (optionalFields as readonly string[]).includes(name) ? slots.optional[name as OptionalField] : slots.choices[name as QuestionnaireSelectName];
    return live() && data?.question === name && form.dataset.quizQuestion === name && !!control && !control.matches(':disabled') && !body.closest('[hidden],[inert]');
  };
  const change = (name: string) => field(name).dispatchEvent(new view.Event('change', { bubbles: true }));
  const actions: QuestionnaireContentHandlers = {
    choose(name, value) {
      if (!visibleField(name) || slots.choices[name].hidden) return;
      const select = field(name); if (!(select instanceof view.HTMLSelectElement) || !value || ![...select.options].some(option => option.value === value && !option.disabled)) return;
      select.value = value; change(name);
    },
    unknown(name) {
      if (!visibleField(name)) return;
      field(name).value = ''; field(unknownFlags[name]).value = 'true'; field(name).required = false;
      // Preserve the explicit unknown flag: this is not a typed number/month edit.
      form.dispatchEvent(new view.Event('change', { bubbles: true }));
    },
    month(months) { if (!visibleField('targetDate')) return; const value = monthShortcut(new Date(), months); if (value) { field('targetDate').value = value; change('targetDate'); } },
    education(action) { if (live() && data?.question === 'education' && !slots.education.closest('[hidden],[inert]')) callbacks.education(action); },
    edit(question) { if (live() && data && !data.trail.hidden && !data.trail.disabled && data.trail.entries.some(entry => entry.id === question)) callbacks.edit(question); },
  };
  const paint = () => { if (data) roots.render(host, <QuestionnaireContent slots={slots} copy={copy} data={data} actions={actions} />); };
  const binding = {
    active,
    localize(value: unknown) { if (!active()) return false; copy = questionnaireContentCopySchema.parse(value); paint(); return true; },
    update(value: unknown): HTMLElement | null {
      if (!active()) return null;
      const next = questionnaireContentSchema.parse(value), element = next.question === 'goal' ? form.querySelector<HTMLInputElement>('[name="goal"]') : field(next.question);
      const current = element?.closest<HTMLElement>('[data-route-step]'), header = current?.querySelector<HTMLElement>('.route-step-heading');
      if (!current || !steps.includes(current) || !header) throw new Error('Questionnaire question has no layout host');
      data = next; form.dataset.quizQuestion = data.question;
      for (const step of steps) if (step.hidden !== (step !== current)) step.hidden = step !== current;
      for (const label of labels) { const hidden = !label.contains(element!) || element!.tagName === 'SELECT'; if (label.hidden !== hidden) label.hidden = hidden; }
      for (const name of questionnaireSelectNames) {
        const group = slots.choices[name], hidden = name !== data.question; if (group.hidden !== hidden) group.hidden = hidden;
        if (group.getAttribute('aria-label') !== data.choices[name].title) group.setAttribute('aria-label', data.choices[name].title);
      }
      slots.education.hidden = data.question !== 'education';
      for (const name of optionalFields) field(name).required = !data.optional[name].unknown;
      advice.classList.toggle('quiz-off', !['japanese', 'studyTeaching', 'english'].includes(data.question));
      if (data.question !== 'goal' && element!.tagName === 'INPUT') element!.setAttribute('aria-describedby', `quiz-hint-${data.question}`);
      paint(); return header;
    },
    focus() { if (active()) form.querySelector<HTMLElement>('[data-route-step]:not([hidden]) h2')?.focus(); },
    invalidFocus() {
      if (!active() || !data) return;
      const name = data.question, target = name === 'goal' ? form.querySelector<HTMLElement>('[name="goal"]')
        : name === 'languageSchool' || name === 'educationInstitution' ? form.querySelector<HTMLElement>(`[data-school-question="${name === 'languageSchool' ? 'language' : 'institution'}"] [data-school-picker-root] select`)
          : (questionnaireSelectNames as readonly string[]).includes(name) ? slots.choices[name as QuestionnaireSelectName].querySelector<HTMLElement>('button') ?? field(name) : field(name);
      target?.focus();
    },
  };
  roots.cleanup(host, () => { retired = true; data = null; retiredForms.add(form); bindings.delete(form); });
  return binding;
}
export function mountQuestionnaireContent(form: HTMLFormElement, value: unknown, actions: QuestionnaireContentActions, roots: ContentRootPorts) {
  if (retiredForms.has(form)) return null;
  const existing = bindings.get(form); if (existing) return existing;
  const binding = bind(form, value, actions, roots); bindings.set(form, binding); return binding;
}
