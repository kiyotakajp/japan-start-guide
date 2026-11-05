import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const [bundle, facade] = await Promise.all(['dist/client/assets/journey-plan-model.js', 'assets/js/journey-plan.js'].map(read));

test('journey model is planner-only, compact and data-only with no React, DOM, storage, network or catalogue payload', () => {
  assert.ok(Buffer.byteLength(bundle) < 4200); assert.ok(gzipSync(bundle).length < 1900);
  assert.match(bundle, /JSGJourneyPlanModel/); assert.doesNotMatch(bundle, /react-dom|createRoot|localStorage|document\.|fetch\(|sourceMappingURL|https?:\/\/|JASSO/);
});
test('journey facade delegates exact arguments and live root/rules once, retaining the frozen public API', () => {
  const context = createContext({}); runInContext(bundle, context); runInContext('this.modelRoot=globalThis', context);
  const value = {}, answers = {}, normalized = {}, result = {}; let normalCalls = 0, calculateCalls = 0, firstRules;
  context.JSGJourneyPlanModel = {
    normalizeJourneyPlan(input, rules) { normalCalls++; assert.equal(input, value); firstRules = rules; assert.equal(rules.month('2028-04'), true); assert.equal(rules.month(['2028-04']), false); assert.equal(rules.number('0'), 0); return normalized; },
    calculateJourneyPlan(input, ports, rules) { calculateCalls++; assert.equal(input, answers); assert.equal(ports, context.modelRoot); assert.equal(rules, firstRules); assert.equal(rules.addMonths, context.JSGJourneyPlan.addMonths); return result; },
  };
  runInContext(facade, context);
  assert.equal(context.JSGJourneyPlan.normalize(value), normalized); assert.equal(context.JSGJourneyPlan.calculate(answers), result); assert.equal(normalCalls, 1); assert.equal(calculateCalls, 1);
  assert.ok(Object.isFrozen(context.JSGJourneyPlan)); assert.deepEqual(Object.keys(context.JSGJourneyPlan), ['normalize', 'calculate', 'mount', 'copy', 'addMonths', 'itinerary']);
});
test('old normalization and composition are removed, while calendar/city rules, itinerary and presentation remain compatible', async () => {
  const typed = await read('frontend/route/journey-integration-model.ts');
  const bridge = typed.slice(typed.indexOf(' const normalize='), typed.indexOf(' function itinerary('));
  assert.match(bridge, /normalizeJourneyPlan\(value,rules\)/); assert.match(bridge, /calculateJourneyPlan\(answers,root,rules\)/);
  assert.doesNotMatch(bridge, /extraBase|fundingGap|knownTotal|\.reduce\(|Math\.|moving=|gapMonths/);
  assert.match(typed, /function itinerary\(answers:/); assert.match(await read('frontend/route/journey-plan-entry.ts'), /function mount\(/);
  const core = await read('frontend/route/journey-plan-model.ts');
  assert.doesNotMatch(core, /globalThis|document\.|localStorage|fetch\(|createRoot|:\s*any\b|as any\b|@ts-nocheck|answers\.\w+\s*=(?!=)/);
});
test('HTML loads the stable model once before the facade, and account loads neither new model nor legacy journey UI', async () => {
  const [html, account] = await Promise.all(['personal-route.html', 'account.html'].map(read));
  assert.equal(html.split('journey-plan-model.js?v=typed-v1').length, 2); assert.ok(html.indexOf('journey-plan-model.js') < html.indexOf('src="assets/js/journey-plan.js'));
  assert.match(html, /journey-plan\.js\?v=step-current-v1&amp;model=typed-v1/); assert.doesNotMatch(account, /journey-plan(?:-model)?\.js/);
});
