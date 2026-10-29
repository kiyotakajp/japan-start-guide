import { z } from 'zod';
import type { Language } from './languages';
import { resultHref } from './ResultIntroduction';

export const budgetLineKeys = ['tuition', 'extras', 'rent', 'living', 'food', 'utilities', 'transport', 'health', 'personal', 'flight', 'setup', 'reserve'] as const;
const amount = z.number().finite().nonnegative(), optionalAmount = amount.nullable();
const lineKey = z.enum(budgetLineKeys), status = z.enum(['unknown', 'official', 'reference', 'manual', 'scenario']);
export const budgetReportModelSchema = z.object({
  complete: z.boolean(), startupLow: amount, startup: amount, startupMonths: z.number().int().positive(), totalLow: amount, total: amount,
  missing: z.array(lineKey), lines: z.array(z.object({ key: lineKey, low: optionalAmount, high: optionalAmount, status })),
  contingencyLow: amount, contingency: amount, monthly: optionalAmount, gap: optionalAmount,
  tuition: z.object({ low: optionalAmount, high: optionalAmount, insurance: z.boolean().optional(), sources: z.array(z.object({ url: z.string() })) }),
});
export const budgetReportCopySchema = z.object({
  start: z.string(), total: z.string(), partial: z.string(), estimate: z.string(), startNote: z.string(), missing: z.string(), unknown: z.string(),
  tuition: z.string(), extras: z.string(), rent: z.string(), living: z.string(), food: z.string(), utilities: z.string(), transport: z.string(), health: z.string(), personal: z.string(), flight: z.string(), setup: z.string(), reserve: z.string(),
  official: z.string(), reference: z.string(), manual: z.string(), scenario: z.string(), monthly: z.string(), gap: z.string(), caution: z.string(), insurance: z.string(), range: z.string(), source: z.string(),
});
export interface BudgetReportRow { label: string; detail: string; value: string; convert: boolean }
export interface BudgetReportData {
  language: Language; context: string; totals: { label: string; value: string; note: string }[];
  assumption: string; missing: string; rows: BudgetReportRow[]; stats: { label: string; value: string; convert: boolean }[];
  cautions: string[]; sources: { label: string; href: string }[];
}
export const reportLanguage = (language: string): Language => language === 'en' || language === 'jp' ? language : 'ru';
export function budgetMoney(language: Language, value: number) {
  return new Intl.NumberFormat(language === 'jp' ? 'ja-JP' : language === 'en' ? 'en-US' : 'ru-RU', { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(value);
}
/** Format the existing model only: no totals, reserves, eligibility or savings formulas. */
export function presentBudgetReport(value: unknown, language: string, copy: unknown, context = ''): BudgetReportData {
  const budget = budgetReportModelSchema.parse(value), c = budgetReportCopySchema.parse(copy), lang = reportLanguage(language);
  const money = (value: number | null) => value === null ? c.unknown : budgetMoney(lang, value);
  const range = (low: number | null, high: number | null) => low === high ? money(high) : `${money(low)} – ${money(high)}`;
  const rows = [...budget.lines, { key: 'reserve' as const, low: budget.contingencyLow, high: budget.contingency, status: 'scenario' as const }];
  return {
    language: lang, context,
    totals: [{ label: c.start, value: range(budget.startupLow, budget.startup), note: budget.complete ? c.estimate : c.partial }, { label: c.total, value: range(budget.totalLow, budget.total), note: budget.complete ? c.estimate : c.partial }],
    assumption: c.startNote.replace('{n}', String(budget.startupMonths)), missing: budget.missing.length ? c.missing + budget.missing.map(key => c[key]).join(' · ') : '',
    rows: rows.map(line => ({ label: c[line.key], detail: line.low === null ? c.unknown : c[line.status], value: range(line.low, line.high), convert: line.low !== null && line.high !== null })),
    stats: [{ label: c.monthly, value: money(budget.monthly), convert: budget.monthly !== null }, ...(budget.gap !== null ? [{ label: c.gap, value: money(budget.gap), convert: true }] : [])],
    cautions: [c.caution, ...(budget.tuition.insurance ? [c.insurance] : []), ...(budget.tuition.low !== budget.tuition.high ? [c.range] : [])],
    sources: budget.tuition.sources.flatMap(source => { const href = resultHref(source.url, false); return href ? [{ label: c.source, href }] : []; }),
  };
}
export const legacyBudgetReportSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']), title: z.string(), total: amount, school: z.string(), period: z.string(), missing: z.string(),
  rows: z.array(z.object({ label: z.string(), value: optionalAmount })), monthly: optionalAmount, complete: z.boolean(), gap: amount, savings: optionalAmount,
  copy: z.object({ monthly: z.string(), gap: z.string(), savings: z.string(), unknown: z.string() }), note: z.string(),
});
export type LegacyBudgetReportData = z.infer<typeof legacyBudgetReportSchema>;
