import { z } from 'zod';
import { resultHref } from './ResultIntroduction';

const text = z.string(), money = z.number().finite().nonnegative();
const copySchema = <const Keys extends readonly string[]>(keys: Keys) => z.object(Object.fromEntries(keys.map(key => [key, text])) as { [Key in Keys[number]]: typeof text });
export const receiptSourceSchema = z.object({ url: text, checked: text, edition: text.optional(), scope: z.enum(['reference', 'study', 'intake']).optional(), from: text.optional(), until: text.optional() });
const receiptKeys = ['ready', 'unknown', 'checked', 'edition', 'website', 'firstYear', 'price', 'months', 'caution', 'source', 'coverage', 'reference', 'period', 'range', 'excludes', 'insurance', 'noProgramme'] as const;
/** Data-only projection of the checked-in price model; no fee or date formulas. */
export const receiptCoreSchema = z.object({
  name: text, months: z.number().nullable(), website: text, copy: copySchema(receiptKeys),
  estimate: z.discriminatedUnion('status', [
    z.object({ status: z.literal('unknown') }),
    z.object({ status: z.literal('estimate'), low: money, high: money, firstYear: z.boolean().optional(), insurance: z.boolean().optional(), items: z.array(z.object({ source: receiptSourceSchema, label: z.union([text, z.object({ ru: text, en: text, jp: text })]).optional() })) }),
  ]), record: z.object({ source: receiptSourceSchema, fees: text }).nullable(),
}).refine(value => value.estimate.status !== 'estimate' || value.estimate.low <= value.estimate.high, 'Inverted reference range');
export type ReceiptCoreData = z.infer<typeof receiptCoreSchema>;

const factsKeys = ['summary', 'fees', 'requirements', 'deadline', 'housing'] as const;
const facts = z.object({ copy: copySchema(['details', 'notice', 'summary', 'fees', 'requirements', 'deadline', 'housing', 'source', 'checked']),
  sections: z.array(z.object({ key: z.enum(factsKeys), text, source: text.nullable(), checked: text.nullable() })), extra: z.array(text),
}).refine(value => new Set(value.sections.map(section => section.key)).size === value.sections.length, 'Duplicate receipt evidence');
export const tuitionReceiptSchema = z.object({ language: z.enum(['ru', 'en', 'jp']), school: z.object({ name: text, city: text }).nullable(), receipt: receiptCoreSchema, facts: facts.nullable() });
export type TuitionReceiptData = z.infer<typeof tuitionReceiptSchema>;
export interface TuitionReceiptView { mode: 'plain' | 'folded' | 'dates'; foldLabel: string; photo: ReceiptPhoto | null }
const media = z.object({ src: text.regex(/^assets\/images\/schools\/[a-z0-9.-]+\.(?:webp|jpg|jpeg|png)$/i), alt: text, source: text, author: text.optional(), license: text.optional(), licenseUrl: text.optional() });
export const receiptDatesSchema = z.object({ school: text, city: text, label: text, media: z.unknown() });
export interface ReceiptPhoto { src: string; alt: string; source: string | null; credit: string; license: string | null; licenseUrl: string | null }
export function receiptPhoto(value: z.infer<typeof receiptDatesSchema>, data: TuitionReceiptData): ReceiptPhoto | null {
  if (!data.school || value.school !== data.school.name || value.city !== data.school.city) return null;
  const parsed = media.safeParse(value.media); if (!parsed.success) return null;
  const photo = parsed.data;
  return { src: photo.src, alt: data.language === 'ru' ? photo.alt : `${data.school.name} · ${data.school.city}`, source: resultHref(photo.source, false), credit: photo.author ? `${photo.author} ↗` : value.label,
    license: photo.license ?? null, licenseUrl: photo.licenseUrl ? resultHref(photo.licenseUrl, false) : null };
}
