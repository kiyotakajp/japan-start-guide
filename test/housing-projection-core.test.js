import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const [bundle, facade, core] = await Promise.all(['dist/client/assets/journey-housing-model.js', 'assets/js/journey-housing.js', 'frontend/route/housing-projection-model.ts'].map(read));

test('housing projection facade forwards the unchanged answer identity and live root/stage hooks exactly once', () => {
  const context = createContext({}); runInContext(bundle, context); runInContext('this.modelRoot = globalThis', context);
  context.JSGJourneyPlan = { copy: Object.fromEntries(['ru', 'en', 'jp'].map(language => [language, { hints: [] }])) };
  const answers = Object.freeze({ studyPlan: {} }), expected = {}; let calls = 0;
  context.JSGJourneyHousingModel = { ...context.JSGJourneyHousingModel, projectJourneyHousing(value, ports, stages) {
    calls++; assert.equal(value, answers); assert.equal(ports, context.modelRoot);
    assert.equal(stages.duration, context.JSGJourneyHousing.duration); assert.equal(stages.stage, context.JSGJourneyHousing.stage); return expected;
  } };
  runInContext(facade, context);
  assert.equal(context.JSGJourneyHousing.project(answers), expected); assert.equal(calls, 1);
  assert.ok(Object.isFrozen(context.JSGJourneyHousing));
});

test('cross-stage formulas move to the shared typed model without adding a second model, store, catalogue or renderer', async () => {
  const authored=await read('frontend/route/journey-housing-entry.ts');
  const bridge = authored.slice(authored.indexOf('const project='), authored.indexOf('for(const language'));
  assert.match(bridge, /projectJourneyHousing\(answers,root,\{duration,stage\}\)/);
  assert.doesNotMatch(bridge, /Math\.|budgetOptions|transitionScope|64000|\.push\(|const original/);
  assert.doesNotMatch(core, /globalThis|document\.|localStorage|fetch\(|createRoot|:\s*any\b|as any\b|@ts-nocheck|answers\.\w+\s*=(?!=)/);
  assert.doesNotMatch(core, /import .+ from ['"](?:react|zod)|JSGStudyContinuation\.normalize\([^)]*,[^)]*,/);
  const entry = await read('frontend/route/housing-model-entry.ts');
  assert.match(entry, /export \{ projectJourneyHousing \} from '.\/housing-projection-model'/);
  assert.match(facade, /mountJourneyHousing/); assert.match(facade, /osakaDorm/);
});
