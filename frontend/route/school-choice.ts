import { z } from 'zod';

export type SchoolKind = 'language' | 'college' | 'university';
const kind = z.enum(['language', 'college', 'university']);
function safeWebsite(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
const campusSchema = z.object({
  value: z.string(), schoolId: z.string().regex(/^(language|college|university)-\d+$/), type: kind,
  city: z.string().min(1).max(80).refine(value => !value.includes(':')),
  name: z.string(), cityLabel: z.string(), url: z.unknown().transform(safeWebsite),
}).refine(item => item.value === `${item.schoolId}:${item.city}` && item.schoolId.startsWith(`${item.type}-`));
export type CampusChoice = z.infer<typeof campusSchema>;

/** Only catalogue identities enter the picker. An invalid link never becomes executable markup. */
export function campusChoices(value: unknown): CampusChoice[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.slice(0, 2000).flatMap((item: unknown) => {
    const result = campusSchema.safeParse(item);
    if (!result.success || seen.has(result.data.value)) return [];
    seen.add(result.data.value); return [result.data];
  });
}
export const schoolPickerSchema = z.object({
  kind, value: z.string(), filter: z.string(), disabled: z.boolean(), required: z.boolean(),
  title: z.string(), requiredMessage: z.string(),
  cities: z.array(z.object({ value: z.string().min(1), label: z.string() })),
  choices: z.unknown().transform(campusChoices),
  copy: z.object({ city: z.string(), allCities: z.string(), pending: z.string(), later: z.string(), empty: z.string(), website: z.string(), chosen: z.string(), change: z.string() }),
});
export type SchoolPickerData = z.infer<typeof schoolPickerSchema>;
export function schoolPickerState(data: SchoolPickerData) {
  const choices = data.choices.filter(choice => choice.type === data.kind && (data.kind !== 'language' || data.cities.some(city => city.value === choice.city.toLowerCase())));
  const filter = data.cities.some(city => city.value === data.filter) ? data.filter : '';
  const selected = choices.find(choice => choice.value === data.value) ?? null;
  const invalid = data.required && !selected;
  return {
    filter, selected, invalid,
    visible: choices.filter(choice => !filter || choice.city.toLowerCase() === filter),
    status: invalid ? data.requiredMessage : selected ? `${data.copy.chosen}: ${selected.name} · ${selected.cityLabel}` : data.kind === 'language' && data.value === 'later' ? data.copy.later : data.copy.pending,
  };
}
