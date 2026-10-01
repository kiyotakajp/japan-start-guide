import { z } from 'zod';

export const institutionTypes = ['language', 'university', 'college'] as const;
export const fieldIds = ['it', 'engineering', 'business', 'science', 'international', 'design', 'game', 'tourism'] as const;
export type InstitutionType = typeof institutionTypes[number];
export type Field = typeof fieldIds[number];
export const safeHttps = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
};
const https = z.string().refine(value => safeHttps(value) !== null, 'Expected a safe HTTPS URL');
const localized = z.object({ ru: z.string(), en: z.string(), jp: z.string() });
const feeSchema = z.object({
  low: z.number().finite().nonnegative(), high: z.number().finite().nonnegative(),
  insurance: z.boolean(), source: https.nullable(),
}).refine(value => value.high >= value.low);
export const catalogSchema = z.object({
  version: z.literal(1),
  schools: z.array(z.object({
    id: z.string().regex(/^(language|university|college)-\d+$/), type: z.enum(institutionTypes),
    name: z.string(), level: z.string(), direction: z.string(), cities: z.array(z.string()),
    campuses: z.record(z.string(), z.object({ name: z.string(), url: https.nullable(), fee: feeSchema.nullable() })),
  })).max(1000),
  programmes: z.array(z.object({
    id: z.string(), schoolId: z.string(), name: z.string(), cities: z.array(z.string()),
    fields: z.array(z.enum(fieldIds)), summary: localized, admissions: https,
  })).max(1000),
  photos: z.record(z.string(), z.object({
    src: z.string().regex(/^\/map-assets\/cities\/[a-z]+\.jpg$/), author: z.string(),
    source: https, license: z.string(), licenseUrl: https,
  })),
}).superRefine((data, context) => {
  const ids = new Set(data.schools.map(item => item.id));
  if (ids.size !== data.schools.length) context.addIssue({ code: 'custom', message: 'Duplicate catalogue identity' });
  for (const programme of data.programmes) if (!ids.has(programme.schoolId)) context.addIssue({ code: 'custom', message: 'Unknown programme institution' });
});
export type Catalog = z.infer<typeof catalogSchema>;
export type School = Catalog['schools'][number];
export type Programme = Catalog['programmes'][number];
export type Photo = Catalog['photos'][string];
export type Fee = z.infer<typeof feeSchema>;
