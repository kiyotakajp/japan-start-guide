import type { Language } from './languages';
import type { LegacyBudgetReportData } from './budget-report';
import type { StudyActionState } from './study-actions';

type CostKey = 'tuition' | 'rent' | 'living' | 'flight' | 'setup' | 'funds';
export interface StudyViewState extends StudyActionState {
  months: number | null; start: string; living: number | null;
  flight: number | null; funds: number | null; feeMode?: string;
}
export interface StudyViewCopy extends Record<CostKey, string> {
  unknownDate: string; month: string; invalid: string; total: string; partial: string;
  rentRow: string; livingRow: string; reserveRow: string; period: string; missing: string;
  monthly: string; gap: string; savings: string; unknown: string;
  dateHint: string; enough: string; savingsNote: string; past: string;
}
export interface StudyBudgetPeriod { dateKnown: boolean; end: string | null }
export interface LegacyStudyViewBudget extends StudyBudgetPeriod {
  complete: boolean; missing: CostKey[]; total: number; rentTotal: number; livingTotal: number;
  contingency: number; monthly: number; gap: number; monthsLeft: number | null; monthlySavings: number | null;
}
export type StudyViewBudget = { kind: 'unified'; value: StudyBudgetPeriod } | { kind: 'legacy'; value: LegacyStudyViewBudget };
export type StudyViewReport = { kind: 'message'; text: string } | { kind: 'unified'; value: StudyBudgetPeriod; context: string } | { kind: 'legacy'; data: LegacyBudgetReportData };
export interface StudyViewConfig { language: Language; copy: StudyViewCopy; pending: string }
export interface StudyViewEffects {
  fixedDuration: () => number | null | undefined;
  clearTuition: () => void;
  timing: () => void; school: () => void; housing: () => void; inquiry: () => void;
  continuation: () => void; calendar: () => void;
  receipt: (chosen: boolean) => void;
  visibility: (chosen: boolean, confirmed: boolean) => void;
  moneyRefresh: () => void; invalid: () => boolean;
  budget: () => StudyViewBudget | null;
  displayName: () => string;
  report: (view: StudyViewReport) => void;
}

export function studyViewDate(value: string | null, config: StudyViewConfig): string {
  if (!value) return config.copy.unknownDate;
  const [year, month] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(config.language === 'jp' ? 'ja-JP' : config.language === 'en' ? 'en-US' : 'ru-RU', { year: 'numeric', month: 'short' }).format(new Date(year!, month! - 1, 1));
}

/** Project existing results only; totals, dates, reserves and tariff rules are borrowed. */
export function legacyStudyView(state: StudyViewState, budget: LegacyStudyViewBudget, config: StudyViewConfig, name: string): LegacyBudgetReportData {
  const c = config.copy, date = (value: string | null) => studyViewDate(value, config);
  return {
    language: config.language, title: budget.complete ? c.total : c.partial, total: budget.total,
    school: `${name} · ${state.city} · ${state.months} ${c.month}`, period: `${c.period}: ${date(state.start)} → ${date(budget.end)}`,
    missing: budget.missing.length ? c.missing + budget.missing.map(key => c[key]).join('; ') : '',
    rows: [{ label: c.tuition, value: state.tuition }, { label: c.rentRow, value: budget.rentTotal }, { label: c.livingRow, value: budget.livingTotal }, { label: c.flight, value: state.flight }, { label: c.setup, value: state.setup }, { label: c.reserveRow, value: budget.contingency }],
    monthly: state.rent === null || state.living === null ? null : budget.monthly, complete: budget.complete, gap: budget.gap,
    savings: budget.monthsLeft ? budget.monthlySavings : null,
    copy: { monthly: c.monthly, gap: c.gap, savings: c.savings, unknown: c.unknown },
    note: budget.complete ? !budget.dateKnown ? c.dateHint : budget.gap === 0 ? c.enough : budget.monthsLeft ? c.savingsNote : c.past : '',
  };
}

/** One ordered refresh, without account writes, answer snapshots or a second store. */
export function createStudyView(state: StudyViewState, config: StudyViewConfig, effects: StudyViewEffects, live: () => boolean) {
  let retired = false;
  return {
    update(): boolean {
      if (retired || !live()) return false;
      const fixed = effects.fixedDuration();
      if (fixed && state.months !== fixed) { state.months = fixed; state.tuition = null; effects.clearTuition(); state.feeMode = ''; }
      effects.timing(); effects.school();
      const chosen = Boolean(state.school);
      effects.housing(); effects.inquiry(); effects.continuation(); effects.calendar(); effects.receipt(chosen);
      effects.visibility(chosen, Boolean(state.confirmed));
      if (!chosen) { effects.report({ kind: 'message', text: config.pending }); return true; }
      effects.moneyRefresh();
      // Keep the original calculator/validity order, including null model results.
      const budget = effects.budget(), invalid = effects.invalid();
      if (!budget || invalid) { effects.report({ kind: 'message', text: config.copy.invalid }); return true; }
      const name = effects.displayName();
      if (budget.kind === 'unified') {
        const context = `${name} · ${state.city} · ${state.months} ${config.copy.month} · ${budget.value.dateKnown ? `${studyViewDate(state.start, config)} → ${studyViewDate(budget.value.end, config)}` : config.copy.unknownDate}`;
        effects.report({ kind: 'unified', value: budget.value, context });
      } else effects.report({ kind: 'legacy', data: legacyStudyView(state, budget.value, config, name) });
      return true;
    },
    destroy() { retired = true; },
  };
}
