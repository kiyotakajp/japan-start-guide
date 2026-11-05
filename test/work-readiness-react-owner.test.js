import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),hash=value=>createHash('sha256').update(value.replaceAll('\r\n','\n')).digest('hex');

test('readiness content, lifetime and model are authored in strict TS/JSX, not a second legacy DOM builder',async()=>{
  const[view,owner,model,entry,shell,binding,bridge,work,plan]=await Promise.all(['frontend/work/WorkReadiness.tsx','frontend/work/readiness-owner.ts','frontend/work/readiness-model.ts','frontend/work/readiness-entry.ts','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx','frontend/route/language-entry.tsx','frontend/work/WorkPlan.tsx','frontend/work/plan-owner.ts'].map(read));
  assert.match(view,/<article data-work-check/);assert.match(shell,/createPortal\(<WorkReadiness/);assert.match(binding,/attachReadiness\(/);assert.match(binding,/for\(const owner of readiness.values\(\)\)owner.retire/);assert.match(bridge,/cohort.attachReadiness\(host,data,actions\)/);
  assert.match(work,/<section ref=\{f.attach.readiness\}/);assert.match(work,/<WorkReadiness host=\{f.parent\}/);assert.match(plan,/child=createReadinessOwner/);assert.match(plan,/child\?\.retire/);
  assert.doesNotMatch(view+owner+model+entry,/createRoot|createElement\(|innerHTML|dangerouslySetInnerHTML|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|as any\b|localStorage|sessionStorage|fetch\(/);
});
test('readiness keeps its URL, frozen public signatures, single model and native size limits',async()=>{
  const[built,mirror,shared]=await Promise.all(['dist/client/assets/work-readiness-compat.js','assets/js/work-readiness.js','dist/client/assets/route-languages.js'].map(read));assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/work/readiness-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|createRoot|createElement/);assert.doesNotMatch(shared,/Your education has not been matched to the list/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
  const dom=new JSDOM('',{runScripts:'outside-only'});try{dom.window.eval(mirror);const api=dom.window.JSGWorkReadiness;assert.deepEqual(Object.keys(api),['copy','assess','mount']);assert.equal(Object.isFrozen(api),true);assert.equal(api.assess.length,0);assert.equal(api.mount.length,4);}finally{dom.window.close();}
  const sizes=await measureIslands();assert.deepEqual(islandBudgets.workReadiness,{file:'assets/work-readiness-compat.js',bytes:20423,gzip:7793});assert.ok(sizes.workReadiness.bytes<=20423);assert.ok(sizes.workReadiness.gzip<=7793);
});
test('independent 4476 native model cases, 30 full UI frames and whole original test remain frozen',async()=>{
  const raw=await read('test/helpers/work-readiness-original.json');assert.equal(hash(raw),'c6f4df1b6faa78f3334ac60bda9a22a6a2642b69c577d48bb6c283b060227197');const proof=JSON.parse(raw);assert.equal(proof.models.length,4476);assert.equal(proof.frames.length,30);assert.equal(hash(await read('test/work-readiness.test.js')),proof.sources['test/work-readiness.test.js']);
  assert.equal(hash(await read('test/helpers/work-explorer-native-source.txt')),proof.sources['assets/js/work-explorer.js']);
  assert.equal(hash(await read('test/helpers/work-explorer-native.json')),'eff0961ea000210be8186d59a1e04db9a90e3d22612b1425a7ea6d619cc294f0');
  // The guide URL is now generated. Keep the exact original source frozen and
  // replay its complete model/UI contracts; never replace the old hashes.
  assert.equal(hash(await read('test/helpers/work-guide-native-source.txt')),proof.sources['assets/js/work-guide.js']);
  assert.equal(hash(await read('test/helpers/work-guide-native.json')),'9e4042ea092f2ac6df179fd43b48a03047c33a838e768b269db2fa19e2ac9600');
});
test('both readiness URLs and the planner remain owner-only for GET/HEAD without record queries',async()=>{
  const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]),calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Readiness must not query private records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
  for(const path of ['/assets/js/work-readiness.js','/react-assets/assets/work-readiness-compat.js','/personal-route.html'])for(const method of ['get','head']){const response=await request(app)[method](path);assert.equal(response.status,503);const directives=response.headers['cache-control'].split(',').map(value=>value.trim());assert.ok(directives.includes('private'));assert.ok(directives.includes('no-store'));}assert.deepEqual(calls,[]);
});
