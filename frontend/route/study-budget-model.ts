import { isStudyStartMonth } from './study-rules';

export const studyBudgetMoneyKeys = ['tuition', 'rent', 'living', 'flight', 'setup', 'funds'] as const;
export type StudyBudgetMoneyKey = typeof studyBudgetMoneyKeys[number];
export interface StudyBudgetInput extends Record<StudyBudgetMoneyKey, unknown> {
  school: unknown; months: number | string; start: string; reserve: unknown;
}
export interface StudyBudgetRules {
  validDuration: (state: StudyBudgetInput) => boolean;
  numeric: (value: unknown) => number | null;
}
export interface StudyBudgetResult {
  missing: StudyBudgetMoneyKey[]; complete: boolean; monthly: number;
  rentTotal: number; livingTotal: number; subtotal: number; contingency: number;
  total: number; gap: number; dateKnown: boolean; monthsLeft: number | null;
  monthlySavings: number | null; end: string | null;
}

/** Shared legacy study calculation. Borrow existing validation; never normalize, save or choose dates. */
export function calculateStudyBudget(state: StudyBudgetInput, now: Date, rules: StudyBudgetRules): StudyBudgetResult | null {
  if (!rules.validDuration(state) || (state.start !== '' && !isStudyStartMonth(state.start)) || rules.numeric(state.reserve) === null || Number(state.reserve) > 100) return null;
  const missing = studyBudgetMoneyKeys.filter(key => rules.numeric(state[key]) === null);
  const amounts = Object.fromEntries(studyBudgetMoneyKeys.map(key => [key, rules.numeric(state[key])])) as Record<StudyBudgetMoneyKey, number | null>;
  const monthly = (amounts.rent || 0) + (amounts.living || 0);
  const rentTotal = (amounts.rent || 0) * Number(state.months);
  const livingTotal = (amounts.living || 0) * Number(state.months);
  const subtotal = rentTotal + livingTotal + (amounts.tuition || 0) + (amounts.flight || 0) + (amounts.setup || 0);
  const contingency = Math.ceil(subtotal * Number(state.reserve) / 100);
  const total = subtotal + contingency;
  const gap = Math.max(0, total - (amounts.funds || 0));
  const dateKnown = Boolean(state.start);
  const [year, month] = state.start.split('-').map(Number);
  const monthsLeft = dateKnown ? Math.max(0, (year! - now.getFullYear()) * 12 + month! - 1 - now.getMonth()) : null;
  const end = dateKnown ? new Date(year!, month! - 1 + Number(state.months), 1) : null;
  return { missing, complete: !missing.length, monthly, rentTotal, livingTotal, subtotal, contingency, total, gap, dateKnown, monthsLeft,
    monthlySavings: monthsLeft ? Math.ceil(gap / monthsLeft) : null,
    end: end ? `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}` : null,
  };
}
