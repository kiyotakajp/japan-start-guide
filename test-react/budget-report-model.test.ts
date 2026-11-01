import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { createContext, runInContext } from 'node:vm';
import { budgetLineKeys, budgetMoney, presentBudgetReport, budgetReportModelSchema } from '../frontend/route/budget-report';

const root = createContext();
for (const name of ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'tuition-estimate', 'study-plan', 'route-budget']) runInContext(await readFile(new URL(`../assets/js/${name}.js`, import.meta.url), 'utf8'), root);
// Narrow read-only contracts to the existing model; no prices or date formulas in this presenter.
interface School { id: string; name: string }
interface ModelBudget { startupLow: number; startup: number; totalLow: number; total: number; monthly: number | null; gap: number | null; complete: boolean; missing: string[]; lines: { key: string; low: number | null; high: number | null; status: string }[] }
const models = root as unknown as { JSGStudyPlan: { schools: (catalogue: unknown) => School[] }; JSGGuideCatalog: unknown; JSGRouteBudget: { calculate: (state: unknown, school: School, now: Date) => ModelBudget } };
const schools = models.JSGStudyPlan.schools(models.JSGGuideCatalog);
const c = Object.fromEntries([...budgetLineKeys, 'start', 'total', 'partial', 'estimate', 'startNote', 'missing', 'unknown', 'official', 'reference', 'manual', 'scenario', 'monthly', 'gap', 'caution', 'insurance', 'range', 'source'].map(key => [key, key]));

test('report projection preserves model totals, unknowns and savings across campuses, durations and funding states', () => {
  let cases = 0;
  for (const school of schools.filter(item => item.id.startsWith('language-')).slice(0, 12)) for (const months of [6, 12, 18, 24]) for (const tuition of [null, 0, 1600000]) for (const funds of [null, 0, 1500000]) for (const start of ['', '2027-04']) {
    const state = { school: school.id, city: 'Kyoto', tuition, feeMode: tuition === null ? 'official' : 'manual', months, start, rent: 41000, living: 64000, flight: 100000, setup: 200000, reserve: 15, funds, budgetOptions: { extras: 0 } };
    const raw = models.JSGRouteBudget.calculate(state, school, new Date('2026-10-29T00:00:00Z')), before = JSON.stringify(raw);
    for (const language of ['ru', 'en', 'jp'] as const) {
      const data = presentBudgetReport(raw, language, c);
      const expected = (low: number, high: number) => low === high ? budgetMoney(language, high) : `${budgetMoney(language, low)} – ${budgetMoney(language, high)}`;
      assert.equal(data.totals[0]?.value, expected(raw.startupLow, raw.startup)); assert.equal(data.totals[1]?.value, expected(raw.totalLow, raw.total));
      assert.equal(data.totals[1]?.note, raw.complete ? 'estimate' : 'partial'); assert.equal(data.rows.length, raw.lines.length + 1);
      assert.equal(data.stats.length, raw.gap === null ? 1 : 2); if (raw.gap !== null) assert.equal(data.stats[1]?.value, budgetMoney(language, raw.gap));
      for (const [index, line] of raw.lines.entries()) { assert.equal(data.rows[index]?.label, line.key); assert.equal(data.rows[index]?.convert, line.low !== null && line.high !== null); if (line.low === null) assert.match(data.rows[index]?.value ?? '', /unknown/); }
      cases++;
    }
    assert.equal(JSON.stringify(raw), before);
  }
  assert.ok(cases >= 2000);
});

test('runtime boundary rejects non-finite/negative amounts, invented line keys and invalid source types', () => {
  const school = schools[0]!;
  const raw = models.JSGRouteBudget.calculate({ months: 12, start: '', reserve: 15, tuition: null, rent: null, living: null, flight: null, setup: null, funds: null }, school, new Date('2026-10-29T00:00:00Z'));
  assert.equal(budgetReportModelSchema.safeParse(raw).success, true);
  assert.equal(budgetReportModelSchema.safeParse({ ...raw, total: NaN }).success, false); assert.equal(budgetReportModelSchema.safeParse({ ...raw, total: '0' }).success, false);
  assert.equal(budgetReportModelSchema.safeParse({ ...raw, gap: -1 }).success, false); assert.equal(budgetReportModelSchema.safeParse({ ...raw, lines: [{ key: 'salary', low: 1, high: 1, status: 'manual' }] }).success, false);
  assert.equal(budgetReportModelSchema.safeParse({ ...raw, tuition: { low: null, high: null, sources: [{ url: 1 }] } }).success, false);
});
