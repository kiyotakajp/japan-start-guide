import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),hash=text=>createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');

test('actual comparison host and panel share the result tree with strict controllers and no legacy DOM builder',async()=>{
 const[view,owner,controller,panel,entry,shell,binding,language]=await Promise.all(['frontend/route/SchoolComparisonHost.tsx','frontend/route/school-comparison-owner.ts','frontend/route/school-comparison-controller.ts','frontend/route/school-comparison-panel.ts','frontend/route/school-compare-entry.ts','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx','frontend/route/language-entry.tsx'].map(read));
 assert.match(view,/<section ref=/);assert.match(view,/<SchoolComparison /);assert.match(shell,/<SchoolComparisonHost/);assert.match(binding,/comparison=createComparisonOwner/);assert.match(binding,/comparison\?\.retire/);assert.match(controller,/createSchoolComparisonHost\(result\)/);assert.match(controller,/root.JSGStudyPlan.calculate/);assert.match(entry,/Object.freeze\(createSchoolComparisonController\(root\)\)/);
 assert.doesNotMatch(view+owner+controller+panel+entry,/createRoot|createElement\(|innerHTML|dangerouslySetInnerHTML|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|as any\b|localStorage|sessionStorage|fetch\(/);
 const bridge=language.slice(language.indexOf('export function mountSchoolComparison('),language.indexOf('export function mountResultCatalogue('));assert.match(bridge,/owner.update\(view\)/);assert.match(bridge,/else render\(host/);assert.match(bridge,/owner\?\.register\(retire\)/);
});

test('generated comparison facade preserves its old URL, one model/copy and the original native size ceiling',async()=>{
 const[built,mirror,shared]=await Promise.all(['dist/client/assets/school-compare-compat.js','assets/js/school-compare.js','dist/client/assets/route-languages.js'].map(read));assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/route/school-compare-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');
 assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|createRoot|createElement/);assert.doesNotMatch(shared,/Compare up to three schools\. Remove one before adding another/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 const sizes=await measureIslands();assert.equal(islandBudgets.schoolCompare.bytes,27882);assert.equal(islandBudgets.schoolCompare.gzip,9938);assert.ok(sizes.schoolCompare.bytes<=27882);assert.ok(sizes.schoolCompare.gzip<=9938);assert.equal(islandBudgets.routeOverview.bytes,37285);assert.equal(islandBudgets.routeAffordability.bytes,27220);
});

test('all independent native comparison evidence, original JSX and whole original integration test remain frozen',async()=>{
 const raw=await read('test/helpers/comparison-owner-original.json');assert.equal(hash(raw),'9c28dbe2eac832c3da96a32eda35e4ba4738a869f84ed0e027c78de8e9208788');const proof=JSON.parse(raw);assert.equal(proof.models.length,269);assert.equal(proof.frames.length,39);assert.equal(hash(await read('frontend/route/SchoolComparison.tsx')),proof.sources['frontend/route/SchoolComparison.tsx']);assert.equal(hash(await read('test/personal-route-comparison.test.js')),proof.sources['test/personal-route-comparison.test.js']);
 assert.equal(hash(await read('test/helpers/flow-layout-original.json')),'9fbd8e157e3f44cc4849c60a2bbdc7cf3a5a68cd645eefcd8bb8e1a944a2c874');assert.equal(hash(await read('test/journey-plan.test.js')),'4143780a70bfe15cf277dfab5400865132600d6a88941343aa2b222005c6ab4c');
});

test('comparison controller at both URL forms and planner stay owner-only for GET/HEAD without querying records',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]),calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Comparison must not query private records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 for(const path of ['/assets/js/school-compare.js','/react-assets/assets/school-compare-compat.js','/personal-route.html'])for(const method of ['get','head']){const response=await request(app)[method](path);assert.equal(response.status,503);const directives=response.headers['cache-control'].split(',').map(value=>value.trim());assert.ok(directives.includes('private'));assert.ok(directives.includes('no-store'));}assert.deepEqual(calls,[]);
});
