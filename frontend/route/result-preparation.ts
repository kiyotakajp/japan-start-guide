import { z } from 'zod';
import { languageAdviceSchema } from './LanguageAdvice';
import { resultHref } from './ResultIntroduction';
import { normalizePreferences } from '../work/regions';
import type { WorkProfile } from '../work/WorkRegionPicker';

const language = z.enum(['ru', 'en', 'jp']);
export const resultAdviceSchema = z.object({ language, advice: languageAdviceSchema });
const profile = z.object({
  japanese: z.string().optional(), english: z.string().optional(), experience: z.string().optional(),
  education: z.string().optional(), budget: z.number().finite().nullable().optional(),
}).transform(value => {
  const next: WorkProfile = {};
  for (const key of ['japanese', 'english', 'experience', 'education'] as const) if (value[key] !== undefined) next[key] = value[key];
  if (value.budget !== undefined) next.budget = value.budget;
  return next;
});
const rent = z.object({
  city: z.string(), low: z.number().finite().nonnegative(), high: z.number().finite().nonnegative(),
  area: z.string(), checked: z.string(), url: z.string().refine(value => resultHref(value, false) !== null, 'Expected credential-free HTTPS'),
}).refine(value => value.high >= value.low, 'Rent range is reversed');
export const resultWorkPreparationSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('work'), language, value: z.unknown().transform(normalizePreferences), city: z.string(),
    profile: profile.default({}), rents: z.array(rent).default([]), disabled: z.boolean() }),
]);
export type ResultAdviceData = z.infer<typeof resultAdviceSchema>;
export type ResultWorkPreparationData = Exclude<z.infer<typeof resultWorkPreparationSchema>, { kind: 'none' }>;
// This is the existing disclosure title, not a second source of work/visa rules.
export const workPreparationTitle = {
  ru: 'Где работать после языковой подготовки?', en: 'Where to work after language preparation?', jp: '日本語学習後、どこで働く？',
};
