export const workHousingKeys = ['rent', 'utilities', 'management', 'fees', 'deposit'] as const;
type HousingKey = typeof workHousingKeys[number];
type Money = number | null;
export interface WorkBudgetInput { [key: string]: unknown }
export interface WorkBudgetModels {
  JSGHousingData: {
    money: (value: unknown) => Money; cityKey: (value: unknown) => string;
    get: (city: string) => { examples: WorkHousingExample[] };
    planning: (input: { type: string; city: string; rent: number }) => { costs: Record<HousingKey, { low: Money; high: Money }>; sources: Record<string, unknown>[] };
  };
  JSGRouteLanguages?: { normalizeWorkRegions: (value: unknown) => { field: string; specialty: string } };
}
interface WorkHousingExample { type: string; applicable: boolean; low: number; high: Money; area: unknown; url: string; checked?: unknown; [key: string]: unknown }
export interface WorkBudgetState extends Record<HousingKey, Money> {
  version: 1; city: string; regions: { field: string; specialty: string }; start: unknown; months: Money;
  housing: string; housingMode: string; living: Money; transport: Money; reserve: Money; insurance: Money; flight: Money; documents: Money; funds: Money;
}
const integer = (value: unknown, min: number, max: number) => Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max ? Number(value) : null;
const month = (value: unknown) => /^20\d{2}-(0[1-9]|1[0-2])$/.test((value || '') as string) ? value : '';
export function normalizeWorkBudget(value: unknown = {}, answers: WorkBudgetInput = {}, models: WorkBudgetModels): WorkBudgetState {
  const input = (value && typeof value === 'object' ? value : {}) as WorkBudgetInput, initial = !Object.hasOwn(input, 'version');
  const money = (value: unknown) => models.JSGHousingData.money(value);
  return { version: 1, city: models.JSGHousingData.cityKey(input.city ?? answers.city), regions: models.JSGRouteLanguages?.normalizeWorkRegions(input.regions) ?? { field: 'undecided', specialty: 'any' },
    start: month(input.start ?? answers.targetDate), months: integer(input.months === undefined && initial ? 3 : input.months, 1, 12),
    housing: ['apartment', 'share', 'employer'].includes(input.housing as string) ? input.housing as string : 'apartment', housingMode: input.housingMode === 'manual' || input.housing === 'employer' ? 'manual' : 'reference',
    ...Object.fromEntries(workHousingKeys.map(key => [key, money(input[key])])) as Record<HousingKey, Money>,
    living: money(input.living === undefined && initial ? 45000 : input.living), transport: money(input.transport === undefined && initial ? 10000 : input.transport), reserve: money(input.reserve === undefined && initial ? 100000 : input.reserve),
    insurance: money(input.insurance), flight: money(input.flight), documents: money(input.documents), funds: money(input.funds === undefined && initial ? answers.budget : input.funds),
  };
}
export function calculateWorkBudget(input: unknown, answers: WorkBudgetInput = {}, models: WorkBudgetModels) {
  const state = normalizeWorkBudget(input, answers, models), info = models.JSGHousingData.get(state.city);
  const example = state.housingMode === 'reference' ? info.examples.find(item => item.type === state.housing && item.applicable && item.high !== null) : null;
  const band = (value: Money) => ({ low: value, high: value });
  let housing = Object.fromEntries(workHousingKeys.map(key => [key, band(state[key])])) as Record<string, { low: Money; high: Money }>;
  let sources: Record<string, unknown>[] = [];
  if (state.housingMode === 'reference') {
    housing = Object.fromEntries(workHousingKeys.map(key => [key, band(null)]));
    if (example) {
      housing.rent = { low: example.low, high: example.high };
      const low = models.JSGHousingData.planning({ type: state.housing, city: state.city, rent: example.low });
      const high = models.JSGHousingData.planning({ type: state.housing, city: state.city, rent: example.high! });
      for (const key of workHousingKeys.slice(1)) housing[key] = { low: low.costs[key].low, high: high.costs[key].high };
      sources = [{ name: example.area, url: example.url, checked: example.checked }, ...high.sources];
    }
  }
  const lines: { key: string; recurring: boolean; low: Money; high: Money }[] = [];
  for (const key of ['rent', 'utilities', 'management', 'living', 'transport', 'insurance', 'fees', 'deposit', 'flight', 'documents', 'reserve'] as const) {
    const recurring = ['rent', 'utilities', 'management', 'living', 'transport', 'insurance'].includes(key), amount = housing[key] || band(state[key]), factor = recurring ? state.months : 1;
    lines.push({ key, recurring, low: amount.low === null || factor === null ? null : amount.low * factor, high: amount.high === null || factor === null ? null : amount.high * factor });
  }
  const missing = lines.filter(row => row.high === null).map(row => row.key), total = lines.some(row => row.high !== null) ? lines.reduce((sum, row) => sum + (row.high ?? 0), 0) : null;
  const totalLow = total === null ? null : lines.reduce((sum, row) => sum + (row.low ?? 0), 0), complete = !missing.length && Boolean(state.city && state.months);
  return { version: 1, state, lines, missing, complete, total, totalLow, sources, example, gap: complete && state.funds !== null ? Math.max(0, total! - state.funds) : null };
}
