import { useLayoutEffect, useRef, useState } from 'react';
import { z } from 'zod';

export const studyTimingSchema = z.object({
  months: z.number().int().nullable(), allowed: z.array(z.number().int().positive()).min(1).max(16),
  language: z.boolean(), durationLabel: z.string(), month: z.string(), description: z.string(),
  start: z.string(), startLabel: z.string(), dateHint: z.string(), dateLater: z.string(),
  copy: z.object({ title: z.string(), languageLabel: z.string(), details: z.string(), history: z.string(), next: z.string(), source: z.string(), checked: z.string(), revise: z.string(), invalid: z.string() }),
});
export type StudyTimingData = z.infer<typeof studyTimingSchema>;
export function studyTimingState(data: StudyTimingData) {
  return { invalid: data.months === null || !data.allowed.includes(data.months), value: data.months === null ? '' : String(data.months), label: data.language ? data.copy.languageLabel : data.durationLabel };
}

/** Native form events/values remain compatible with the existing calculator controller. */
export function StudyDurationField({ data }: { data: StudyTimingData }) {
  const select = useRef<HTMLSelectElement>(null), state = studyTimingState(data), allowed = data.allowed.join(',');
  useLayoutEffect(() => {
    const field = select.current; if (!field) return;
    if (field.value !== state.value) field.value = state.value;
    field.setCustomValidity(state.invalid ? data.copy.invalid : '');
  }, [state.value, state.invalid, allowed, data.copy.invalid]);
  return <><span>{state.label}</span><select ref={select} id="study-months" name="months" aria-describedby="study-duration-hint" aria-invalid={state.invalid}>
    {state.invalid && <option key="previous" value={state.value} disabled>{data.months ?? '—'} {data.month} {data.copy.revise}</option>}
    {data.allowed.map(months => <option key={months} value={months}>{months} {data.month}</option>)}
  </select></>;
}
export function StudyArrivalField({ data, onLater }: { data: StudyTimingData; onLater: () => void }) {
  const input = useRef<HTMLInputElement>(null), [invalid, setInvalid] = useState(false);
  useLayoutEffect(() => {
    const field = input.current; if (!field) return;
    if (field.value !== data.start) field.value = data.start;
    setInvalid(!field.validity.valid);
  }, [data.start]);
  return <><span>{data.startLabel}</span><input ref={input} id="study-start" name="start" type="month" min="2000-01" max="2099-12" defaultValue={data.start}
    aria-describedby="study-start-hint" aria-invalid={invalid} onInput={event => setInvalid(!event.currentTarget.validity.valid)} />
    <small id="study-start-hint">{data.dateHint}</small><button type="button" className="study-date-clear" data-date-later hidden={!data.start} onClick={event => {
      if (!event.currentTarget.disabled && !event.currentTarget.closest<HTMLFieldSetElement>('fieldset')?.disabled && data.start) onLater();
    }}>{data.dateLater}</button></>;
}
export function StudyDurationNotice({ data }: { data: StudyTimingData }) {
  const state = studyTimingState(data), c = data.copy;
  return <><strong data-duration-title hidden={!data.language}>{c.title}</strong><p data-duration-description>{data.description}</p>
    <details hidden={!data.language}><summary>{c.details}</summary><p>{c.history}</p><p>{c.next}</p><a href="https://www.moj.go.jp/isa/applications/resources/nyuukokukanri07_00159.html" target="_blank" rel="noopener noreferrer">{c.source}</a><small>{c.checked}</small></details>
    <p className="study-duration-error" role="status" hidden={!state.invalid}>{c.invalid}</p></>;
}
