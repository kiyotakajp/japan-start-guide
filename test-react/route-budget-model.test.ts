import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { calculateRouteBudget, normalizeRouteBudget, routeBudgetLivingDefaults, routeBudgetTuition } from '../frontend/route/route-budget-model';
import type { RouteBudgetModels, RouteBudgetState, RouteBudgetSchool, RouteBudgetResult } from '../frontend/route/route-budget-model';
import { calculateStudyBudget } from '../frontend/route/study-budget-model';
import { studyDurationOptions, studyNumeric, validStudyDuration } from '../frontend/route/study-rules';
import { budgetReportModelSchema } from '../frontend/route/budget-report';

const read = (file: string) => readFile(new URL('../' + file, import.meta.url), 'utf8');
const frozen = runInNewContext(await read('test-react/fixtures/route-budget-reference.js')) as (models: RouteBudgetModels) => { normalize: typeof normalizeRouteBudget; calculate: (state: RouteBudgetState, school: RouteBudgetSchool | null | undefined, now?: Date) => RouteBudgetResult | null; tuition: typeof routeBudgetTuition };
const plain = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;
const school = { name: 'School' }, now = new Date(2027, 0, 15);
const base = (): RouteBudgetState => ({ school: 'language-0', city: 'Tokyo', tuition: 1600000, feeMode: 'manual', months: 24, start: '2028-01', rent: 57000, living: 64000, flight: 100000, setup: 200000, reserve: 15, funds: 1500000, budgetOptions: { startupMonths: 3 } });
function ports(kind = 'none', trace?: string[]): RouteBudgetModels {
  const models: RouteBudgetModels = { JSGStudyPlan: { calculate(state, time) { trace?.push('base'); return calculateStudyBudget(state, time ?? now, { numeric: studyNumeric, validDuration: value => validStudyDuration(value, input => studyDurationOptions(input, {})) }); } } };
  if (kind === 'none') return models;
  const first = { url: 'https://school.example/fees', label: 'earlier' }, last = { ...first, label: 'latest' };
  models.JSGSchoolFees = { quote: () => { trace?.push('quote'); return kind === 'official' ? { status: 'available', low: 760000, total: 800000, option: { source: first } } : { status: 'unsupported' }; } };
  models.JSGTuitionEstimate = { get: () => { trace?.push('estimate'); return { status: 'estimate', low: 850000, high: 950000, firstYear: kind === 'firstYear', insurance: kind === 'insurance', items: [{ source: first }, { source: last }] }; } };
  return models;
}

test('normalization retains all 1024 category states, startup defaults, explicit zero and unknown inputs', () => {
  const old = frozen(ports());
  for (let mask = 0; mask < 1024; mask++) {
    const livingParts = Object.fromEntries(Object.keys(routeBudgetLivingDefaults).map((key, index) => [key, [null, 0, '1000', -1][mask >> index * 2 & 3]]));
    const value = Object.freeze({ startupMonths: [1, 3, 6, 2][mask % 4], extras: mask % 2 ? 0 : '', livingParts: Object.freeze(livingParts) });
    const before = JSON.stringify(value); assert.deepEqual(plain(normalizeRouteBudget(value)), plain(old.normalize(value))); assert.equal(JSON.stringify(value), before);
  }
  for (const value of [null, undefined, {}, false, 0, '', { livingParts: [] }, { livingParts: { __proto__: { food: 12 } } }]) assert.deepEqual(plain(normalizeRouteBudget(value)), plain(old.normalize(value)));
  assert.ok(Object.isFrozen(routeBudgetLivingDefaults)); assert.equal(Object.values(routeBudgetLivingDefaults).reduce<number>((sum, value) => sum + value, 0), 64000);
});
test('unified calculation matches the frozen formula across 23040 funding, tariff, duration and living-cost combinations', () => {
  let checked = 0;
  const options = [undefined, { extras: 0 }, { extras: null, startupMonths: 6, livingParts: routeBudgetLivingDefaults }, { extras: 10000, startupMonths: 1, livingParts: { ...routeBudgetLivingDefaults, health: null } }];
  for (const kind of ['none', 'official', 'reference', 'insurance', 'firstYear']) {
    const models = ports(kind), old = frozen(models);
    for (const id of ['language-0', 'college-0']) for (const feeMode of ['manual', 'official', '']) for (const tuition of [null, 0, 800000, -1]) for (const months of [6, 12, 24, 48]) for (const start of ['', '2026-01', '2028-04', 'bad']) for (const budgetOptions of options) for (const funds of [null, 0, 1500000]) {
      const state = Object.freeze({ ...base(), school: id, feeMode, tuition, months, start, budgetOptions, funds }), before = JSON.stringify(state);
      const next = calculateRouteBudget(state, school, now, models), previous = old.calculate(state, school, now);
      assert.deepEqual(plain(next), plain(previous)); if (next && previous) assert.deepEqual(Object.keys(next), Object.keys(previous));
      assert.equal(JSON.stringify(state), before); checked++;
    }
  }
  assert.equal(checked, 23040);
});
test('every catalogue school/campus retains actual quotes, estimates, date handling and valid report output', async t => {
  const context = createContext({}); runInContext(await read('dist/client/assets/study-budget-model.js'), context);
  for (const name of ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'tuition-estimate', 'study-plan']) runInContext(await read(`assets/js/${name}.js`), context);
  const models = context as unknown as RouteBudgetModels & { JSGGuideCatalog: unknown; JSGStudyPlan: RouteBudgetModels['JSGStudyPlan'] & { schools: (catalog: unknown) => (RouteBudgetSchool & { id: string })[]; cities: (school: RouteBudgetSchool) => string[] } };
  const old = frozen(models); let checked = 0;
  for (const item of models.JSGStudyPlan.schools(models.JSGGuideCatalog)) for (const city of models.JSGStudyPlan.cities(item)) for (const months of [12, 24, 48]) for (const start of ['', '2027-04', '2028-04']) for (const feeMode of ['manual', 'official']) for (const categories of [false, true]) {
    const state = Object.freeze({ ...base(), school: item.id, city, months, start, feeMode, tuition: feeMode === 'manual' ? 123456 : null, budgetOptions: { extras: 0, livingParts: categories ? { ...routeBudgetLivingDefaults, transport: 0 } : null } });
    const next = calculateRouteBudget(state, item, now, models); assert.deepEqual(plain(next), plain(old.calculate(state, item, now)));
    if (next) budgetReportModelSchema.parse(next); checked++;
  }
  assert.ok(checked > 1000); t.diagnostic('Catalogue projections checked: ' + checked);
});
test('startup remains a subset, one-off fees are charged once, categories replace aggregates and funds are not missing costs', () => {
  const models = ports(), result = calculateRouteBudget(base(), school, now, models)!;
  assert.equal(result.total, 5524600); assert.equal(result.startup, 2602450); assert.equal(result.complete, true); assert.ok(result.startup < result.total);
  const six = calculateRouteBudget({ ...base(), budgetOptions: { startupMonths: 6 } }, school, now, models)!;
  assert.equal(six.total, result.total); assert.equal(six.startup - result.startup, 417450);
  const unknownFunds = calculateRouteBudget({ ...base(), funds: null }, school, now, models)!; assert.equal(unknownFunds.complete, true); assert.equal(unknownFunds.gap, null); assert.equal(unknownFunds.missing.some(key => String(key) === 'funds'), false);
  const categories = calculateRouteBudget({ ...base(), living: 999999, budgetOptions: { livingParts: { ...routeBudgetLivingDefaults, transport: 0 } } }, school, now, models)!;
  assert.equal(categories.monthly, 117000); assert.equal(categories.lines.some(line => line.key === 'living'), false);
  const partial = calculateRouteBudget({ ...base(), rent: null, flight: '' }, school, now, models)!;
  assert.deepEqual(partial.missing, ['rent', 'flight']); assert.equal(partial.monthly, null); assert.equal(partial.gap, null);
});
test('tuition preserves manual/official/reference priorities, source deduplication and first-year/insurance boundaries', () => {
  const trace: string[] = [], models = ports('official', trace);
  assert.equal(routeBudgetTuition(base(), school, models).status, 'manual'); assert.deepEqual(trace, []);
  assert.equal(routeBudgetTuition({ ...base(), feeMode: 'official' }, school, models).status, 'official'); assert.deepEqual(trace, ['quote']);
  const state = { ...base(), feeMode: 'official', tuition: null, months: 12 };
  const reference = routeBudgetTuition(state, school, ports('reference')); assert.equal(reference.low, 850000); assert.equal(reference.sources.length, 1); assert.equal(reference.sources[0]!.label, 'latest');
  const insurance = routeBudgetTuition(state, school, ports('insurance')); assert.equal(insurance.high, 932000); assert.equal(insurance.insurance, true);
  assert.equal(routeBudgetTuition({ ...state, months: 24 }, school, ports('firstYear')).status, 'unknown');
  assert.equal(routeBudgetTuition(base(), undefined, models).status, 'unknown');
});
test('live model calls retain order and identity, short circuit invalid budgets and never cache prices', () => {
  const nextTrace: string[] = [], oldTrace: string[] = [], state = { ...base(), feeMode: 'official', tuition: null };
  const models = ports('reference', nextTrace), previous = ports('reference', oldTrace);
  assert.deepEqual(plain(calculateRouteBudget(state, school, now, models)), plain(frozen(previous).calculate(state, school, now))); assert.deepEqual(nextTrace, oldTrace);
  nextTrace.length = 0; assert.equal(calculateRouteBudget({ ...state, months: 13 }, school, now, models), null); assert.deepEqual(nextTrace, ['base']);
  models.JSGSchoolFees = { quote: (_name, actual) => { assert.equal(actual, state); return { status: 'available', low: 100, total: 200, option: { source: { url: 'https://school.example/new' } } }; } };
  assert.equal(calculateRouteBudget(state, school, now, models)!.tuition.high, 200);
  assert.equal(state.tuition, null);
});
