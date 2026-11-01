import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { createContext, runInContext } from 'node:vm';
import { createBudgetControls, livingKeys, budgetOptionsSchema, budgetControlsCopySchema, livingPartsSchema } from '../frontend/route/budget-controls';
import type { BudgetControlsData, BudgetControlsState, BudgetControlsModel, LivingParts } from '../frontend/route/budget-controls';

const context = createContext(); runInContext(await readFile(new URL('../assets/js/route-budget.js', import.meta.url), 'utf8'), context);
const model = context.JSGRouteBudget as BudgetControlsModel;
const copy = { startupMonths: 'Buffer', months: 'months', extrasInput: 'Extras', unknown: 'Unknown', extraNote: 'No double counting', details: 'Living costs', bundle: 'One total', categories: 'Categories', categoriesNote: 'Replaces the aggregate', perMonth: 'yen/month', sourceLiving: 'JASSO 2023', food: 'Food', utilities: 'Utilities', transport: 'Transport', health: 'Health', personal: 'Personal' };
function mount(input: unknown = undefined, amount: number | null = 64000) {
  const state: BudgetControlsState = { living: amount, budgetOptions: input }, defaults = livingPartsSchema.parse(model.defaults);
  const fields = Object.fromEntries(livingKeys.map(key => [key, String(defaults[key] ?? '')]));
  let view: BudgetControlsData | undefined, aggregate: { active: boolean; amount: number | null } | undefined, clears = 0;
  const ui = createBudgetControls(state, copy, 'https://example.com/jasso', model, {
    paint(data) { view = data; }, readPart: key => fields[key]!, aggregate(active, amount) { aggregate = { active, amount }; }, clearExtras() { clears++; },
  });
  return { state, fields, ui, options: () => budgetOptionsSchema.parse(state.budgetOptions), view: () => view!, aggregate: () => aggregate!, clears: () => clears };
}

test('all 1024 category combinations preserve existing normalization, null/zero semantics and aggregate replacement', () => {
  for (let mask = 0; mask < 1024; mask++) {
    const values = [0, null, 32000, 100000000], parts = Object.fromEntries(livingKeys.map((key, index) => [key, values[(mask >> (index * 2)) & 3]])) as LivingParts;
    const input = { extras: mask % 2 ? 0 : null, startupMonths: [1, 3, 6][mask % 3], livingParts: parts }, expected = budgetOptionsSchema.parse(model.normalize(input)), ctx = mount(input, 99999);
    assert.deepEqual(ctx.options(), expected); assert.equal(ctx.state.living, Object.values(parts).some(value => value === null) ? null : Object.values(parts).reduce<number>((sum, value) => sum + (value ?? 0), 0));
    assert.equal(ctx.aggregate().active, true); assert.equal(ctx.aggregate().amount, ctx.state.living);
  }
});

test('categories replace the bundle, preserve native draft values on toggles, and do not create a second budget total', () => {
  const ctx = mount(); ctx.fields.food = '42000'; ctx.fields.transport = '0';
  assert.equal(ctx.ui.change({ name: 'budgetLivingMode', value: 'categories' }), true); assert.equal(ctx.state.living, 70000);
  assert.equal(ctx.ui.change({ name: 'budget-health', value: '' }), true); assert.equal(ctx.state.living, null); assert.equal(ctx.options().livingParts?.health, null);
  ctx.ui.change({ name: 'budgetLivingMode', value: 'bundle' }); assert.equal(ctx.options().livingParts, null); assert.equal(ctx.state.living, null);
  ctx.fields.health = '0'; ctx.ui.change({ name: 'budgetLivingMode', value: 'categories' }); assert.equal(ctx.state.living, 67000);
  assert.equal(Object.hasOwn(ctx.state, 'total'), false);
});

test('comparison can explicitly abandon categories without overwriting its replacement aggregate', () => {
  const ctx = mount({ livingParts: model.defaults }); ctx.state.living = 123456;
  assert.equal(ctx.ui.change({ name: 'living', value: '123456' }), false); assert.equal(ctx.options().livingParts, null);
  assert.equal(ctx.state.living, 123456); assert.equal(ctx.aggregate().active, false);
});

test('resetting school/course fees clears extras only, preserving categories, startup buffer and explicit zero', () => {
  const ctx = mount({ livingParts: model.defaults, startupMonths: 6, extras: 0 }), parts = ctx.options().livingParts;
  ctx.ui.resetFees(); assert.equal(ctx.options().extras, null); assert.equal(ctx.clears(), 1); assert.equal(ctx.options().startupMonths, 6); assert.deepEqual(ctx.options().livingParts, parts);
  ctx.ui.change({ name: 'budgetExtras', value: '0' }); assert.equal(ctx.options().extras, 0);
  for (const value of ['-1', '1.5', '100000001', '', 'bad']) { ctx.ui.change({ name: 'budgetExtras', value }); assert.equal(ctx.options().extras, null); }
});

test('destroyed controllers cannot update the shared settings, clear extras, repaint or change read-only state', () => {
  const ctx = mount({ extras: 7 }), before = structuredClone(ctx.state), view = ctx.view(), aggregate = ctx.aggregate(); ctx.ui.destroy();
  assert.equal(ctx.ui.change({ name: 'budgetLivingMode', value: 'categories' }), false); ctx.ui.resetFees();
  assert.deepEqual(ctx.state, before); assert.equal(ctx.view(), view); assert.equal(ctx.aggregate(), aggregate); assert.equal(ctx.clears(), 0);
});

test('unknown category names cannot add keys and runtime contracts reject malformed defaults/copy', () => {
  const ctx = mount({ livingParts: model.defaults }), before = ctx.options();
  assert.equal(ctx.ui.change({ name: 'budget-prototype', value: '1' }), false); assert.deepEqual(ctx.options(), before);
  assert.equal(livingPartsSchema.safeParse({ ...model.defaults as object, unexpected: 1 }).success, false);
  assert.equal(livingPartsSchema.safeParse({ food: '32000' }).success, false); assert.equal(budgetControlsCopySchema.safeParse({ ...copy, categoriesNote: 1 }).success, false);
});
