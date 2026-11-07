import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8').then(source=>source.replaceAll('\r\n','\n')),hash=value=>createHash('sha256').update(value.replaceAll('\r\n','\n')).digest('hex');
test('account sync owns one typed session and the notice contents are real JSX using the existing page renderer',async()=>{
 const[model,notice,view,entry,route,travel]=await Promise.all(['frontend/account/sync-model.ts','frontend/account/sync-notice.ts','frontend/account/AccountLimitNotice.tsx','frontend/account/sync-entry.ts','frontend/route/language-entry.tsx','frontend/account/limit-travel-binding.ts'].map(read));
 assert.match(model,/createAccountSync/);assert.match(model,/Object.freeze/);assert.match(model,/X-CSRF-Token/);assert.match(notice,/createElement\('aside'\)/);assert.match(notice,/dialog\[open\]/);assert.match(view,/<p key=/);assert.match(view,/<a key=/);assert.match(view,/<button key=/);assert.match(route,/renderAccountLimitNotice/);assert.match(travel,/joinTravelTree\(host/);
 assert.doesNotMatch(model+notice+view+entry+travel,/innerHTML|replaceChildren|dangerouslySetInnerHTML|cloneNode|createRoot|@ts-ignore|@ts-nocheck|:\s*any\b|as any\b|localStorage|sessionStorage/);
 assert.doesNotMatch(notice,/createElement\(['"](?:p|a|button)['"]\)/);assert.doesNotMatch(entry,/react-dom|from ['"]react['"]/);
});
test('account sync keeps its generated classic URL below its original footprint with no bundled renderer or raised prior cap',async()=>{
 const[built,mirror,route,travel]=await Promise.all(['dist/client/assets/account-sync-compat.js','assets/js/account-sync.js','dist/client/assets/route-languages.js','dist/client/assets/travel-view.js'].map(read));
 assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/sync-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|createRoot/);for(const runtime of [route,travel])assert.equal((runtime.match(/rendererPackageName/g)||[]).length,1);
 const size=(await measureIslands()).accountSync;assert.deepEqual(islandBudgets.accountSync,{file:'assets/account-sync-compat.js',bytes:5317,gzip:2023});assert.ok(size.bytes<=5317);assert.ok(size.gzip<=2023);assert.equal(islandBudgets.tripPlan.bytes,34710);assert.equal(islandBudgets.workPlan.bytes,31327);
});
test('native account API/notice evidence and every original account-sync assertion remain unchanged',async()=>{
 const raw=await read('test/helpers/account-sync-original.json'),proof=JSON.parse(raw);assert.equal(hash(raw),'a0a40f0d48b83be2ece7d900a4dfdb3980ab85fdfd6062f127a1f0657e60fe21');assert.equal(proof.cases.length,261);assert.equal(proof.frames.length,33);assert.equal(proof.productionChanges,false);
 const adapted=(await read('test/account-sync.test.js')).replace("const renderer = await readFile(new URL('../dist/client/assets/route-languages.js', import.meta.url), 'utf8');\n",'').replace('    w.eval(renderer);\n','');assert.equal(hash(adapted),'dad5d49674ca1d735f6842c7383f2e728e36e6cb3bdc12b8c1c7dcd4b01b8a0f');
 assert.equal(hash(await read('test/personal-route-account-trip.test.js')),'72687e8555377ca6b6372f98f1d4f2b797355ebd9ec0dd943e5909ffbfb709c2');
});
test('new account-sync and old URLs stay owner-only on GET/HEAD without private database reads',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]),calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('No private reads');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 for(const path of ['/assets/js/account-sync.js','/react-assets/assets/account-sync-compat.js','/react-assets/assets/route-languages.js','/move.html','/travel.html'])for(const method of ['get','head']){const response=await request(app)[method](path);assert.equal(response.status,503);for(const value of ['no-store','private'])assert.ok(response.headers['cache-control'].split(',').map(value=>value.trim()).includes(value));}assert.deepEqual(calls,[]);
});
