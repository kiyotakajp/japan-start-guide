import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { gzipSync } from 'node:zlib';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const [bundle, facade] = await Promise.all(['dist/client/assets/study-budget-model.js', 'assets/js/study-plan.js'].map(read));
function models() {
  const context = createContext({});
  runInContext(bundle, context); runInContext(facade, context); return context;
}
test('account and planner load the data-only calculation once before the facade, without a React dependency', async () => {
  assert.ok(Buffer.byteLength(bundle) < 6500); assert.ok(gzipSync(bundle).length < 2800);
  assert.doesNotMatch(bundle, /react-dom|react\.production|createRoot|localStorage|document\.|fetch\(|sourceMappingURL/);
  for (const file of ['account.html', 'personal-route.html']) {
    const html = await read(file), scripts = [...html.matchAll(/<script[^>]+src="([^"?]+)/g)].map(match => match[1]);
    const model = scripts.indexOf('/react-assets/assets/study-budget-model.js'), legacy = scripts.indexOf('assets/js/study-plan.js');
    assert.ok(model >= 0 && model < legacy); assert.equal(scripts.filter(path => path.includes('study-budget-model.js')).length, 1);
    assert.ok(html.split('\n').find(line => line.includes('src="assets/js/study-plan.js')).includes('&amp;study-budget-core=typed-v1'));
  }
});
test('public compatibility method delegates its state, timestamp and existing validators to the exact compiled model', () => {
  const context = models(), model = context.JSGStudyBudgetModel, plan = context.JSGStudyPlan;
  const state = { school: 'language-0', months: 12, start: '', reserve: 15, tuition: 800000, rent: 41000, living: 64000, flight: 0, setup: 0, funds: 0 };
  const now = new Date(2027, 0, 15), expected = plan.calculate(state, now); let calls = 0;
  context.JSGStudyBudgetModel = { calculateStudyBudget(actual, time, rules) { calls++; assert.equal(actual, state); assert.equal(time, now); assert.equal(rules.validDuration, plan.validDuration); return model.calculateStudyBudget(actual, time, rules); } };
  assert.deepEqual(plan.calculate(state, now), expected); assert.equal(calls, 1);
  assert.equal(state.start, ''); assert.equal(state.tuition, 800000);
});
test('duration rules remain live and normalized estimates are not silently clamped by the new calculation', () => {
  const context = models(), plan = context.JSGStudyPlan;
  const state = { school: 'university-0', months: 24, start: '2028-04', reserve: 15, tuition: 800000, rent: 41000, living: 64000, flight: 0, setup: 0, funds: 0 };
  assert.ok(plan.calculate(state));
  context.JSGJourneyHousing = { duration: () => 48 };
  assert.equal(plan.calculate(state), null); assert.equal(state.months, 24); assert.ok(plan.calculate({ ...state, months: 48 }));
});
test('legacy facade has no duplicate budget formulas and the shared core has no persistence or DOM', async () => {
  const core = await read('frontend/route/study-budget-model.ts');
  assert.match(facade, /JSGStudyBudgetModel\.calculateStudyBudget\(state, now, \{ numeric, validDuration \}\)/);
  assert.doesNotMatch(facade, /const subtotal|const contingency|const monthsLeft|monthlySavings:|const gap = Math\.max/);
  assert.doesNotMatch(core, /createRoot|localStorage|document\.|fetch\(|state\.[a-zA-Z]+\s*=(?!=)|:\s*any\b|as any\b|@ts-nocheck/);
});
test('Docker typechecks have the shared VM fixture declarations but the runtime image ships no test harness', async () => {
  const docker = (await read('Dockerfile')).replaceAll('\r', '');
  const builder = docker.split(' AS builder\n')[1].split('FROM node:22-alpine AS runtime')[0];
  assert.match(builder, /^COPY test\/helpers \.\/test\/helpers$/m);
  assert.ok(builder.indexOf('COPY test/helpers') < builder.indexOf('RUN pnpm build'));
  assert.doesNotMatch(docker.split(' AS runtime\n')[1], /^COPY[^\n]*\btest(?:-react)?\//m);
  for (const file of ['test/helpers/study-budget-source.js', 'test/helpers/study-budget-source.d.ts']) assert.ok(await read(file));
});
