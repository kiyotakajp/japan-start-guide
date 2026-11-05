import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');
const [bundle, facade] = await Promise.all(['dist/client/assets/journey-housing-model.js', 'assets/js/journey-housing.js'].map(read));

test('planner-only model is a compact data-only bundle with no React, catalogue, DOM or persistence dependency', () => {
  assert.ok(Buffer.byteLength(bundle) < 3800); assert.ok(gzipSync(bundle).length < 1800);
  assert.match(bundle, /JSGJourneyHousingModel/);
  assert.doesNotMatch(bundle, /react-dom|createRoot|localStorage|document\.|fetch\(|sourceMappingURL|https?:\/\/|2026-10-22|JASSO/);
});
test('the compatibility stage and moving methods forward exact inputs and live ports once, retaining the existing policies', () => {
  const context = createContext({}); runInContext(bundle, context); runInContext('this.modelRoot = globalThis', context);
  context.JSGJourneyPlan = { copy: Object.fromEntries(['ru', 'en', 'jp'].map(language => [language, { hints: [] }])) };
  const model = context.JSGJourneyHousingModel, input = {}, expected = {}; let stageCalls = 0, movingCalls = 0;
  context.JSGJourneyHousingModel = { ...model,
    calculateJourneyHousingStage(value, ports, policy) { stageCalls++; assert.equal(value, input); assert.equal(ports, context.modelRoot); assert.equal(policy.osakaDorm.rent, 40000); assert.equal(policy.osakaDorm.checked, '2026-10-22'); assert.equal(policy.moving, context.JSGJourneyHousing.moving); return expected; },
    calculateJourneyMoving(from, to, start, policy) { movingCalls++; assert.equal(from, 'Tokyo'); assert.equal(to, 'Kyoto'); assert.equal(start, ''); assert.equal(policy.groups.Tokyo, 1); assert.equal(policy.source, 'https://hikkoshi.suumo.jp/soba/type_tanshin/'); return expected; },
  };
  runInContext(facade, context);
  assert.equal(context.JSGJourneyHousing.stage(input), expected); assert.equal(context.JSGJourneyHousing.moving('Tokyo', 'Kyoto', ''), expected);
  assert.equal(stageCalls, 1); assert.equal(movingCalls, 1); assert.equal(context.JSGJourneyHousing.duration, model.journeyHousingDuration);
  assert.deepEqual(Object.keys(context.JSGJourneyHousing), ['duration', 'moving', 'stage', 'project', 'mount', 'copy']);
});
test('per-stage/moving arithmetic is removed from the compatibility host while presentation stays separate', async () => {
  const core = await read('frontend/route/housing-stage-model.ts');
  const authored=await read('frontend/route/journey-housing-entry.ts');
  const bridge = authored.slice(authored.indexOf('const moving='), authored.indexOf('const project='));
  assert.match(bridge, /calculateJourneyMoving\(from,to,start,\{groups:housingMovingGroups,source:housingMovingSource\}\)/);
  assert.match(bridge, /calculateJourneyHousingStage\(value,root,\{osakaDorm,moving\}\)/);
  assert.doesNotMatch(bridge, /Math\.ceil|const monthly|const rent|const shipment|const renewal/);
  assert.match(authored, /const project=\(answers:HousingProjectionAnswers\)/); assert.match(facade, /mountJourneyHousing/);
  assert.doesNotMatch(core, /globalThis|document\.|localStorage|fetch\(|createRoot|:\s*any\b|as any\b|@ts-nocheck|input\.\w+\s*=(?!=)/);
});
test('the new model is declared once before the housing facade and is not loaded by the account', async () => {
  const [html, account] = await Promise.all(['personal-route.html', 'account.html'].map(read));
  assert.equal(html.split('journey-housing-model.js?v=projection-v1').length, 2);
  assert.ok(html.indexOf('journey-housing-model.js') < html.indexOf('src="assets/js/journey-housing.js'));
  assert.ok(html.split('\n').find(line => line.includes('src="assets/js/journey-housing.js?')).includes('&amp;housing-model=projection-v1'));
  assert.doesNotMatch(account, /journey-housing-model\.js/);
});
