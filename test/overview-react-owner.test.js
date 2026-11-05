import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {islandBudgets,measureIslands} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),hash=text=>createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');

test('actual overview and alternative controls are JSX in the existing result owner, with strict read-only models',async()=>{
 const [overview,affordability,controller,alternative,entry,affordEntry,model,affordModel,shell,binding]=await Promise.all(['frontend/route/RouteOverview.tsx','frontend/route/Affordability.tsx','frontend/route/overview-controller.ts','frontend/route/affordability-controller.ts','frontend/route/overview-entry.ts','frontend/route/affordability-entry.ts','frontend/route/overview-model.ts','frontend/route/affordability-model.ts','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx'].map(read));
 assert.match(overview,/<section ref=/);assert.match(overview,/<ResultSummary/);assert.match(overview,/<Affordability/);assert.match(affordability,/<button ref=/);assert.match(affordability,/<section ref=/);assert.match(shell,/<RouteOverview/);assert.match(binding,/overview=createOverview/);assert.match(binding,/overview\?\.retire/);assert.match(entry,/ui\.mountOverview/);assert.match(affordEntry,/mountAffordability/);
 assert.doesNotMatch(overview+affordability+controller+alternative+entry+affordEntry+model+affordModel,/createRoot|innerHTML|dangerouslySetInnerHTML|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|as any\b|localStorage|sessionStorage|fetch\(/);
 assert.doesNotMatch(overview+affordability+alternative+entry+affordEntry+model+affordModel,/createElement\(/);assert.equal((controller.match(/createElement\(/g)||[]).length,1);assert.match(controller,/const holder=result.ownerDocument.createElement\('span'\)/);
 assert.match(model,/root\.JSGRouteBudget\.calculate/);assert.match(affordModel,/root\.JSGSchoolFees\.quote/);assert.match(alternative,/config\.apply\(config\.clone\(fresh.next\)/);
});

test('exact generated overview and affordability facades preserve their old URLs below the native byte ceilings',async()=>{
 const sizes=await measureIslands(),shared=await read('dist/client/assets/route-languages.js');assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 for(const [name,key,bytes,gzip]of [['route-overview','routeOverview',37285,12191],['route-affordability','routeAffordability',27220,9214]]){
  const built=await read('dist/client/assets/'+name+'-compat.js'),mirror=await read('assets/js/'+name+'.js');
  assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/route/'+name.replace('route-','')+'-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|createRoot|data-overview-owned|data-affordability-owned/);assert.equal(islandBudgets[key].bytes,bytes);assert.equal(islandBudgets[key].gzip,gzip);assert.ok(sizes[key].bytes<=bytes);assert.ok(sizes[key].gzip<=gzip);
 }
 assert.equal(islandBudgets.routeFlow.bytes,19526);assert.equal(islandBudgets.journeyPlan.bytes,28206);assert.equal(islandBudgets.journeyHousing.bytes,20461);assert.equal(islandBudgets.journeySummary.bytes,2490);
});

test('independent native models, 216 UI frames and whole journey integration files remain frozen',async()=>{
 const checks=[['test/helpers/overview-owner-original.json','71b29cfff42607ce72ce4e4cfcbf2a4f50f2719f809cafc313ec8c46faef6dc1',45,180],['test/helpers/affordability-owner-original.json','c424c79fdd7839152b13505ad5aa2bee08e607e0bbee3ba80f28ba7986713467',14,36]];
 for(const[file,digest,models,frames]of checks){const raw=await read(file);assert.equal(hash(raw),digest);const proof=JSON.parse(raw);assert.equal(proof.models.length,models);assert.equal(proof.frames.length,frames);}
 assert.equal(hash(await read('test/journey-plan.test.js')),'4143780a70bfe15cf277dfab5400865132600d6a88941343aa2b222005c6ab4c');assert.equal(hash(await read('test/personal-route-journey.test.js')),'3b3f40664f70f893494bdba6f0d59740a1c2b266414362c9ae91a05d57404c1d');assert.equal(hash(await read('test/helpers/flow-layout-original.json')),'9fbd8e157e3f44cc4849c60a2bbdc7cf3a5a68cd645eefcd8bb8e1a944a2c874');
});

test('both old and built overview/alternative URLs and planner stay owner-only for GET/HEAD without reading records',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]),calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Presentation must not query private records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 for(const path of ['/assets/js/route-overview.js','/react-assets/assets/route-overview-compat.js','/assets/js/route-affordability.js','/react-assets/assets/route-affordability-compat.js','/personal-route.html'])for(const method of ['get','head']){const reply=await request(app)[method](path);assert.equal(reply.status,503);assert.match(reply.headers['cache-control'],/private, no-store/);}assert.deepEqual(calls,[]);
});
