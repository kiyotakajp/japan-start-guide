import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('the ledger owns actual strict JSX fields, summaries, charts, history and editor over the original account state',async()=>{
 const[view,controller,model,core,route,dashboard]=await Promise.all(['frontend/account/LedgerPanels.tsx','frontend/account/ledger-controller.ts','frontend/account/ledger-model.ts','frontend/account/account-entry.ts','frontend/account/route-entry.ts','frontend/account/dashboard-entry.ts'].map(read));
 for(const name of ['GoalCard','BudgetChooser','BudgetStats','EntryPanel','SpendingPanel','HistoryPanel','PlanEditor'])assert.match(view,new RegExp('function '+name));
 assert.match(controller,/createRoot\(host!\)/);assert.match(controller,/state\(\)!\.entries=entries/);assert.doesNotMatch(view+controller+model,/innerHTML|replaceChildren|dangerouslySetInnerHTML|document\.createElement|@ts-nocheck|@ts-ignore|:\s*any\b|fetch\(|localStorage|sessionStorage|indexedDB/);
 assert.doesNotMatch(core,/entriesList\.replaceChildren|planSelect\.replaceChildren|summarySaved\.textContent|spendingBar\.append/);assert.match(core,/JSGAccountLedger\.beginRead/);assert.match(core,/JSGAccountLedger\?\.reset/);assert.match(route,/JSGAccountLedger\.prefill/);assert.match(dashboard,/JSGAccountLedger\.selectPlan/);assert.doesNotMatch(route+dashboard,/form\.elements\.namedItem\(key\)/);
});
test('both original planner URLs are exact generated mirrors over the existing one-renderer graph and unchanged old budgets',async()=>{
 for(const[source,artifact,mirror,jsx]of[['frontend/account/planner-entry.ts','account-planner-react.js','account-planner.js',true],['frontend/account/planner-model-entry.ts','planner-model-compat.js','planner-model.js',false]]){
  const[built,compat]=await Promise.all([read('dist/client/assets/'+artifact),read('assets/js/'+mirror)]);assert.equal(compat.replaceAll('\r\n','\n'),`/* GENERATED from ${source}. Edit TypeScript${jsx?'/React':''} sources; see docs/REACT_MIGRATION.md. */\n`+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production/);
 }
 assert.equal(((await read('dist/client/assets/account-arrival-react.js')).match(/rendererPackageName/g)||[]).length,1);const sizes=await measureIslands();for(const key of ['accountLedger','plannerModel']){assert.ok(sizes[key].bytes<=islandBudgets[key].bytes,key+' raw');assert.ok(sizes[key].gzip<=islandBudgets[key].gzip,key+' gzip');}assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountDashboard.bytes,78000);assert.equal(islandBudgets.accountRoute.bytes,34000);
});
test('ledger and model proofs and all original account integration bodies remain independently frozen',async()=>{
 for(const[file,sha]of[['test/helpers/account-ledger-original.json','6ec580a70df954202411004611244f5f933d0db842f8150b17abc94e0292c79a'],['test/helpers/planner-model-original.json','f4ec1605268185b228cc8dc5dfdb125deede66279a82c199d0d2a976e077cbd1'],['test/account-planner.test.js','69539336fd0bc6dbb547352226aa2f8c33b3e94545a869934eb04469391820aa']])assert.equal(createHash('sha256').update((await read(file)).replaceAll('\r\n','\n')).digest('hex'),sha,file);
});
