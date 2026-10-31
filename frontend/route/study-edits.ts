import { livingKeys } from './budget-controls';
import { studyMoneyNames } from './StudyMoneyFields';

export interface StudyEditField { name: string; value: string }
export interface StudyEditState extends Record<string, unknown> {
  school: string; city: string; confirmed: boolean; residenceCity?: string;
  rent: number | null; setup: number | null; tuition: number | null; housingReference?: unknown;
}
export interface StudyEditEffects {
  numeric: (value: string) => number | null;
  referenceRent: (city: string) => number;
  schoolCities: () => string[];
  budgetChange: (field: StudyEditField) => boolean | undefined;
  resetFees: () => void; tariffChange: (key: string) => void;
  write: (name: 'rent' | 'setup' | 'tuition', value: number | null) => void;
  schoolLink: () => void; update: () => void; notify: (state: StudyEditState) => void;
}
const numericNames = new Set<string>([...studyMoneyNames, 'months']);
const names = new Set([...numericNames, 'school', 'city', 'start', 'housing', 'residenceCity', 'feeOption', 'budgetStartup', 'budgetExtras', 'budgetLivingMode', ...livingKeys.map(key => `budget-${key}`)]);
export const isStudyEditField = (field: unknown): field is StudyEditField => typeof field === 'object' && field !== null && 'name' in field && 'value' in field && typeof field.name === 'string' && typeof field.value === 'string' && names.has(field.name);

/** Borrow the existing mutable model, parser and fee controls; no second saved state. */
export function createStudyEdits(state: StudyEditState, effects: StudyEditEffects, live: (field: StudyEditField) => boolean) {
  let retired = false;
  const notify = () => { effects.update(); effects.notify({ ...state }); };
  return {
    change(field: StudyEditField): boolean {
      if (retired || !isStudyEditField(field) || !live(field)) return false;
      const key = field.name;
      if (['rent', 'housing', 'city', 'school', 'residenceCity'].includes(key)) state.housingReference = null;
      if (effects.budgetChange(field)) { notify(); return true; }
      state[key] = numericNames.has(key) ? effects.numeric(field.value) : field.value;
      if (key === 'residenceCity') { state.rent = null; state.setup = null; effects.write('rent', null); effects.write('setup', null); }
      if (key === 'school') state.confirmed = Boolean(state.school && effects.schoolCities().includes(state.city));
      if (key === 'city') { state.school = ''; state.confirmed = false; if (!state.residenceCity) state.rent = effects.referenceRent(state.city); }
      if (['school', 'city'].includes(key)) effects.schoolLink();
      if (['school', 'months', 'city'].includes(key)) { state.tuition = null; effects.write('tuition', null); effects.write('rent', state.rent); }
      if (['school', 'months', 'city', 'start', 'feeOption'].includes(key)) effects.resetFees();
      effects.tariffChange(key); notify(); return true;
    },
    destroy() { retired = true; },
  };
}
