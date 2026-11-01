/** Shared legacy input rules. No clamping, date substitution, storage or optional-model caching. */
export const studyDurations = [6, 12, 15, 18, 21, 24, 36, 48, 60, 72] as const;
export const studyMoneyLimit = 100000000;
export interface StudyDurationState { school: unknown; months: unknown }
export interface StudyDurationModels {
  JSGJourneyHousing?: { duration: (school: unknown) => number | null | undefined };
}
export function studyLanguageStage(school: unknown): boolean {
  return typeof school === 'string' ? school.startsWith('language-') : (school as { type?: unknown } | null | undefined)?.type === 'language';
}
export function studyDurationOptions(school: unknown, models: StudyDurationModels): number[] {
  // Keep the original two live calls for a fixed duration, including their order.
  return models.JSGJourneyHousing?.duration(school)
    ? [models.JSGJourneyHousing.duration(school)!]
    : studyDurations.filter(months => !studyLanguageStage(school) || months <= 24);
}
export function validStudyDuration(state: StudyDurationState | null | undefined, options: (school: unknown) => readonly number[]): boolean {
  return Boolean(state && options(state.school).includes(Number(state.months)));
}
export function studyNumeric(value: unknown): number | null {
  return ['number', 'string'].includes(typeof value) && String(value).trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= studyMoneyLimit ? Number(value) : null;
}
export function referenceStudyRent(city: unknown): number { return city === 'Tokyo' ? 57000 : 41000; }
/** Deliberately retain RegExp coercion; this is not a new input-format policy. */
export function isStudyStartMonth(value: unknown): boolean { return /^20\d{2}-(0[1-9]|1[0-2])$/.test(value as string); }
