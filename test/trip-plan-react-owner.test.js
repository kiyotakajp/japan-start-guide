import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),hash=value=>createHash('sha256').update(value.replaceAll('\r\n','\n')).digest('hex');
test('the complete trip form, itinerary and summary are JSX in the one existing result tree',async()=>{
 const[view,owner,entry,summary,account,shell,binding]=await Promise.all(['frontend/travel/TripPlan.tsx','frontend/travel/trip-plan-owner.ts','frontend/travel/trip-plan-entry.ts','frontend/travel/TripPlanSummary.tsx','frontend/account/BudgetSummaries.tsx','frontend/route/ResultShell.tsx','frontend/route/result-shell-binding.tsx'].map(read));
 for(const pattern of [/<section ref=\{f.attach.section\}/,/<form className="trip-form"/,/className="trip-itinerary"/,/<TripPlanSummaryContent/,/<ResultSummary/])assert.match(view,pattern);
 assert.match(shell,/<TripPlan frame=/);assert.match(binding,/tripPlan=owner;paint\(\);owner.prepare/);assert.match(binding,/tripPlan\?\.retire/);assert.match(owner,/model.calculate\(state\)/);assert.match(owner,/config.onChange\(state,c.saved,c.storage\)/);assert.match(account,/<TripPlanSummary \{\.\.\.props\}/);
 assert.doesNotMatch(view+owner+entry+summary,/createRoot|createElement\(|innerHTML|dangerouslySetInnerHTML|replaceChildren|cloneNode|@ts-nocheck|@ts-ignore|:\s*any\b|as any\b|localStorage|sessionStorage|fetch\(/);
});
test('trip planner keeps its stable generated URL, frozen API, original arities and native budget cap',async()=>{
 const[built,mirror,shared]=await Promise.all(['dist/client/assets/trip-plan-compat.js','assets/js/trip-plan.js','dist/client/assets/route-languages.js'].map(read));assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/travel/trip-plan-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');
 assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|createRoot|createElement/);assert.doesNotMatch(shared,/Visa, luggage or other unlisted costs/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 const dom=new JSDOM('',{runScripts:'outside-only'});try{dom.window.eval(mirror);const api=dom.window.JSGTripPlan;assert.deepEqual(Object.keys(api),['copy','summary','mount','tasks']);assert.equal(Object.isFrozen(api),true);assert.equal(api.summary.length,3);assert.equal(api.mount.length,6);assert.equal(api.tasks.length,1);assert.equal(api.mount(null,{goal:'work'},'ru',()=>{},()=>false),null);}finally{dom.window.close();}
 const sizes=await measureIslands();assert.deepEqual(islandBudgets.tripPlan,{file:'assets/trip-plan-compat.js',bytes:34710,gzip:11993});assert.ok(sizes.tripPlan.bytes<=34710);assert.ok(sizes.tripPlan.gzip<=11993);assert.equal(islandBudgets.workPlan.bytes,31327);
});
test('trip native UI/copy/model references and original full work/trip integration stay immutable',async()=>{
 const ui=await read('test/helpers/trip-plan-original.json'),model=await read('test/helpers/trip-plan-model-original.json');assert.equal(hash(ui),'6ac098ae39940c6cd270b4b89e0cd658fde40e636ac85e25f444ba0367972c02');assert.equal(hash(model),'4603a66a27cedeff534227bf76e51f60405efa671d9ad4859eff20f8cce8070f');const proof=JSON.parse(ui);assert.equal(proof.frames.length,342);assert.equal(JSON.parse(model).cases.length,192);assert.equal(hash(await read('test/personal-route-account-trip.test.js')),proof.sources['test/personal-route-account-trip.test.js']);assert.equal(hash(await read('test/personal-route-summary.test.js')),'fd7efce35304e2286a0ee2c990734e94e60eeeb082666aae986c37e716e2a704');assert.equal(hash(await read('test/helpers/work-plan-original.json')),'769134f99430935ceda4c4d3cacd786e3ee9cd01d056b718c98c925377aac12d');
});
test('trip facades and result remain owner-only for GET and HEAD without private data reads',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]),calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Private data must not be read');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 for(const path of ['/assets/js/trip-plan.js','/react-assets/assets/trip-plan-compat.js','/personal-route.html'])for(const method of ['get','head']){const response=await request(app)[method](path);assert.equal(response.status,503);const directives=response.headers['cache-control'].split(',').map(value=>value.trim());assert.ok(directives.includes('private'));assert.ok(directives.includes('no-store'));}assert.deepEqual(calls,[]);
});
