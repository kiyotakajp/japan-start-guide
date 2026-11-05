import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),hash=value=>createHash('sha256').update(value.replaceAll('\r\n','\n')).digest('hex');

test('whole work-plan JSX and strict controller replace the native builder in the one result tree',async()=>{
  const[view,owner,entry,summary,account,shell,binding]=await Promise.all(['frontend/work/WorkPlan.tsx','frontend/work/plan-owner.ts','frontend/work/plan-entry.ts','frontend/work/WorkPlanSummary.tsx','frontend/account/BudgetSummaries.tsx','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx'].map(read));
  for(const pattern of [/<section ref=\{f.attach.section\}/,/<form className="trip-form"/,/<WorkReadiness/,/<WorkRegionPicker/,/<ResultSummary/,/<WorkPlanSummary/])assert.match(view,pattern);
  assert.match(shell,/<WorkPlan frame=/);assert.match(binding,/workPlan=createWorkPlanOwner|workPlan=owner;paint\(\);owner.prepare/);assert.match(binding,/workPlan\?\.retire/);assert.match(owner,/models.JSGWorkBudget.calculate\(state\)/);assert.match(owner,/config.onChange\(state,c.saved,c.storage\)/);
  assert.match(summary,/function WorkPlanSummary/);assert.match(account,/<WorkPlanSummary \{\.\.\.props\}/);assert.doesNotMatch(view+owner+entry+summary,/createRoot|createElement\(|innerHTML|dangerouslySetInnerHTML|replaceChildren|cloneNode|@ts-nocheck|@ts-ignore|:\s*any\b|as any\b|localStorage|sessionStorage|fetch\(/);
});
test('old work-plan URL and frozen public API remain generated below the original native footprint',async()=>{
  const[built,mirror,shared]=await Promise.all(['dist/client/assets/work-plan-compat.js','assets/js/work-plan.js','dist/client/assets/route-languages.js'].map(read));assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/work/plan-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|createRoot|createElement/);assert.doesNotMatch(shared,/Flights, preparation and mandatory payments depend on your circumstances/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
  const dom=new JSDOM('',{runScripts:'outside-only'});try{dom.window.eval(mirror);const api=dom.window.JSGWorkPlan;assert.deepEqual(Object.keys(api),['copy','tasks','summary','mount']);assert.equal(Object.isFrozen(api),true);assert.equal(api.tasks.length,2);assert.equal(api.summary.length,3);assert.equal(api.mount.length,4);assert.equal(api.mount(null,{goal:'study'},'ru',()=>{}),null);assert.equal(api.mount(null,{goal:'work',languagePath:'school'},'ru',()=>{}),null);}finally{dom.window.close();}
  const sizes=await measureIslands();assert.deepEqual(islandBudgets.workPlan,{file:'assets/work-plan-compat.js',bytes:31327,gzip:11460});assert.ok(sizes.workPlan.bytes<=31327);assert.ok(sizes.workPlan.gzip<=11460);assert.equal(islandBudgets.workReadiness.bytes,20423);
});
test('333 native UI states, 528 original task payloads and whole original integration remain immutable',async()=>{
  const raw=await read('test/helpers/work-plan-original.json'),model=await read('test/helpers/work-plan-model-original.json');assert.equal(hash(raw),'769134f99430935ceda4c4d3cacd786e3ee9cd01d056b718c98c925377aac12d');assert.equal(hash(model),'e61183b1c2179a19576afc52a0863233dd2eb9880175c689617d3f8c4f4c70c3');const proof=JSON.parse(raw);assert.equal(proof.frames.length,333);assert.equal(JSON.parse(model).models.length,528);assert.equal(hash(await read('test/personal-route-account-trip.test.js')),proof.sources['test/personal-route-account-trip.test.js']);
  assert.equal(hash(await read('test/helpers/flow-layout-original.json')),'9fbd8e157e3f44cc4849c60a2bbdc7cf3a5a68cd645eefcd8bb8e1a944a2c874');assert.equal(hash(await read('test/journey-plan.test.js')),'4143780a70bfe15cf277dfab5400865132600d6a88941343aa2b222005c6ab4c');
});
test('both work-plan URLs and planner remain owner-only for GET and HEAD with no database reads',async()=>{
  const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]),calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Work plan must not query private records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
  for(const path of ['/assets/js/work-plan.js','/react-assets/assets/work-plan-compat.js','/personal-route.html'])for(const method of ['get','head']){const response=await request(app)[method](path);assert.equal(response.status,503);const directives=response.headers['cache-control'].split(',').map(value=>value.trim());assert.ok(directives.includes('private'));assert.ok(directives.includes('no-store'));}assert.deepEqual(calls,[]);
});
