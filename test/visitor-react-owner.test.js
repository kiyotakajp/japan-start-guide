import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {measureIslands,measureFrontend,islandBudgets} from '../scripts/frontend-budget.js';

test('visitor production modal uses typed JSX in the shared tree and the old URL is only a verified generated compatibility mirror',async()=>{
  const [entry,travel,view,binding,build,compat,docker,mirror,extension]=await Promise.all(['frontend/travel-main.ts','frontend/visitor/travel-entry.ts','frontend/visitor/VisitorCurrency.tsx','frontend/visitor/binding.ts','scripts/build-frontend.ts','scripts/visitor-compat.ts','Dockerfile','assets/js/visitor-tools.js','dist/client/assets/visitor-tools-compat.js'].map(path=>readFile(path,'utf8')));
  assert.match(entry,/import '\.\/visitor\/travel-entry'/);assert.doesNotMatch(entry,/import '\.\.\/assets\/js\/visitor-tools\.js'/);assert.doesNotMatch(travel,/legacy-view/);
  assert.match(view,/<dialog id="currencyConverter"/);assert.match(view,/runtime\.joinTravelTree/);assert.match(view,/runtime\.createPortal/);assert.doesNotMatch(view+binding,/createRoot|hydrateRoot|dangerouslySetInnerHTML|innerHTML|:\s*any\b|@ts-ignore|@ts-nocheck/);
  assert.match(binding,/createVisitorRates/);assert.match(build,/await verifyVisitorCompatibility\(\)/);assert.match(compat,/built!==mirror/);assert.match(docker,/COPY scripts\/visitor-compat\.ts/);
  const header='/* GENERATED from frontend/visitor/entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n';assert.equal(mirror.replaceAll('\r\n','\n'),header+extension.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client/);
  const islands=await measureIslands();assert.ok(islands.visitorCompat.bytes<=26000);assert.ok(islands.visitorCompat.gzip<=11000);assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.travelEngine.gzip,10000);
  const{pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
});
test('visitor compatibility artifact and travel page remain owner-only for GET and HEAD without touching the database',async()=>{
  const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[];
  const app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Private static converter must not access accounts');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
  for(const path of ['/travel.html','/react-assets/assets/visitor-tools-compat.js','/assets/js/visitor-tools.js'])for(const method of ['get','head']){
    const response=await request(app)[method](path).expect(503);assert.match(response.headers['cache-control'],/private, no-store/);if(method==='get')assert.doesNotMatch(response.text,/VisitorTools|currencyConverter/);
  }assert.deepEqual(calls,[]);
});
