import { useLayoutEffect, useRef } from 'react';
import { z } from 'zod';

const optionSchema = z.object({ value: z.string().min(1), label: z.string() });
export const studySchoolSchema = z.object({
  city: z.string(), school: z.string(), cities: z.array(optionSchema), schools: z.array(optionSchema),
  cityLabel: z.string(), schoolLabel: z.string(), cityPlaceholder: z.string(), schoolPlaceholder: z.string(),
  status: z.string(), confirmLabel: z.string(), confirmed: z.boolean(),
});
export type StudySchoolData = z.infer<typeof studySchoolSchema>;

/** Options are projected from the existing catalogue, not a second campus database. */
export function StudySchoolField({ data, kind }: { data: StudySchoolData; kind: 'city' | 'school' }) {
  const field = useRef<HTMLSelectElement>(null), options = kind === 'city' ? data.cities : data.schools;
  const value = options.some(option => option.value === data[kind]) ? data[kind] : '';
  // Uncontrolled native selects preserve existing FormData and programmatic change events.
  useLayoutEffect(() => { if (field.current && field.current.value !== value) field.current.value = value; });
  return <><span>{kind === 'city' ? data.cityLabel : data.schoolLabel}</span>
    <select ref={field} id={`study-${kind}`} name={kind} disabled={kind === 'school' && !options.length} aria-describedby="study-selection-status">
      <option value="">{kind === 'city' ? data.cityPlaceholder : data.schoolPlaceholder}</option>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select></>;
}

export function StudySchoolSelection({ data, onConfirm }: { data: StudySchoolData; onConfirm: () => void }) {
  const canConfirm = !data.confirmed && data.schools.some(option => option.value === data.school);
  return <><p className="study-selection-status" id="study-selection-status" role="status">{data.status}</p>
    <button type="button" className="btn btn-secondary" data-confirm-study-school hidden={!canConfirm} onClick={event => {
      if (canConfirm && !event.currentTarget.disabled && !event.currentTarget.closest<HTMLFieldSetElement>('fieldset')?.disabled) onConfirm();
    }}>{data.confirmLabel}</button></>;
}
