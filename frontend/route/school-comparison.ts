import { z } from 'zod';

export const comparisonExpenses = ['rent', 'living', 'flight', 'setup', 'reserve'] as const;
export type ComparisonExpense = typeof comparisonExpenses[number];
export const comparisonFacts = ['summary', 'fees', 'requirements', 'deadline', 'housing'] as const;
const text = z.string();
const copySchema = <const Keys extends readonly string[]>(keys: Keys) => z.object(Object.fromEntries(keys.map(key => [key, text])) as { [Key in Keys[number]]: typeof text });
const money = z.number().finite().nonnegative();
const schoolId = text.regex(/^(language|college|university)-\d+$/);
const source = z.object({ url: text, checked: text, edition: text.optional(), scope: z.enum(['reference', 'study', 'intake']).optional(), from: text.optional(), until: text.optional() });
const option = z.object({ id: text.min(1), campus: text, program: z.enum(['academic', 'career', 'culture', 'general', 'advanced']), reference: z.boolean().optional(),
  schedules: z.record(text, z.array(z.number().int().min(1).max(12))), source });
const partKey = z.enum(['application', 'admission', 'tuition', 'materials', 'facilities', 'activities', 'package']);
const parts = z.array(z.union([z.tuple([partKey, money]), z.tuple([partKey, money, money])]));
export const comparisonQuoteSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('unsupported') }),
  z.object({ status: z.literal('date'), option }),
  z.object({ status: z.literal('schedule'), option }),
  z.object({ status: z.literal('available'), option, total: money, parts, estimatedMaterials: z.boolean().optional() }),
  z.object({ status: z.literal('reference'), option, total: money, parts }),
]);

const receiptKeys = ['ready', 'unknown', 'checked', 'edition', 'website', 'firstYear', 'price', 'months', 'caution', 'source', 'coverage', 'reference', 'period', 'range', 'excludes', 'insurance', 'noProgramme'] as const;
export const comparisonReceiptSchema = z.object({
  name: text, months: z.number().nullable(), website: text, copy: copySchema(receiptKeys),
  estimate: z.discriminatedUnion('status', [
    z.object({ status: z.literal('unknown') }),
    z.object({ status: z.literal('estimate'), low: money, high: money, firstYear: z.boolean().optional(), insurance: z.boolean().optional(), items: z.array(z.object({ source, label: z.union([text, z.object({ ru: text, en: text, jp: text })]).optional() })) }),
  ]), record: z.object({ source, fees: text }).nullable(),
}).refine(value => value.estimate.status !== 'estimate' || value.estimate.low <= value.estimate.high, 'Inverted reference range');
export type ComparisonReceiptData = z.infer<typeof comparisonReceiptSchema>;

const copyKeys = ['title', 'intro', 'mark', 'compare', 'add', 'placeholder', 'city', 'limit', 'minimum', 'reset', 'remove', 'terms', 'months', 'change', 'programme', 'selectProgramme', 'price', 'unknown', 'noProgramme', 'schedule', 'date', 'included', 'requirements', 'deadline', 'housing', 'source', 'checked', 'coverage', 'school', 'choose', 'review', 'saved', 'academic', 'career', 'culture', 'general', 'advanced', 'application', 'admission', 'tuition', 'materials', 'facilities', 'activities', 'package', 'bookNote', 'study', 'intake', 'budgetTitle', 'budgetNote', 'defaults', 'rent', 'living', 'flight', 'setup', 'reserve', 'sample', 'routeValue', 'ownValue', 'invalid', 'total', 'partial', 'missing', 'rentTotal', 'livingTotal', 'reserveTotal', 'sourceFacts', 'factsChecked', 'summary', 'schedules', 'livingSource', 'details', 'referencePrice', 'reference', 'referenceTotal', 'referenceCoverage', 'chooseReference', 'referenceSave', 'noTotal', 'extra'] as const;
const school = z.object({ id: schoolId, name: text });
const expense = z.object({ key: z.enum(comparisonExpenses), value: z.union([text, z.number().finite(), z.null()]), origin: z.enum(['ownValue', 'routeValue', 'sample']), invalid: z.boolean() });
const calculation = z.object({ missing: z.array(z.enum(['tuition', ...comparisonExpenses])), budget: z.object({ total: money, rentTotal: money, livingTotal: money, contingency: money }).nullable() });
const card = school.extend({
  summary: text.nullable(), programme: text, options: z.array(option), quote: comparisonQuoteSchema, calculation,
  facts: z.array(z.object({ key: z.enum(comparisonFacts), text, source: text.nullable(), checked: text.nullable() })),
  website: text, receipt: comparisonReceiptSchema.nullable(),
});
export const schoolComparisonSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']), copy: copySchema(copyKeys), city: text, start: text, months: z.number().nullable(),
  status: text, expanded: z.boolean(), busy: z.boolean(), available: z.array(school), selected: z.array(schoolId).max(3),
  expenses: z.array(expense), cards: z.array(card).max(3),
}).superRefine((value, context) => {
  if (new Set(value.available.map(item => item.id)).size !== value.available.length || new Set(value.selected).size !== value.selected.length || value.selected.some(id => !value.available.some(item => item.id === id))) context.addIssue({ code: 'custom', message: 'Invalid comparison identities' });
  const displayed = value.expanded && value.selected.length >= 2 && !!value.city;
  if (value.cards.length !== (displayed ? value.selected.length : 0) || value.cards.some((item, index) => item.id !== value.selected[index] || item.programme !== '' && !item.options.some(programme => programme.id === item.programme))) context.addIssue({ code: 'custom', message: 'Stale comparison cards or programme' });
  for (const item of value.cards) {
    if (new Set(item.options.map(option => option.id)).size !== item.options.length || new Set(item.facts.map(fact => fact.key)).size !== item.facts.length || item.quote.status !== 'unsupported' && item.quote.option.id !== item.programme) context.addIssue({ code: 'custom', message: 'Inconsistent programme or evidence' });
    if (item.calculation.missing.length && item.calculation.budget !== null) context.addIssue({ code: 'custom', message: 'Missing expenses cannot have a complete total' });
  }
  if (value.expenses.length !== comparisonExpenses.length || comparisonExpenses.some(key => value.expenses.filter(item => item.key === key).length !== 1)) context.addIssue({ code: 'custom', message: 'Invalid shared expenses' });
});
export type SchoolComparisonData = z.infer<typeof schoolComparisonSchema>;
export type ComparisonCard = SchoolComparisonData['cards'][number];
export function comparisonCanChoose(card: ComparisonCard) {
  return (!card.options.length || !!card.programme) && !card.calculation.missing.some(key => key !== 'tuition');
}
export interface SchoolComparisonActions {
  toggle: (id: string, checked: boolean) => void;
  expand: () => void;
  expense: (key: ComparisonExpense, value: string) => void;
  programme: (id: string, value: string) => void;
  choose: (id: string) => void;
  terms: () => void;
  busy: () => boolean;
}
