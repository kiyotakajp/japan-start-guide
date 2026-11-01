import { z } from 'zod';

export const housingStages = ['first', 'second', 'work'] as const;
export const housingTypes = ['dorm', 'share', 'apartment'] as const;
export const housingBuffers = [1, 3, 6, 12, 24] as const;
export const housingCosts = ['rent', 'utilities', 'management', 'monthly', 'setup', 'upfront', 'renewal', 'total'] as const;
export type HousingStage = typeof housingStages[number];
export type HousingType = typeof housingTypes[number];
export type HousingBuffer = typeof housingBuffers[number];
const text = z.string(), amount = z.number().finite().nonnegative();
const copyKeys = ['type', 'months', 'rent', 'utilities', 'management', 'monthly', 'setup', 'upfront', 'renewal', 'total', 'move', 'shipment', 'ticket', 'noMove', 'formula', 'note', 'basis', 'method', 'movingNote', 'source', 'moveSource', 'feesSource', 'work', 'adjust', 'period', 'pending', 'legacy', 'missing', 'gap'] as const;
const strings = Object.fromEntries(copyKeys.map(key => [key, text])) as { [Key in typeof copyKeys[number]]: typeof text };
const moving = z.object({ total: amount, shipment: amount, ticket: amount });
const stage = z.object({
  key: z.enum(housingStages), type: z.enum(housingTypes), city: text, cityLabel: text, fromLabel: text,
  months: z.number().int().positive().max(72), start: text, end: text.nullable(),
  rent: amount, utilities: amount, management: amount, monthly: amount, setup: amount, upfront: amount, renewal: amount, total: amount,
  source: text, checked: text, basis: text, note: text.nullable(), moving: moving.nullable(),
});
/** Presentation only. Typed housing arithmetic/projection borrows the existing continuation/calendar rules. */
export const journeyHousingSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']), busy: z.boolean(),
  copy: z.object({ ...strings, names: z.tuple([text, text, text]), types: z.tuple([text, text, text]) }),
  design: z.object({ convert: text, stage: text, estimate: text, caution: text, housing: text }),
  stages: z.array(stage).max(3), incomplete: z.boolean(), approximate: z.boolean(), overlap: text.nullable(), total: amount,
  gap: z.object({ months: z.number().int().nonnegative(), amount }).nullable(),
  sources: z.array(z.object({ title: text, href: text })),
}).superRefine((value, context) => {
  if (new Set(value.stages.map(stage => stage.key)).size !== value.stages.length || value.stages.some((stage, index) => index && housingStages.indexOf(stage.key) <= housingStages.indexOf(value.stages[index - 1]!.key))) context.addIssue({ code: 'custom', message: 'Invalid housing stage identities/order' });
  if (value.stages.some(stage => stage.key === 'work' && !housingBuffers.includes(stage.months as HousingBuffer))) context.addIssue({ code: 'custom', message: 'Invalid post-study buffer' });
});
export type JourneyHousingData = z.infer<typeof journeyHousingSchema>;
export interface JourneyHousingActions {
  type: (stage: HousingStage, value: HousingType) => void;
  buffer: (months: HousingBuffer) => void;
  busy: () => boolean;
}
