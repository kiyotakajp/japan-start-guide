import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const [bundle, facade] = await Promise.all(['dist/client/assets/study-budget-model.js', 'assets/js/study-plan.js'].map(read));
function fixture() {
  const context = createContext({}); runInContext(bundle, context); runInContext(facade, context); runInContext('this.modelRoot = globalThis', context); return context;
}
const catalog = { study: { language: { institutions: [{ name: 'School', city: 'Tokyo / Kyoto' }] } } };
const answers = { city: 'tokyo', budget: 1500000, targetDate: '2028-04', studyTarget: 'college' };
const value = { school: 'language-0', city: 'Tokyo', months: 12, start: '', tuition: 800000, reserve: 15, feeMode: 'manual' };

test('the compatibility method forwards the original saved plan, answers, catalogue and live root to the compiled normalizer', () => {
  const context = fixture(), model = context.JSGStudyBudgetModel, plan = context.JSGStudyPlan; let calls = 0;
  context.JSGStudyBudgetModel = { ...model, normalizeStudyPlan(saved, input, source, rules, ports) {
    calls++; assert.equal(saved, value); assert.equal(input, answers); assert.equal(source, catalog); assert.equal(ports, context.modelRoot);
    assert.equal(rules.schools, plan.schools); assert.equal(rules.cities, plan.cities); assert.equal(rules.numeric('0'), 0); assert.equal(rules.numeric(''), null);
    return model.normalizeStudyPlan(saved, input, source, rules, ports);
  } };
  const before = JSON.stringify(value), result = plan.normalize(value, answers, catalog);
  assert.equal(result.tuition, 800000); assert.equal(result.city, 'Tokyo'); assert.equal(result.start, ''); assert.equal(calls, 1); assert.equal(JSON.stringify(value), before);
});
test('optional models remain live across calls and a fixed-duration correction clears only the returned quote', () => {
  const context = fixture(), plan = context.JSGStudyPlan, first = plan.normalize(value, answers, catalog);
  context.JSGJourneyHousing = { duration: () => 24 };
  const next = plan.normalize(value, answers, catalog);
  assert.equal(first.months, 12); assert.equal(first.tuition, 800000); assert.equal(next.months, 24); assert.equal(next.tuition, null); assert.equal(next.feeMode, '');
  assert.equal(value.months, 12); assert.equal(value.tuition, 800000);
});
test('city and fee-mode policy stay on the host while base normalization and optional model orchestration have no duplicate implementation', async () => {
  const core = await read('frontend/route/study-normalization.ts');
  assert.match(facade, /JSGStudyBudgetModel\.normalizeStudyPlan\(value, answers, catalog/);
  assert.match(facade, /selectCity: \(value, locations, answers\) =>/); assert.match(facade, /feeMode: \(value, school\) =>/);
  assert.doesNotMatch(facade, /const state = \{ version: 2|state\.budgetOptions =|state\.housingReference =|state\.continuation =|const moneyKeys/);
  assert.doesNotMatch(core, /createRoot|localStorage|document\.|fetch\(|globalThis|:\s*any\b|as any\b|@ts-nocheck/);
});
test('both consumers revision the shared model and facade together without changing load order', async () => {
  for (const file of ['account.html', 'personal-route.html']) {
    const html = await read(file);
    assert.equal(html.split('study-budget-model.js?v=normalization-v1').length, 2);
    const host = html.split('\n').find(line => line.includes('src="assets/js/study-plan.js?'));
    assert.ok(host.includes('&amp;study-normalization=typed-v1'));
    assert.ok(html.indexOf('study-budget-model.js') < html.indexOf('src="assets/js/study-plan.js'));
  }
});
