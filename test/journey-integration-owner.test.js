import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {islandBudgets,measureIslands} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),hash=text=>createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');
test('journey UI and field handlers are strict JSX in the existing result tree, with no legacy DOM builder or persistence',async()=>{
 const[view,controller,entry,model,shell,binding]=await Promise.all(['frontend/route/JourneyIntegration.tsx','frontend/route/journey-integration-controller.ts','frontend/route/journey-plan-entry.ts','frontend/route/journey-integration-model.ts','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx'].map(read));
 assert.match(view,/<section ref=/);assert.match(view,/<aside ref=/);assert.match(view,/<input ref=/);assert.match(shell,/<JourneyIntegration/);assert.match(binding,/integration=createJourneyIntegration/);assert.match(binding,/integration\?\.retire/);assert.match(entry,/mountJourneyIntegration/);
 assert.doesNotMatch(view+controller+entry+model,/createRoot|createElement|innerHTML|dangerouslySetInnerHTML|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|as any\b|localStorage|sessionStorage|fetch\(/);assert.match(model,/calculateJourneyPlan\(answers,root,rules\)/);assert.match(controller,/if\(!config.modern\)/);
});
test('generated old-URL journey facade borrows the exact live model and one renderer, below its original footprint',async()=>{
 const[built,mirror,shared]=await Promise.all(['dist/client/assets/journey-plan-compat.js','assets/js/journey-plan.js','dist/client/assets/route-languages.js'].map(read));
 assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/route/journey-plan-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|function calculateJourneyPlan|fundingGap|extraBase/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 const size=(await measureIslands()).journeyPlan;assert.equal(islandBudgets.journeyPlan.bytes,28206);assert.equal(islandBudgets.journeyPlan.gzip,10641);assert.ok(size.bytes<=28206);assert.ok(size.gzip<=10641);assert.equal(islandBudgets.routeFlow.bytes,19526);assert.equal(islandBudgets.studyCareer.bytes,23178);assert.equal(islandBudgets.journeyHousing.bytes,20461);
});
test('native 30 models / 105 UI frames and both whole journey integration files stay frozen',async()=>{
 const raw=await read('test/helpers/journey-owner-original.json');assert.equal(hash(raw),'6d3d2d160b0103ec04030a9681a760ae63b57b34bf40b77586bf404e2a0eace5');const proof=JSON.parse(raw);assert.equal(proof.models.length,30);assert.equal(proof.frames.length,105);assert.equal(hash(await read('test/journey-plan.test.js')),'4143780a70bfe15cf277dfab5400865132600d6a88941343aa2b222005c6ab4c');assert.equal(hash(await read('test/personal-route-journey.test.js')),'3b3f40664f70f893494bdba6f0d59740a1c2b266414362c9ae91a05d57404c1d');
});
test('planner and both journey facade URL forms stay owner-only for GET/HEAD without accessing records',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Private presentation must not query records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 for(const path of ['/assets/js/journey-plan.js','/react-assets/assets/journey-plan-compat.js','/personal-route.html'])for(const method of ['get','head']){const reply=await request(app)[method](path);assert.equal(reply.status,503);const directives=reply.headers['cache-control'].split(',').map(value=>value.trim());assert.ok(directives.includes('private'));assert.ok(directives.includes('no-store'));}assert.deepEqual(calls,[]);
});
