import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');

test('the full route panel and both budget summaries are strict JSX, not nested native builders',async()=>{
  const[view,summaries,controller,model]=await Promise.all(['frontend/account/RoutePanel.tsx','frontend/account/BudgetSummaries.tsx','frontend/account/route-controller.ts','frontend/account/route-model.ts'].map(read));
  assert.match(view,/function RoutePanel/);assert.match(view,/WorkBudgetSummary/);assert.match(view,/TripBudgetSummary/);assert.match(controller,/createRoot\(host\)/);assert.match(model,/p\.workBudget\.calculate/);assert.match(model,/p\.tripBudget\.calculate/);
  assert.doesNotMatch(view+summaries+controller+model,/innerHTML|replaceChildren|dangerouslySetInnerHTML|document\.createElement|@ts-nocheck|@ts-ignore|:\s*any\b|JSG(?:Work|Trip)Plan\.summary/);
});

test('the early route and visual URLs are exact generated mirrors and forward to one existing account renderer',async()=>{
  const[route,visuals,builtRoute,builtVisuals,shared,helper,forwarder]=await Promise.all(['assets/js/account-route.js','assets/js/account-visuals.js','dist/client/assets/account-route-react.js','dist/client/assets/account-visuals-compat.js','dist/client/assets/account-arrival-react.js','scripts/account-arrival-compat.ts','frontend/account/deferred-runtime.ts'].map(read));
  for(const[mirror,built,header]of[[route,builtRoute,'/* GENERATED from frontend/account/route-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */'],[visuals,builtVisuals,'/* GENERATED from frontend/account/visuals-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */']])assert.equal(mirror.replaceAll('\r\n','\n'),header+'\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);assert.doesNotMatch(builtRoute+builtVisuals,/rendererPackageName|react-dom.production/);assert.match(helper,/find:'react\/jsx-runtime',replacement:forwarder/);assert.match(forwarder,/runtime\(\)\.react\.useRef/);assert.match(forwarder,/runtime\(\)\.client\.createRoot/);
  const sizes=await measureIslands();for(const key of ['accountRoute','accountVisuals','accountArrival','accountAdmissions']){assert.ok(sizes[key].bytes<=islandBudgets[key].bytes);assert.ok(sizes[key].gzip<=islandBudgets[key].gzip);}assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountArrival.gzip,83000);assert.equal(islandBudgets.accountAdmissions.bytes,22000);
});

test('route loading order and the original account data, task and ledger authorities stay intact',async()=>{
  const[html,entry,model,controller,account]=await Promise.all(['account.html','frontend/account/route-entry.ts','frontend/account/route-model.ts','frontend/account/route-controller.ts','frontend/account/account-entry.ts'].map(read));
  assert.ok(html.indexOf('src="assets/js/account-visuals.js')<html.indexOf('src="assets/js/account-route.js'));assert.ok(html.indexOf('src="assets/js/account-route.js')<html.indexOf('src="assets/js/account-arrival.js'));
  assert.doesNotMatch(entry+model+controller,/localStorage|sessionStorage|indexedDB|fetch\(|\/api\//);assert.match(entry,/updateChecklistItem\(id,value\)/);assert.match(entry,/openPlanDialog\(true\)/);assert.match(account,/JSGAccountRoute\?\.reset\?\.\(\)/);assert.match(account,/return host\.JSGAccountDashboard\.updateTask\(id,changes\)/);
  assert.doesNotMatch(model,/m\.(?:studyBudget|workBudget|tripBudget)/);assert.match(model,/firstBudget\.total|total:path\.total/);
});
