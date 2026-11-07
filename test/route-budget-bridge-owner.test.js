import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import request from 'supertest';
import {createApp} from '../server/app.js';
import {islandBudgets} from '../scripts/frontend-budget.js';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8').then(source=>source.replaceAll('\r\n','\n')),sha=v=>createHash('sha256').update(v.replaceAll('\r\n','\n')).digest('hex');
test('the budget bridge is strict live delegation without a DOM builder, renderer, copied calculator or private store',async()=>{
 const [bridge,entry,copy]=await Promise.all(['frontend/route/route-budget-bridge.ts','frontend/route/route-budget-entry.ts','frontend/route/route-budget-copy.ts'].map(read));
 assert.match(bridge,/root\.JSGStudyBudgetModel\.normalizeRouteBudget\(value\)/);assert.match(bridge,/root\.JSGStudyBudgetModel\.calculateRouteBudget\(state, school, now, root\)/);assert.match(bridge,/root\.JSGRouteLanguages\.renderBudgetReport/);assert.match(bridge,/root\.JSGRouteLanguages\.mountBudgetControls/);assert.match(copy,/satisfies Record<Language,Record<string,string>>/);
 assert.doesNotMatch(bridge+entry,/document\.|window\.|fetch\(|localStorage|sessionStorage|createRoot|createElement\(|innerHTML|dangerouslySetInnerHTML|Math\.|Number\.|@ts-ignore|@ts-nocheck|:\s*any\b|as any\b/);assert.equal((bridge.match(/createRouteBudgetCopy\(\)/g)||[]).length,1);
});
test('the served mirror is reproducible, has no renderer and stays within its original complete source footprint',async()=>{
 const [built,mirror,helper,html]=await Promise.all(['dist/client/assets/route-budget-compat.js','assets/js/route-budget.js','scripts/route-budget-compat.ts','dist/pages/personal-route.html'].map(read));
 assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/route/route-budget-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|createRoot|react-dom.production|calculateStudyBudget/);assert.match(helper,/buildRouteBudgetCompatibility/);assert.equal((html.match(/route-budget=typescript-live-v1/g)||[]).length,1);
 assert.deepEqual(islandBudgets.routeBudget,{file:'assets/route-budget-compat.js',bytes:9318,gzip:4056});assert.ok(Buffer.byteLength(mirror)<=9318);assert.ok(gzipSync(mirror).length<=4056);
});
test('every original budget-core and UI assertion remains frozen apart from exact source-inspection prerequisites',async()=>{
 const core=(await read('test/route-budget-core.test.js')).replace("  const facade = await read('frontend/route/route-budget-bridge.ts');\n",'');
 const controls=(await read('test/budget-controls-react.test.js')).replace("test('the legacy calculator no longer builds control markup; its price and total calculations remain separate', async () => {","test('the legacy calculator no longer builds control markup; its price and total calculations remain separate', () => {").replace("  const budgetSource = await readFile(new URL('../frontend/route/route-budget-bridge.ts', import.meta.url), 'utf8');\n",'');
 assert.equal(sha(core),'6b8e53ba5ec9272c8bb352126f3e9cdda89b9ebafa5e5100cc003845308b0b70');assert.equal(sha(controls),'dc84376b7b91f08d03b8e327fc244598baebef7cada49d80202cc804c8912f71');
});
test('both budget URLs revalidate publicly and remain owner-only/no-store on GET/HEAD without database reads',async()=>{
 for(const mode of ['public','owner-only']){
  const calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('No budget facade database reads');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode,ownerEmail:'owner@example.test'}}});
  for(const path of ['/assets/js/route-budget.js','/react-assets/assets/route-budget-compat.js'])for(const method of ['get','head']){
   const response=await request(app)[method](path);assert.equal(response.status,mode==='public'?200:503);assert.match(response.headers['cache-control'],mode==='public'?/^no-cache$/:/private, no-store/);
  }
  assert.deepEqual(calls,[]);
 }
});
