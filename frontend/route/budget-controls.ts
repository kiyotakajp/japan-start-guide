import { z } from 'zod';

export const livingKeys = ['food', 'utilities', 'transport', 'health', 'personal'] as const;
export type LivingKey = typeof livingKeys[number];
const amountSchema = z.number().int().min(0).max(100000000).nullable();
export const livingPartsSchema = z.object({ food: amountSchema, utilities: amountSchema, transport: amountSchema, health: amountSchema, personal: amountSchema }).strict();
export const budgetOptionsSchema = z.object({ version: z.literal(1), startupMonths: z.number().int(), extras: amountSchema, livingParts: livingPartsSchema.nullable() });
export const budgetControlsCopySchema = z.object({
  startupMonths: z.string(), months: z.string(), extrasInput: z.string(), unknown: z.string(), extraNote: z.string(),
  details: z.string(), bundle: z.string(), categories: z.string(), categoriesNote: z.string(), perMonth: z.string(), sourceLiving: z.string(),
  food: z.string(), utilities: z.string(), transport: z.string(), health: z.string(), personal: z.string(),
});
export type BudgetOptions = z.infer<typeof budgetOptionsSchema>;
export type LivingParts = z.infer<typeof livingPartsSchema>;
export interface BudgetControlsState { budgetOptions?: unknown; living: number | null }
export interface BudgetControlsModel {
  normalize: (value: unknown) => unknown;
  amount: (value: unknown) => number | null;
  defaults: unknown;
}
export interface BudgetControlsData {
  copy: z.infer<typeof budgetControlsCopySchema>;
  source: string;
  options: BudgetOptions;
  defaults: LivingParts;
}
interface Effects {
  paint: (data: BudgetControlsData) => void;
  readPart: (key: LivingKey) => string;
  aggregate: (active: boolean, amount: number | null) => void;
  clearExtras: () => void;
}

/** The existing normalized study state is the only saved budget state. */
export function createBudgetControls(state: BudgetControlsState, copy: unknown, source: string, model: BudgetControlsModel, effects: Effects) {
  const c = budgetControlsCopySchema.parse(copy), defaults = livingPartsSchema.parse(model.defaults);
  const options = budgetOptionsSchema.parse(model.normalize(state.budgetOptions)); state.budgetOptions = options;
  let retired = false;
  const paint = () => effects.paint({ copy: c, source, defaults, options: { ...options, livingParts: options.livingParts ? { ...options.livingParts } : null } });
  function syncLiving() {
    if (options.livingParts) {
      const values = Object.values(options.livingParts);
      state.living = values.some(value => value === null) ? null : values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
    }
    effects.aggregate(Boolean(options.livingParts), state.living); paint();
  }
  // First paint creates native category inputs before any mode-change reads them.
  syncLiving();
  return {
    change(field: { name: string; value: string }) {
      if (retired) return false;
      // Comparison may explicitly replace the aggregate, even while the UI is read-only.
      if (field.name === 'living' && options.livingParts) { options.livingParts = null; syncLiving(); return false; }
      if (field.name === 'budgetStartup') options.startupMonths = Number(field.value);
      else if (field.name === 'budgetExtras') options.extras = model.amount(field.value);
      else if (field.name === 'budgetLivingMode') options.livingParts = field.value === 'categories'
        ? livingPartsSchema.parse(Object.fromEntries(livingKeys.map(key => [key, model.amount(effects.readPart(key))]))) : null;
      else if (field.name.startsWith('budget-') && options.livingParts) {
        const key = livingKeys.find(key => field.name === `budget-${key}`); if (!key) return false;
        options.livingParts[key] = model.amount(field.value);
      } else return false;
      syncLiving(); return true;
    },
    resetFees() { if (!retired) { options.extras = null; effects.clearExtras(); paint(); } },
    destroy() { retired = true; },
  };
}
