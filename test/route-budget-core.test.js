import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const [bundle, facade] = await Promise.all(['dist/client/assets/study-budget-model.js', 'assets/js/route-budget.js'].map(read));
function fixture(instrument) {
  const context = createContext({}); runInContext(bundle, context); runInContext('this.modelRoot = globalThis', context);
  if (instrument) context.JSGStudyBudgetModel = instrument(context.JSGStudyBudgetModel, context);
  runInContext(facade, context); return context;
}
test('the public unified budget delegates its exact input, school, timestamp and live root once to the compiled model', () => {
  const state = {}, school = { name: 'School' }, now = new Date(), expected = {}, input = { extras: 0 }; let calculations = 0, normalizations = 0;
  const context = fixture((model, ctx) => ({ ...model,
    calculateRouteBudget(actual, selected, time, ports) { assert.equal(actual, state); assert.equal(selected, school); assert.equal(time, now); assert.equal(ports, ctx.modelRoot); calculations++; return expected; },
    normalizeRouteBudget(actual) { assert.equal(actual, input); normalizations++; return expected; },
  }));
  assert.equal(context.JSGRouteBudget.calculate(state, school, now), expected); assert.equal(context.JSGRouteBudget.normalize(input), expected);
  assert.equal(calculations, 1); assert.equal(normalizations, 1);
  assert.equal(context.JSGRouteBudget.amount, context.JSGStudyBudgetModel.studyNumeric);
  assert.equal(context.JSGRouteBudget.defaults, context.JSGStudyBudgetModel.routeBudgetLivingDefaults); assert.ok(Object.isFrozen(context.JSGRouteBudget.defaults));
  assert.deepEqual(Object.keys(context.JSGRouteBudget), ['normalize', 'calculate', 'controls', 'render', 'defaults', 'amount']);
});
test('render and controls still delegate to the existing React bindings with unchanged copy and original objects', () => {
  const context = fixture(), calls = [], host = {}, budget = {}, state = {}, form = {};
  context.JSGRouteLanguages = {
    renderBudgetReport(...args) { calls.push(args); return 'report'; }, mountBudgetControls(...args) { calls.push(args); return 'controls'; },
  };
  assert.equal(context.JSGRouteBudget.render(host, budget, 'jp', 'context'), 'report');
  assert.equal(calls[0][0], host); assert.equal(calls[0][1], budget); assert.equal(calls[0][2], 'jp'); assert.equal(calls[0][4], 'context'); assert.equal(calls[0][3].start, '来日前に準備する資金');
  assert.equal(context.JSGRouteBudget.controls(form, state, 'unknown'), 'controls');
  assert.equal(calls[1][0], form); assert.equal(calls[1][1], state); assert.equal(calls[1][2].start, 'Подготовить к приезду');
  assert.equal(calls[1][3], context.JSGStudyBudgetModel.routeBudgetSource);
});
test('the compatibility facade has no duplicate price/range/startup formulas or numeric/default data', async () => {
  const facade = await read('frontend/route/route-budget-bridge.ts');
  const core = await read('frontend/route/route-budget-model.ts');
  assert.match(facade, /JSGStudyBudgetModel\.calculateRouteBudget\(state, school, now, root\)/);
  assert.match(facade, /JSGStudyBudgetModel\.normalizeRouteBudget\(value\)/);
  assert.doesNotMatch(facade, /function tuition\(|Math\.ceil|Math\.max|Object\.fromEntries|Number\.isSafeInteger|food: 32000|const lines =/);
  assert.doesNotMatch(core, /globalThis|document\.|localStorage|fetch\(|createRoot|:\s*any\b|as any\b|@ts-nocheck|state\.\w+\s*=(?!=)/);
});
test('account and planner declare the data-only model before both consumers and revision the unified facade', async () => {
  for (const file of ['account.html', 'personal-route.html']) {
    const html = await read(file);
    assert.equal(html.split('study-budget-model.js?v=route-budget-v1').length, 2);
    assert.ok(html.indexOf('study-budget-model.js') < html.indexOf('src="assets/js/route-budget.js'));
    const line = html.split('\n').find(line => line.includes('src="assets/js/route-budget.js?'));
    assert.ok(line.includes('&amp;route-budget-core=typed-v1'));
  }
});
