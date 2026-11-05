import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('actual flow folds, navigation, study/work columns and school help belong to the existing result JSX root',async()=>{
 const [fold,columns,shell,binding,layout,...entries]=await Promise.all(['frontend/route/FlowLayout.tsx','frontend/route/JourneyLayouts.tsx','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx','frontend/route/flow-layout.ts',...['route-flow','journey-next','journey-school','journey-summary'].map(name=>'frontend/route/'+name+'-entry.ts')].map(read));
 assert.match(fold,/<Tag ref=/);assert.match(fold,/<FlowSteps/);assert.match(fold,/<FlowControls/);assert.match(columns,/<aside/);assert.match(columns,/className="school-step-help"/);assert.match(columns,/next-main next-study-main/);assert.match(columns,/next-main next-work-main/);assert.match(shell,/<FlowLayout/);assert.match(binding,/flow:FlowLayoutController/);assert.match(layout,/createJourneyLayouts/);
 assert.doesNotMatch(fold+columns+layout+entries.join(''),/createRoot|dangerouslySetInnerHTML|innerHTML|document\.createElement|@ts-nocheck|@ts-ignore|:\s*any\b|localStorage|sessionStorage|fetch\(/);
});
test('all four old URLs are exact generated projections with no bundled renderer or validation runtime',async()=>{
 const sizes=await measureIslands(),caps={routeFlow:[19526,6943],journeyNext:[13427,5568],journeySchool:[5388,2303],journeySummary:[2490,1180]};
 for(const name of ['route-flow','journey-next','journey-school','journey-summary']){
  const built=await read('dist/client/assets/'+name+'-compat.js'),mirror=await read('assets/js/'+name+'.js');
  assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/route/'+name+'-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError/);
 }
 for(const[key,[bytes,gzip]]of Object.entries(caps)){assert.equal(islandBudgets[key].bytes,bytes);assert.equal(islandBudgets[key].gzip,gzip);assert.ok(sizes[key].bytes<=bytes,key);assert.ok(sizes[key].gzip<=gzip,key);}
 assert.equal(((await read('dist/client/assets/route-languages.js')).match(/rendererPackageName/g)||[]).length,1);
});
test('all 240 original states and the full existing journey integration file stay frozen',async()=>{
 const original=(await read('test/helpers/flow-layout-original.json')).replaceAll('\r\n','\n');assert.equal(createHash('sha256').update(original).digest('hex'),'9fbd8e157e3f44cc4849c60a2bbdc7cf3a5a68cd645eefcd8bb8e1a944a2c874');assert.equal(JSON.parse(original).cases.length,240);
 assert.equal(createHash('sha256').update((await read('test/journey-plan.test.js')).replaceAll('\r\n','\n')).digest('hex'),'4143780a70bfe15cf277dfab5400865132600d6a88941343aa2b222005c6ab4c');
 const delta=(await read('test/helpers/flow-layout-owner-delta.json')).replaceAll('\r\n','\n');assert.equal(createHash('sha256').update(delta).digest('hex'),'0b90682f17af51afa37aa45ff35a90ca2389692f8cff43adf65e515cf18cfaf4');assert.equal(JSON.parse(delta).cases.length,24);
});
test('both coordinator URL forms and the planner retain owner-only GET/HEAD gating without database reads',async()=>{
 const [{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Private presentation must not read records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 const paths=['/personal-route.html',...['route-flow','journey-next','journey-school','journey-summary'].flatMap(name=>['/assets/js/'+name+'.js','/react-assets/assets/'+name+'-compat.js'])];
 for(const path of paths)for(const method of ['get','head']){const response=await request(app)[method](path).expect(503);assert.match(response.headers['cache-control'],/private, no-store/);if(method==='get')assert.doesNotMatch(response.text,/JSGRouteFlow|JSGJourneyNext|next-main|school-step-help/);}
 assert.deepEqual(calls,[]);
});
