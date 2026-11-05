import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('dashboard, task rows, documents, editor and task writes have one strict React owner',async()=>{
 const paths=['frontend/account/dashboard-controller.ts','frontend/account/dashboard-model.ts','frontend/account/task-controller.ts','frontend/account/DashboardPanels.tsx','frontend/account/TaskPanels.tsx'],sources=await Promise.all(paths.map(read)),[account,planner,saved]=await Promise.all(['frontend/account/account-entry.ts','assets/js/account-planner.js','frontend/account/saved-controller.ts'].map(read));
 assert.doesNotMatch(sources.join(''),/innerHTML|replaceChildren|dangerouslySetInnerHTML|document\.createElement|@ts-ignore|@ts-nocheck|:\s*any\b|localStorage|sessionStorage|indexedDB|fetch\(/);
 assert.match(sources[0],/createRoot\(host!\)/);assert.match(account,/JSGAccountDashboard.prepare\(\)/);assert.match(account,/JSGAccountDashboard.updateTask\(id,changes\)/);assert.match(saved,/ports.taskImport\(/);
 assert.doesNotMatch(account+planner,/function (?:createPlannerTask|addChecklistItem|deleteChecklistItem|addStarterTasks)\b|taskEditForm"\).addEventListener/);
 assert.match(sources[2],/patch.revision>start/);assert.match(sources[2],/ui.editor!==editor/);assert.match(sources[0],/epoch===token.epoch/);
});
test('dashboard compatibility URL is exact and borrows the single existing production renderer',async()=>{
 const[mirror,built,shared,html]=await Promise.all(['assets/js/account-dashboard.js','dist/client/assets/account-dashboard-react.js','dist/client/assets/account-arrival-react.js','account.html'].map(read));
 assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/dashboard-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 assert.ok(html.indexOf('src="assets/js/account-dashboard.js')<html.indexOf('src="assets/js/account-arrival.js'));const sizes=await measureIslands();assert.ok(sizes.accountDashboard.bytes<=islandBudgets.accountDashboard.bytes);assert.ok(sizes.accountDashboard.gzip<=islandBudgets.accountDashboard.gzip);assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountSaved.bytes,26000);
});
test('original dashboard fingerprints stay frozen to the independent pre-migration capture',async()=>{
 const proof=(await read('test/helpers/account-dashboard-original.json')).replaceAll('\r\n','\n');assert.equal(createHash('sha256').update(proof).digest('hex'),'8d9f91ffcbc2c9e3e3bd5884dc5c57b97880be07c13e06d01f206d141d3ce67c');const parsed=JSON.parse(proof);assert.equal(parsed.source,'61813348baf8ac3e5e3b90538cadac9a07afd9d5');assert.equal(parsed.cases.length,72);
});
