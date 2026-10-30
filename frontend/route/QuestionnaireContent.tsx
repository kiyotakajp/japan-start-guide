import { createPortal } from 'react-dom';
import { z } from 'zod';
import { AnswerChoices, AnswerTrail, OptionalAnswerControl, answerTrailSchema, isBasicChoice, optionalFields } from './QuizControls';
import type { OptionalField, ShortcutMonths } from './QuizControls';
import { WorkPathPicker, workChoiceSchema } from './WorkPathPicker';
import { WorkSectorPicker, sectorChoiceSchema } from './WorkSectorPicker';
import { EducationNotice } from './education';
import { questionIds } from './questionnaire';
import type { QuestionId } from './questionnaire';
import { questionnaireSelectNames } from './QuestionnaireFields';
import type { QuestionnaireSelectName } from './QuestionnaireFields';

export const questionnaireContentCopySchema = z.object({ language: z.enum(['ru', 'en', 'jp']), work: workChoiceSchema, sectors: sectorChoiceSchema });
export type QuestionnaireContentCopy = z.infer<typeof questionnaireContentCopySchema>;
const choice = z.object({ title: z.string(), value: z.string(), disabled: z.boolean(), options: z.array(z.tuple([z.string(), z.string()])).max(128)
  .refine(options => new Set(options.map(([id]) => id)).size === options.length, 'Duplicate questionnaire choice') });
export const questionnaireContentSchema = z.object({
  question: z.enum(questionIds), choices: z.record(z.enum(questionnaireSelectNames), choice),
  education: z.object({ goal: z.string(), workTarget: z.string(), studyTarget: z.string(), education: z.string(), educationBasis: z.string(), educationWorkTarget: z.string() }),
  optional: z.record(z.enum(optionalFields), z.object({ unknown: z.boolean(), disabled: z.boolean(), label: z.string(), monthsLabel: z.string() })),
  trail: answerTrailSchema,
});
export type QuestionnaireContentData = z.infer<typeof questionnaireContentSchema>;
export interface QuestionnaireContentSlots {
  choices: Readonly<Record<QuestionnaireSelectName, HTMLElement>>; optional: Readonly<Record<OptionalField, HTMLElement>>;
  education: HTMLElement; trail: HTMLElement;
}
export interface QuestionnaireContentHandlers {
  choose: (name: QuestionnaireSelectName, value: string) => void; unknown: (name: OptionalField) => void;
  month: (months: ShortcutMonths) => void; education: (action: string) => void; edit: (question: QuestionId) => void;
}
/** Question bodies share one React root. Native answer fields and frame hosts keep their existing owners. */
export function QuestionnaireContent({ slots, copy, data, actions }: { slots: QuestionnaireContentSlots; copy: QuestionnaireContentCopy; data: QuestionnaireContentData; actions: QuestionnaireContentHandlers }) {
  return <>{questionnaireSelectNames.map(name => {
    const state = data.choices[name], choose = (value: string) => actions.choose(name, value);
    return createPortal(isBasicChoice(name) ? <AnswerChoices name={name} {...state} onChoose={choose} />
      : name === 'workTarget' ? <WorkPathPicker data={copy.work} language={copy.language} value={state.value} disabled={state.disabled} compact={false} onChoose={choose} />
        : <WorkSectorPicker data={copy.sectors} value={state.value} disabled={state.disabled} onChoose={choose} />, slots.choices[name], name);
  })}
    {optionalFields.map(name => createPortal(<OptionalAnswerControl data={{ field: name, visible: data.question === name, ...data.optional[name] }} onUnknown={() => actions.unknown(name)} onMonth={actions.month} />, slots.optional[name], `optional-${name}`))}
    {createPortal(<EducationNotice answers={data.education} language={copy.language} onAction={actions.education} />, slots.education, 'education')}
    {createPortal(<AnswerTrail data={data.trail} onEdit={actions.edit} />, slots.trail, 'trail')}
  </>;
}
