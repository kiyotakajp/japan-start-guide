import { z } from 'zod';
import { considersEnglish, exploresEnglish } from './languages';
import type { Answers } from './languages';
import { resultHref } from './ResultIntroduction';

export const englishProgrammeSchema = z.object({
  id: z.string().min(1), schoolId: z.string().min(1), name: z.string(), cities: z.array(z.string()),
  summary: z.object({ ru: z.string(), en: z.string(), jp: z.string() }),
  admissions: z.string().refine(value => resultHref(value, false) !== null, 'Expected credential-free HTTPS'),
  teaching: z.literal('english'), degree: z.literal('bachelor'),
});
export type EnglishProgramme = z.infer<typeof englishProgrammeSchema>;

/** Same catalogue order/category/city rules; malformed or duplicate records never create cards. */
export function matchingProgrammes(value: unknown, answers: Answers): EnglishProgramme[] {
  if (!Array.isArray(value) || !considersEnglish(answers) || answers.studyTarget === 'college') return [];
  const seen = new Set<string>();
  return value.flatMap(item => {
    const parsed = englishProgrammeSchema.safeParse(item);
    if (!parsed.success || seen.has(parsed.data.id) || !(answers.city === 'any' || parsed.data.cities.some(city => city.toLowerCase() === answers.city))) return [];
    seen.add(parsed.data.id); return [parsed.data];
  });
}
const answerKeys = ['goal','studyTarget','japanese','english','studyTeaching','languagePath','city'] as const;
const answersSchema = z.object({
  goal: z.string().optional(), studyTarget: z.string().optional(), japanese: z.string().optional(), english: z.string().optional(),
  studyTeaching: z.string().optional(), languagePath: z.string().optional(), city: z.string().optional(),
}).transform(value => {
  const answers: Answers = {};
  for (const key of answerKeys) if (value[key] !== undefined) answers[key] = value[key];
  return answers;
});
const language = z.enum(['ru','en','jp']);
export const resultStudyOptionsSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('choice'), language }),
  z.object({ kind: z.literal('english'), language, answers: answersSchema.refine(exploresEnglish, 'Not an English-study route'),
    catalogue: z.unknown(), schoolNames: z.record(z.string(), z.string()) }),
]);
export type ResultStudyOptionsData =
  | { kind: 'none' }
  | { kind: 'choice'; language: z.infer<typeof language> }
  | { kind: 'english'; language: z.infer<typeof language>; answers: Answers; matches: EnglishProgramme[]; schoolNames: Record<string,string> };
export function presentStudyOptions(value: unknown): ResultStudyOptionsData {
  const data = resultStudyOptionsSchema.parse(value);
  if (data.kind !== 'english') return data;
  return { kind: data.kind, language: data.language, answers: data.answers, schoolNames: data.schoolNames, matches: matchingProgrammes(data.catalogue, data.answers) };
}
