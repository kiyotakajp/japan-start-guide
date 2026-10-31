import type { StudySchoolData } from './StudySchool';
import type { StudyTimingData } from './StudyTiming';

export interface StudyFieldSchool extends Record<string, unknown> { id: string; name: string; city?: string; type?: string }
export interface StudyFieldState { school: string; city: string; confirmed: boolean; months: number | null; start: string }
export interface StudyFieldsConfig {
  schoolType: string | null | undefined;
  copy: { city: string; school: string; duration: string; month: string; start: string; dateHint: string; dateLater: string; schoolLink: string };
  choices: { city: string; school: string; confirm: string };
  timing: StudyTimingData['copy'] & { text: string; general: string };
}
export interface StudyFieldsModels {
  schools: readonly StudyFieldSchool[];
  cities: (school: StudyFieldSchool) => string[];
  availableCities: () => readonly string[];
  campusName: (school: StudyFieldSchool, city: string) => string;
  schoolLabel: (name: string) => string | undefined;
  campusUrl: (school: StudyFieldSchool, city: string) => string;
  languageStage: (school: string) => boolean;
  durationOptions: (school: string) => number[];
  fixedDescription: () => string | undefined;
}

/** Keep the catalogue order and existing IDs. No ranking, default school or new catalogue. */
export function studyFieldList(schools: readonly StudyFieldSchool[], type: string | null | undefined, placeholder: string): StudyFieldSchool[] {
  return [{ id: '', name: placeholder, city: '', url: '' }, ...schools.filter(school => !type || school.type === type)];
}

/** Read-only projections for existing React fields; the canonical study state stays outside. */
export function createStudyFields(state: StudyFieldState, config: StudyFieldsConfig, models: StudyFieldsModels) {
  const placeholder = models.schools[0];
  if (!placeholder || placeholder.id !== '') throw Error('Study fields need the empty school placeholder');
  const currentSchool = () => models.schools.find(school => school.id === state.school) || placeholder;
  const displayName = (school: StudyFieldSchool) => school.id ? models.campusName(school, state.city) : config.choices.school;
  return {
    currentSchool, displayName,
    available: () => models.schools.filter(school => school.id && models.cities(school).includes(state.city)),
    school(available: readonly StudyFieldSchool[]): Omit<StudySchoolData, 'status'> {
      return {
        city: state.city, school: state.school, confirmed: Boolean(state.confirmed),
        cities: models.availableCities().map(city => ({ value: city, label: city })),
        schools: available.map(school => { const name = displayName(school); return { value: school.id, label: models.schoolLabel(name) || name }; }),
        cityLabel: config.copy.city, schoolLabel: config.copy.school, cityPlaceholder: config.choices.city,
        schoolPlaceholder: config.choices.school, confirmLabel: config.choices.confirm,
      };
    },
    timing(): StudyTimingData {
      const language = models.languageStage(state.school) || !state.school && config.schoolType === 'language';
      return {
        months: state.months, allowed: models.durationOptions(language ? 'language-' : state.school), language,
        durationLabel: config.copy.duration, month: config.copy.month,
        description: language ? config.timing.text : models.fixedDescription() || config.timing.general,
        start: state.start, startLabel: config.copy.start, dateHint: config.copy.dateHint, dateLater: config.copy.dateLater, copy: config.timing,
      };
    },
    link() {
      const school = currentSchool(), url = models.campusUrl(school, state.city);
      // The shell's existing URL boundary still validates this catalogue-only link.
      return { label: config.copy.schoolLink, visible: Boolean(state.school), href: /^https:\/\//.test(url) ? url : `move.html?school=${encodeURIComponent(school.id)}#study` };
    },
  };
}
