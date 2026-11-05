import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('authentication and profile use actual strict JSX over the canonical account/request owner',async()=>{
 const[view,controller,entry,planner]=await Promise.all(['frontend/account/AuthPanels.tsx','frontend/account/auth-controller.ts','frontend/account/account-entry.ts','frontend/account/planner-entry.ts'].map(read));
 for(const name of ['AccountGuest','AccountAuthentication','AccountProfile'])assert.match(view,new RegExp('function '+name));
 for(const name of ['loginForm','registerForm','passwordResetRequestForm','verificationResendForm','passwordResetForm','profileForm'])assert.match(view,new RegExp('id="'+name+'"'));
 assert.doesNotMatch(view+controller,/dangerouslySetInnerHTML|innerHTML|replaceChildren|document\.createElement|@ts-nocheck|@ts-ignore|:\s*any\b|localStorage|sessionStorage|fetch\(/);
 assert.match(controller,/createRoot\(node!\)/);assert.match(entry,/const accountState:CoreAccountState=/);assert.match(entry,/credentials:'same-origin'/);assert.match(entry,/headers\['X-CSRF-Token'\]=accountState.csrfToken/);assert.match(entry,/authentication\.sessionActive\(generation\)/);assert.match(planner,/host\.JSGAccountAuth\?\.tab/);assert.doesNotMatch(entry,/profileForm\.elements|userName\.textContent|handleAuthSubmit|setFormBusy|resetForm\.addEventListener/);
});
test('the existing account URL is generated strict TypeScript and borrows one renderer without increasing previous ceilings',async()=>{
 const[built,mirror,shared]=await Promise.all(['dist/client/assets/account-core-react.js','assets/js/account.js','dist/client/assets/account-arrival-react.js'].map(read));assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/account-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);const sizes=await measureIslands();assert.ok(sizes.accountCore.bytes<=islandBudgets.accountCore.bytes);assert.ok(sizes.accountCore.gzip<=islandBudgets.accountCore.gzip);assert.equal(islandBudgets.accountLedger.bytes,68000);assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountDashboard.bytes,78000);
});
test('independent auth/profile fingerprints and every original account integration body remain frozen',async()=>{
 for(const[file,sha]of [['test/helpers/account-shell-original.json','95b58e6d3e9cb1f320803b6634b4b3c1ac42a287e7b16a80c094fa48ee5e357c'],['test/account-planner.test.js','69539336fd0bc6dbb547352226aa2f8c33b3e94545a869934eb04469391820aa']])assert.equal(createHash('sha256').update((await read(file)).replaceAll('\r\n','\n')).digest('hex'),sha,file);assert.equal(JSON.parse(await read('test/helpers/account-shell-original.json')).cases.length,57);
});
test('both account script URLs retain the owner-only GET/HEAD gate without database access',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[];const app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Static account scripts must not query users');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});for(const path of ['/react-assets/assets/account-core-react.js','/assets/js/account.js','/account.html'])for(const method of ['get','head']){const reply=await request(app)[method](path).expect(503);assert.match(reply.headers['cache-control'],/private, no-store/);if(method==='get')assert.doesNotMatch(reply.text,/JSGAccountAuth|loginForm|CoreAccountState/);}assert.deepEqual(calls,[]);
});
