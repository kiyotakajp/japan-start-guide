import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const [bundle, facade] = await Promise.all(['dist/client/assets/study-budget-model.js', 'assets/js/study-plan.js'].map(read));
function fixture(instrument) {
  const context = createContext({}); runInContext(bundle, context); runInContext('this.modelRoot = globalThis', context);
  if (instrument) context.JSGStudyBudgetModel = instrument(context.JSGStudyBudgetModel, context);
  runInContext(facade, context); return context;
}
const value = { school: 'language-0', city: 'Tokyo', months: 12, start: '', reserve: 15, tuition: 800000, rent: 57000, living: 64000, flight: 0, setup: 0, funds: 1500000 };

test('the facade shares the exact compiled numeric rule and live duration wrappers across normalization and calculation', () => {
  const calls = []; let numeric;
  const context = fixture((model, ctx) => {
    numeric = model.studyNumeric;
    return { ...model,
      studyDurationOptions(school, ports) { calls.push('options'); assert.equal(ports, ctx.modelRoot); return model.studyDurationOptions(school, ports); },
      validStudyDuration(state, options) { calls.push('valid'); assert.equal(state, value); assert.equal(options, ctx.JSGStudyPlan.durationOptions); return model.validStudyDuration(state, options); },
      calculateStudyBudget(state, now, rules) { assert.equal(rules.numeric, numeric); assert.equal(rules.validDuration, ctx.JSGStudyPlan.validDuration); return model.calculateStudyBudget(state, now, rules); },
      normalizeStudyPlan(saved, answers, catalog, rules, ports) { assert.equal(rules.numeric, numeric); assert.equal(rules.durations, model.studyDurations); assert.equal(rules.referenceRent, model.referenceStudyRent); return model.normalizeStudyPlan(saved, answers, catalog, rules, ports); },
    };
  });
  const before = JSON.stringify(value); assert.ok(context.JSGStudyPlan.calculate(value));
  assert.deepEqual(calls, ['valid', 'options']);
  const catalog = { study: { language: { institutions: [{ name: 'School', city: 'Tokyo' }] } } };
  assert.equal(context.JSGStudyPlan.normalize(value, { city: 'tokyo' }, catalog).tuition, 800000); assert.equal(JSON.stringify(value), before);
});
test('loading or replacing the optional duration model changes subsequent checks without cached defaults or rewriting saved months', () => {
  const context = fixture(), plan = context.JSGStudyPlan;
  assert.deepEqual(Array.from(plan.durationOptions('language-0')), [6, 12, 15, 18, 21, 24]); assert.equal(plan.validDuration(value), true);
  context.JSGJourneyHousing = { duration: () => 48 };
  assert.deepEqual(Array.from(plan.durationOptions('language-0')), [48]); assert.equal(plan.validDuration(value), false);
  context.JSGJourneyHousing = { duration: () => 12 }; assert.equal(plan.validDuration(value), true); assert.equal(value.months, 12);
});
test('numeric, duration and month implementations exist only in the typed rules module, with no browser or persistence dependency', async () => {
  const [rules, budget, normalizer] = await Promise.all(['frontend/route/study-rules.ts', 'frontend/route/study-budget-model.ts', 'frontend/route/study-normalization.ts'].map(read));
  assert.doesNotMatch(facade, /Number\.isSafeInteger|const durations = \[|const limit = 100000000|months <= 24|city === "Tokyo" \? 57000/);
  assert.match(facade, /studyDurationOptions\(school, root\)/); assert.match(facade, /validStudyDuration\(state, durationOptions\)/);
  assert.match(budget, /isStudyStartMonth\(state.start\)/); assert.match(normalizer, /isStudyStartMonth\(value\?\.start\)/);
  assert.doesNotMatch(budget + normalizer, /\/\^20\\d/);
  assert.doesNotMatch(rules, /globalThis|localStorage|document\.|fetch\(|createRoot|:\s*any\b|as any\b|@ts-nocheck/);
});
test('both consumers revision the shared rules and their compatibility facade together', async () => {
  for (const file of ['account.html', 'personal-route.html']) {
    const html = await read(file);
    assert.equal(html.split('study-budget-model.js?v=route-budget-v1').length, 2);
    const host = html.split('\n').find(line => line.includes('src="assets/js/study-plan.js?'));
    assert.ok(host.includes('&amp;study-rules=typed-v1'));
    assert.ok(html.indexOf('study-budget-model.js') < html.indexOf('src="assets/js/study-plan.js'));
  }
});
