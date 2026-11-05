import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
const hash=value=>createHash('sha256').update(value.replaceAll('\r\n','\n')).digest('hex');

test('career and future sections, native controls and inline guide are JSX in the existing result root',async()=>{
 const[view,guide,controller,model,entry,shell,binding]=await Promise.all(['frontend/route/StudyCareer.tsx','frontend/route/WorkGuide.tsx','frontend/route/study-career-controller.ts','frontend/route/study-career-model.ts','frontend/route/study-career-entry.ts','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx'].map(read));
 for(const tag of ['section','details','summary','input','select','option'])assert.match(view,new RegExp('<'+tag+'[ >]'));
 assert.match(view,/<WorkRegionPicker/);assert.match(view,/<WorkGuideInline/);assert.match(guide,/export function WorkGuideInline/);assert.match(shell,/<StudyCareer/);assert.match(binding,/career=createStudyCareer/);assert.match(binding,/career\?\.retire/);assert.match(entry,/ui\.mountStudyCareer/);assert.match(controller,/config\.notify/);
 assert.doesNotMatch(view+controller+model+entry,/createRoot|dangerouslySetInnerHTML|innerHTML|createElement|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|localStorage|sessionStorage|fetch\(/);
 assert.doesNotMatch(controller+model+entry,/tuition\s*=|funds\s*=|japanese\s*=|education\s*=/);
});

test('career keeps the same URL as an exact generated model/projection with no second renderer or raised ceilings',async()=>{
 const[built,mirror,shared]=await Promise.all(['dist/client/assets/study-career-compat.js','assets/js/study-career.js','dist/client/assets/route-languages.js'].map(read));
 assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/route/study-career-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');
 assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 const sizes=await measureIslands();assert.equal(islandBudgets.studyCareer.bytes,23178);assert.equal(islandBudgets.studyCareer.gzip,8408);assert.ok(sizes.studyCareer.bytes<=23178);assert.ok(sizes.studyCareer.gzip<=8408);assert.equal(islandBudgets.routeFlow.bytes,19526);assert.equal(islandBudgets.journeyNext.bytes,13427);
});

test('all native career results and whole original journey integrations remain frozen',async()=>{
 const raw=await read('test/helpers/study-career-original.json'),proof=JSON.parse(raw);assert.equal(hash(raw),'9737e2b06a5c1163ba6d841fc42b6a3cea00e876059a7e7f203fbb45dbbd3a62');assert.equal(proof.models.length,1194);assert.equal(proof.frames.length,30);
 for(const file of ['test/personal-route-journey.test.js','test/journey-plan.test.js'])assert.equal(hash(await read(file)),proof.sources[file]);
 assert.equal(hash(await read('test/helpers/flow-layout-original.json')),'9fbd8e157e3f44cc4849c60a2bbdc7cf3a5a68cd645eefcd8bb8e1a944a2c874');
});

test('both career script forms and planner remain owner-only for GET and HEAD, without reading private records',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Private presentation must not query records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 for(const path of ['/assets/js/study-career.js','/react-assets/assets/study-career-compat.js','/personal-route.html'])for(const method of ['get','head']){const response=await request(app)[method](path).expect(503);assert.match(response.headers['cache-control'],/private, no-store/);if(method==='get')assert.doesNotMatch(response.text,/JSGStudyCareer|data-career-enabled|study-career-body/);}assert.deepEqual(calls,[]);
});
