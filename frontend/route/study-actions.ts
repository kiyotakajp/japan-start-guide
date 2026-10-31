import type { StudyEditState } from './study-edits';

export type StudyAction = 'confirm' | 'housing' | 'select' | 'later' | 'duration';
export type StudyActionField = 'school' | 'housing' | 'rent' | 'start' | 'months';
export interface StudyActionState extends StudyEditState { housing: string }
export interface StudyActionEffects {
  numeric: (value: string) => number | null;
  schoolCities: (id: string) => readonly string[] | null;
  reference: (value: unknown, state: StudyActionState) => unknown;
  durationAllowed: (months: number) => boolean;
  write: (name: StudyActionField, value: string) => void;
  edit: (name: 'school' | 'start' | 'months') => boolean;
  focus: (name: 'school' | 'city' | 'months') => void;
  scroll: () => void;
  noticeCity: () => void;
  update: () => void;
  notify: (state: StudyActionState) => void;
}

/** Actions borrow the same study state and existing edit/reference models. */
export function createStudyActions(state: StudyActionState, effects: StudyActionEffects, live: (action: StudyAction) => boolean) {
  let retired = false;
  const active = (action: StudyAction) => !retired && live(action);
  const notify = () => { effects.update(); effects.notify({ ...state }); };
  return {
    confirmSchool(): boolean {
      if (!active('confirm') || state.confirmed || !state.school || !effects.schoolCities(state.school)?.includes(state.city)) return false;
      state.confirmed = true;
      notify();
      return true;
    },
    applyHousing(value: unknown): boolean {
      if (!active('housing') || typeof value !== 'object' || value === null || !('housing' in value) || !('rent' in value)) return false;
      if (typeof value.housing !== 'string' || !['dorm', 'share', 'apartment'].includes(value.housing) || typeof value.rent !== 'number') return false;
      const rent = effects.numeric(String(value.rent));
      if (rent === null) return false;
      state.housing = value.housing;
      state.rent = rent;
      state.housingReference = effects.reference('reference' in value ? value.reference : null, { ...state, city: state.residenceCity || state.city });
      effects.write('housing', state.housing);
      effects.write('rent', String(rent));
      notify();
      return true;
    },
    selectSchool(id: unknown): boolean {
      if (!active('select') || typeof id !== 'string' || !id) return false;
      const cities = effects.schoolCities(id);
      if (!cities) return false;
      effects.scroll();
      if (!cities.includes(state.city)) { effects.focus('city'); effects.noticeCity(); return false; }
      effects.write('school', id);
      if (!effects.edit('school')) return false;
      effects.focus('school');
      return true;
    },
    deferArrival(): boolean {
      if (!active('later')) return false;
      effects.write('start', '');
      return effects.edit('start');
    },
    setDuration(months: unknown): boolean {
      if (!active('duration') || typeof months !== 'number' || !Number.isInteger(months) || !effects.durationAllowed(months)) return false;
      effects.write('months', String(months));
      if (!effects.edit('months')) return false;
      effects.focus('months');
      return true;
    },
    destroy() { retired = true; },
  };
}
