import { createPortal } from 'react-dom';
import { z } from 'zod';

export const questionnaireSelectNames = ['age', 'workTarget', 'workSector', 'education', 'japanese', 'studyTeaching', 'english', 'studyTarget', 'experience', 'travelStyle', 'city', 'companions'] as const;
export const questionnaireInputNames = ['tripDays', 'budget', 'targetDate'] as const;
export const questionnaireFieldNames = [...questionnaireSelectNames, ...questionnaireInputNames] as const;
export type QuestionnaireSelectName = typeof questionnaireSelectNames[number];
export type QuestionnaireFieldName = typeof questionnaireFieldNames[number];
const choices = z.array(z.tuple([z.string().min(1), z.string()])).max(128)
  .refine(value => new Set(value.map(([id]) => id)).size === value.length, 'Duplicate questionnaire choice');
export const questionnaireFieldsSchema = z.object({
  prompt: z.string(), labels: z.record(z.enum(questionnaireFieldNames), z.string()),
  options: z.record(z.enum(questionnaireSelectNames), choices),
});
export type QuestionnaireFieldsData = z.infer<typeof questionnaireFieldsSchema>;
export type QuestionnaireFieldSlot = { name: QuestionnaireFieldName; host: HTMLLabelElement };
export const isQuestionnaireSelect = (name: QuestionnaireFieldName): name is QuestionnaireSelectName => questionnaireSelectNames.some(value => value === name);
const labelIds: Partial<Record<QuestionnaireFieldName, string>> = {
  workTarget: 'routeWorkTargetLabel', workSector: 'routeWorkSectorLabel', studyTeaching: 'routeTeachingLabel', english: 'routeEnglishLabel', studyTarget: 'routeStudyTargetLabel',
};

/** Native values are the existing form's answer store, not duplicated React state. */
export function QuestionnaireField({ name, data }: { name: QuestionnaireFieldName; data: QuestionnaireFieldsData }) {
  const id = `route-answer-${name}`, labelId = labelIds[name] ?? `${id}-label`;
  return <><span id={labelId}>{data.labels[name]}</span>{isQuestionnaireSelect(name)
    ? <select id={id} name={name} aria-labelledby={labelId} data-route-options={name === 'studyTarget' ? undefined : name}
      defaultValue={['studyTarget', 'workTarget', 'workSector'].includes(name) ? 'undecided' : ''} required={!['workTarget', 'workSector', 'studyTeaching', 'english', 'studyTarget'].includes(name)} disabled={name === 'travelStyle'}>
      {name !== 'studyTarget' && <option value="">{data.prompt}</option>}
      {data.options[name].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
    : name === 'targetDate' ? <input id={id} name={name} aria-labelledby={labelId} type="month" required />
      : <input id={id} name={name} aria-labelledby={labelId} type="number" inputMode="numeric" min={name === 'budget' ? 0 : 1}
        max={name === 'budget' ? 50000000 : 60} step={1} placeholder={name === 'budget' ? '800000' : undefined} required disabled={name === 'tripDays'} />}</>;
}
export function QuestionnaireFields({ slots, data }: { slots: readonly QuestionnaireFieldSlot[]; data: QuestionnaireFieldsData }) {
  return slots.map(({ name, host }) => createPortal(<QuestionnaireField name={name} data={data} />, host, name));
}
