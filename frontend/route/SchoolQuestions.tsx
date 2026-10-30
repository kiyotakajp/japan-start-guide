import { createPortal } from 'react-dom';
import { z } from 'zod';
import { SchoolPicker } from './SchoolPicker';
import type { SchoolPickerProps } from './SchoolPicker';
import { schoolPickerSchema } from './school-choice';
import type { SchoolPickerData } from './school-choice';

export const schoolQuestionModes = ['language', 'institution'] as const;
export type SchoolQuestionMode = typeof schoolQuestionModes[number];
export const schoolQuestionsSchema = z.object({ language: schoolPickerSchema, institution: schoolPickerSchema })
  .refine(data => data.language.kind === 'language' && data.institution.kind !== 'language', 'School question kind does not match its slot');
export type SchoolQuestionsData = z.infer<typeof schoolQuestionsSchema>;
export type SchoolQuestionActions = Omit<SchoolPickerProps, 'data'>;
export interface SchoolQuestionSlot { mode: SchoolQuestionMode; step: HTMLElement; fields: HTMLElement; picker: HTMLElement }
export const schoolQuestionNames = {
  language: { value: 'languageSchool', filter: 'languageSchoolCity' },
  institution: { value: 'educationInstitution', filter: 'educationInstitutionCity' },
} as const;
export const schoolQuestionChoices = (mode: SchoolQuestionMode, data: SchoolPickerData) => data.choices.filter(choice => mode === 'language' ? choice.type === 'language' : choice.type !== 'language');

export function SchoolQuestionFields({ mode, data }: { mode: SchoolQuestionMode; data: SchoolPickerData }) {
  const names = schoolQuestionNames[mode];
  return <><select name={names.value} hidden aria-label={data.title} defaultValue="" disabled={data.disabled}>
    <option value="">{data.copy.pending}</option>{mode === 'language' && <option value="later">{data.copy.later}</option>}
    {schoolQuestionChoices(mode, data).map(choice => <option key={choice.value} value={choice.value}>{choice.name} · {choice.cityLabel}</option>)}
  </select><input type="hidden" name={names.filter} disabled={data.disabled} /></>;
}
/** One root owns both native draft controls and picker bodies; frame headings have separate native hosts. */
export function SchoolQuestions({ slots, data, shown, actions }: { slots: readonly SchoolQuestionSlot[]; data: SchoolQuestionsData; shown: Readonly<Record<SchoolQuestionMode, boolean>>; actions: Record<SchoolQuestionMode, SchoolQuestionActions> }) {
  return <><input type="hidden" name="educationBasis" /><input type="hidden" name="educationWorkTarget" />
    {slots.flatMap(slot => [
      createPortal(<SchoolQuestionFields mode={slot.mode} data={data[slot.mode]} />, slot.fields, `${slot.mode}-fields`),
      createPortal(shown[slot.mode] ? <SchoolPicker data={data[slot.mode]} {...actions[slot.mode]} /> : null, slot.picker, `${slot.mode}-picker`),
    ])}</>;
}
