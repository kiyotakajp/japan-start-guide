import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),hash=text=>createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');

test('housing production hosts and both views are JSX in the existing result root with a strict transient controller',async()=>{
 const[view,owner,controller,entry,shell,binding,language]=await Promise.all(['frontend/route/JourneyHousingShell.tsx','frontend/route/journey-housing-owner.ts','frontend/route/journey-housing-controller.ts','frontend/route/journey-housing-entry.ts','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx','frontend/route/language-entry.tsx'].map(read));
 assert.match(view,/<section ref=/);assert.match(view,/<div ref=/);assert.match(view,/<JourneyHousing /);assert.match(view,/<JourneyHousingReport /);assert.match(shell,/<JourneyHousingShell/);assert.match(binding,/housing=createHousingOwner/);assert.match(binding,/housing\?\.retire/);assert.match(controller,/mountJourneyHousingLayout/);assert.match(controller,/notify\(latest,c.title\)/);
 assert.doesNotMatch(view+owner+controller+entry,/createRoot|createElement|innerHTML|dangerouslySetInnerHTML|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|localStorage|sessionStorage|fetch\(/);
 const adapter=language.slice(language.indexOf('interface JourneyHousingBinding'),language.indexOf('interface TuitionReceiptBinding'));assert.doesNotMatch(adapter,/render\(host|render\(report|createRoot/);assert.match(adapter,/cohort\.attachHousing/);
});

test('housing keeps an exact generated old-URL facade and its original ceiling without bundling another model or renderer',async()=>{
 const[built,mirror,shared]=await Promise.all(['dist/client/assets/journey-housing-compat.js','assets/js/journey-housing.js','dist/client/assets/route-languages.js'].map(read));
 assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/route/journey-housing-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|function calculateJourneyHousingStage/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 const sizes=await measureIslands();assert.equal(islandBudgets.journeyHousing.bytes,20461);assert.equal(islandBudgets.journeyHousing.gzip,8597);assert.ok(sizes.journeyHousing.bytes<=20461);assert.ok(sizes.journeyHousing.gzip<=8597);assert.equal(islandBudgets.studyCareer.bytes,23178);assert.equal(islandBudgets.routeFlow.bytes,19526);
});

test('all 27 native housing states, prior whole-flow proof and whole journey integrations remain independently frozen',async()=>{
 const raw=await read('test/helpers/journey-housing-owner-original.json');assert.equal(hash(raw),'1c58b07183d7e084399e96e489f503c71ce3ccf4f2c0b2700ff41c91eb5a69ba');assert.equal(JSON.parse(raw).frames.length,27);assert.equal(hash(await read('test/helpers/flow-layout-original.json')),'9fbd8e157e3f44cc4849c60a2bbdc7cf3a5a68cd645eefcd8bb8e1a944a2c874');assert.equal(hash(await read('test/journey-plan.test.js')),'4143780a70bfe15cf277dfab5400865132600d6a88941343aa2b222005c6ab4c');assert.equal(hash(await read('test/personal-route-journey.test.js')),'3b3f40664f70f893494bdba6f0d59740a1c2b266414362c9ae91a05d57404c1d');
});

test('both housing coordinator URL forms and planner remain owner-only for GET/HEAD without reading records',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Private presentation must not query records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 for(const path of ['/assets/js/journey-housing.js','/react-assets/assets/journey-housing-compat.js','/personal-route.html'])for(const method of ['get','head']){const response=await request(app)[method](path).expect(503);assert.match(response.headers['cache-control'],/private, no-store/);if(method==='get')assert.doesNotMatch(response.text,/JSGJourneyHousing|housing-auto|journey-housing-type/);}assert.deepEqual(calls,[]);
});
