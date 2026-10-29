import { useLayoutEffect, useRef, useState } from 'react';
import { z } from 'zod';

export const studyMoneyNames = ['tuition', 'rent', 'living', 'flight', 'setup', 'funds', 'reserve'] as const;
export type StudyMoneyName = typeof studyMoneyNames[number];
const fieldSchema = z.object({ label: z.string(), initial: z.number().finite().nullable(), help: z.string() });
export const studyMoneySchema = z.object({
  limit: z.number().int().positive().safe(), placeholder: z.string(),
  fields: z.object({ tuition: fieldSchema, rent: fieldSchema, living: fieldSchema, flight: fieldSchema, setup: fieldSchema, funds: fieldSchema, reserve: fieldSchema }).strict(),
});
export type StudyMoneyData = z.infer<typeof studyMoneySchema>;
export const moneyFieldInvalid = (field: HTMLInputElement) => field.value !== '' && !field.validity.valid;

/** The existing form controller owns amounts. React never replaces an invalid draft with model null. */
export function StudyMoneyField({ name, data, readOnly }: { name: StudyMoneyName; data: StudyMoneyData; readOnly: boolean }) {
  const info = data.fields[name], field = useRef<HTMLInputElement>(null), first = useRef(info.initial ?? ''), [invalid, setInvalid] = useState(false);
  const validate = () => { if (field.current) setInvalid(moneyFieldInvalid(field.current)); };
  useLayoutEffect(validate);
  return <><span>{info.label}</span><input ref={field} id={`study-${name}`} name={name} type="number" inputMode="numeric" min="0" max={name === 'reserve' ? 100 : data.limit} step="1"
    defaultValue={first.current} placeholder={data.placeholder} required readOnly={readOnly} aria-invalid={invalid} aria-describedby={info.help ? `study-${name}-hint` : undefined} onInput={validate} onChange={validate} />
    {info.help && <small id={`study-${name}-hint`}>{info.help}</small>}</>;
}
