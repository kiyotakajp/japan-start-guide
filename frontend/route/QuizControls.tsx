import { useRef, useState } from 'react';
import { z } from 'zod';
import { questionIds } from './questionnaire';
import type { QuestionId } from './questionnaire';

export const basicChoiceNames = ['age', 'education', 'japanese', 'studyTeaching', 'english', 'studyTarget', 'experience', 'travelStyle', 'city', 'companions'] as const;
export type BasicChoiceName = typeof basicChoiceNames[number];
export const isBasicChoice = (name: string): name is BasicChoiceName => basicChoiceNames.some(field => field === name);
interface ChoiceProps {
  name: BasicChoiceName; value: string; options: readonly (readonly [string, string])[];
  disabled: boolean; onChoose: (value: string) => void;
}
export function AnswerChoices({ name, value, options, disabled, onChoose }: ChoiceProps) {
  return <>{options.filter(([id]) => id && (name !== 'education' || id !== 'school' || value === 'school')).map(([id, title]) =>
    <button key={id} type="button" className="quiz-option" data-quiz-value={id} aria-pressed={value === id} disabled={disabled} onClick={() => { if (!disabled) onChoose(id); }}>{title}</button>
  )}</>;
}

export const optionalFields = ['budget', 'targetDate', 'tripDays'] as const;
export type OptionalField = typeof optionalFields[number];
export const shortcutMonths = [6, 12, 24] as const;
export type ShortcutMonths = typeof shortcutMonths[number];
export const optionalControlSchema = z.object({
  field: z.enum(optionalFields), visible: z.boolean(), disabled: z.boolean(), unknown: z.boolean(), label: z.string(), monthsLabel: z.string(),
});
export type OptionalControlData = z.infer<typeof optionalControlSchema>;
export interface OptionalControlProps {
  data: OptionalControlData; onUnknown: () => void; onMonth: (months: ShortcutMonths) => void;
}
export function OptionalAnswerControl({ data, onUnknown, onMonth }: OptionalControlProps) {
  return <>
    {data.field === 'targetDate' && <div className="quiz-shortcuts" hidden={!data.visible}>{shortcutMonths.map(months =>
      <button key={months} type="button" data-quiz-months={months} disabled={data.disabled} onClick={() => { if (!data.disabled) onMonth(months); }}>{data.monthsLabel.replace('{n}', String(months))}</button>
    )}</div>}
    <button type="button" className="quiz-skip" data-quiz-unknown={data.field} hidden={!data.visible} disabled={data.disabled} aria-pressed={data.unknown} onClick={() => { if (!data.disabled) onUnknown(); }}>{data.label}</button>
  </>;
}
/** A browser-local calendar month, not an admission date or a fixed-day approximation. */
export function monthShortcut(now: Date, months: number): string | null {
  if (!Number.isFinite(now.getTime()) || !shortcutMonths.some(value => value === months)) return null;
  const total = now.getFullYear() * 12 + now.getMonth() + months, year = Math.floor(total / 12);
  return year >= 2000 && year <= 2099 ? `${year}-${String(total % 12 + 1).padStart(2, '0')}` : null;
}

export const answerTrailSchema = z.object({
  hidden: z.boolean(), disabled: z.boolean(), title: z.string(), edit: z.string(), unknown: z.string(),
  entries: z.array(z.object({ id: z.enum(questionIds), question: z.string(), value: z.string() })).max(questionIds.length),
});
export type AnswerTrailData = z.infer<typeof answerTrailSchema>;
export interface AnswerTrailProps { data: AnswerTrailData; onEdit: (question: QuestionId) => void }
export function AnswerTrail({ data, onEdit }: AnswerTrailProps) {
  const [open, setOpen] = useState(false), disclosure = useRef<HTMLDetailsElement>(null);
  return <details ref={disclosure} className="quiz-trail" hidden={data.hidden} open={open} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{data.title}</summary><div>{data.entries.map(entry =>
      <button key={entry.id} type="button" data-quiz-edit={entry.id} disabled={data.disabled} aria-label={`${data.edit}: ${entry.question} ${entry.value}`} onClick={() => {
        if (data.disabled) return;
        // A quick click can precede the native toggle event. Close before the host
        // changes question, even if React has not observed the open state yet.
        if (disclosure.current) disclosure.current.open = false;
        setOpen(false); onEdit(entry.id);
      }}><span>{entry.question}</span><strong>{entry.value || data.unknown}</strong></button>
    )}</div>
  </details>;
}
