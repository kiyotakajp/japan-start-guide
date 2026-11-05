import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('loading, error and retry use actual strict React over the canonical session request',async()=>{
 const[view,controller,core,planner]=await Promise.all(['frontend/account/StatusPanels.tsx','frontend/account/status-controller.ts','frontend/account/account-entry.ts','frontend/account/planner-entry.ts'].map(read));
 assert.match(view,/function AccountLoading/);assert.match(view,/function AccountLoadError/);assert.match(view,/id="retryAccountBtn"/);assert.match(controller,/createRoot\(host!\)/);assert.match(controller,/await ports.retry\(\)/);assert.match(controller,/epoch===generation/);
 assert.doesNotMatch(view+controller,/innerHTML|dangerouslySetInnerHTML|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|fetch\(|localStorage|sessionStorage/);
 for(const method of ['prepare','start','fail','finish','reset','retire'])assert.match(core,new RegExp('JSGAccountStatus\\.'+method+'\\('));
 assert.doesNotMatch(core,/plannerEl\('account(?:Loading|LoadError)'\)/);assert.doesNotMatch(planner,/retryAccountBtn/);assert.match(planner,/createAccountStatus/);assert.match(planner,/await showLoggedIn\(/);
});
test('independent original status, navigation, auth and account integration proofs remain frozen',async()=>{
 for(const[file,sha]of [['test/helpers/account-status-original.json','58c777bda9ca6176df30af328cb521e5d1bc6377f4a547580ac99b733df5b9e7'],['test/helpers/account-navigation-original.json','09e48e1bf6b7159dd5e53bc51d65d88c26cfe5f3a72632ed5b406e9d8cb4bb96'],['test/helpers/account-shell-original.json','95b58e6d3e9cb1f320803b6634b4b3c1ac42a287e7b16a80c094fa48ee5e357c'],['test/account-planner.test.js','69539336fd0bc6dbb547352226aa2f8c33b3e94545a869934eb04469391820aa']])assert.equal(createHash('sha256').update((await read(file)).replaceAll('\r\n','\n')).digest('hex'),sha,file);
 assert.equal(JSON.parse(await read('test/helpers/account-status-original.json')).cases.length,24);
});
test('status uses the existing planner artifact and single renderer with no ceiling increase',async()=>{
 for(const[source,artifact,mirror]of [['account-entry.ts','account-core-react.js','account.js'],['planner-entry.ts','account-planner-react.js','account-planner.js']]){const[built,copy]=await Promise.all([read('dist/client/assets/'+artifact),read('assets/js/'+mirror)]);assert.equal(copy.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/'+source+'. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production/);}
 const shared=await read('dist/client/assets/account-arrival-react.js');assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);const sizes=await measureIslands();for(const key of ['accountCore','accountLedger']){assert.ok(sizes[key].bytes<=islandBudgets[key].bytes);assert.ok(sizes[key].gzip<=islandBudgets[key].gzip);}assert.equal(islandBudgets.accountCore.bytes,65000);assert.equal(islandBudgets.accountLedger.bytes,68000);
});
