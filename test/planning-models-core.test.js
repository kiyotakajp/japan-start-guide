import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {gzipSync} from 'node:zlib';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('shared planning model is compact and contains no renderer, persistence, network or duplicated source catalogue',async()=>{
 const bundle=await read('dist/client/assets/planning-models.js');assert.ok(Buffer.byteLength(bundle)<12500);assert.ok(gzipSync(bundle).length<5000);assert.doesNotMatch(bundle,/react-dom|createRoot|localStorage|document\.|fetch\(|https?:\/\/|sourceMappingURL/);
});
test('account, route and travel declare one planning model before their first consumer; stable facade revisions are coordinated',async()=>{
 for(const file of ['account.html','personal-route.html','travel.html']){const source=await read(file);assert.equal(source.split('planning-models.js?v=typed-v1').length,2);const consumers=[...source.matchAll(/src="assets\/js\/(?:study-continuation|trip-budget|work-budget)\.js[^"\n]*/g)];assert.ok(consumers.length);for(const consumer of consumers){assert.ok(source.indexOf('planning-models.js')<consumer.index);assert.match(consumer[0],/&amp;model=typed-v1/);}}
});
test('retired calculator bodies are removed instead of retained as production fallbacks',async()=>{
 const work=await read('assets/js/work-budget.js'),trip=await read('assets/js/trip-budget.js'),continuation=await read('assets/js/study-continuation.js');
 assert.doesNotMatch(work,/Math\.|\.reduce\(|lines\.push|housingMode ===/);assert.doesNotMatch(trip,/Date\.parse|Math\.|\.reduce\(|lines\.push/);
 const body=continuation.slice(continuation.indexOf('    const continuationRules='));assert.doesNotMatch(body,/tuitionLow|gapMonths|firstBudget|Math\.|innerHTML|createElement/);assert.match(continuation,/function mount\(/);assert.match(continuation,/JSGRouteLanguages\.mountStudyContinuation/);
});
test('React continuation presentation is declarative and layout adapters only configure or move whole hosts',async()=>{
 const [component,binding,housing,next]=await Promise.all(['frontend/route/StudyContinuation.tsx','frontend/route/study-continuation-binding.tsx','frontend/route/journey-housing-controller.ts','frontend/route/journey-next-entry.ts'].map(read));
 assert.doesNotMatch(component+binding,/dangerouslySetInnerHTML|innerHTML\s*=|detailsHtml|:\s*any\b|as any\b|@ts-nocheck/);assert.match(component,/<EducationNotice/);assert.match(component,/<InstitutionFacts/);
 assert.match(housing,/configureStudyContinuation\(result,busy\)/);assert.doesNotMatch(housing,/input\.closest\("label"\)\.firstChild\.textContent|costs\.querySelector\(":scope > p"\)\.textContent/);assert.match(next,/closest\('\[data-continuation-root\]'\)/);
});
