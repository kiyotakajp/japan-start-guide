import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {islandBudgets,measureIslands} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');

test('neighbourhood UI is authored in strict React while both old script URLs are exact generated mirrors',async()=>{
  const[view,controller,model,entry,viewBuilt,modelBuilt,viewMirror,modelMirror]=await Promise.all(['frontend/account/NeighborhoodPanel.tsx','frontend/account/neighborhood-controller.ts','frontend/account/neighborhood-model.ts','frontend/account/neighborhood-entry.ts','dist/client/assets/account-neighborhood-entry.js','dist/client/assets/school-neighborhood-model.js','assets/js/account-neighborhood.js','assets/js/school-neighborhood-model.js'].map(read));
  assert.match(view,/function NeighborhoodPanel/);assert.match(view,/onInputCapture/);assert.match(controller,/createRoot\(host\)/);assert.match(entry,/JSGAccountReact.createNeighborhood/);assert.match(model,/createNeighborhoodModel/);
  assert.doesNotMatch(view+controller+model+entry,/innerHTML|replaceChildren|dangerouslySetInnerHTML|@ts-nocheck|@ts-ignore|:\s*any\b/);
  assert.equal(viewMirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/neighborhood-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'+viewBuilt.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.equal(modelMirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/neighborhood-model-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'+modelBuilt.replaceAll('\r\n','\n').trimEnd()+'\n');
});
test('both account panels share exactly one renderer and all existing runtime and page ceilings remain unchanged',async()=>{
  const[account,entry,model]=await Promise.all(['dist/client/assets/account-arrival-react.js','dist/client/assets/account-neighborhood-entry.js','dist/client/assets/school-neighborhood-model.js'].map(read));
  assert.equal((account.match(/rendererPackageName/g)||[]).length,1);assert.doesNotMatch(entry+model,/rendererPackageName|react-dom/);assert.doesNotMatch(account,/ТВОЙ НОВЫЙ РАЙОН|Сначала выбери корпус/);
  assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountArrival.gzip,83000);assert.equal(islandBudgets.travelEngine.gzip,10000);
  const sizes=await measureIslands();for(const key of ['accountArrival','accountNeighborhood','neighborhoodModel']){assert.ok(sizes[key].bytes<=islandBudgets[key].bytes);assert.ok(sizes[key].gzip<=islandBudgets[key].gzip);}
});
test('production script order and the memory-only consent boundary stay intact without account or database writes',async()=>{
  const[html,controller,entry,build]=await Promise.all(['account.html','frontend/account/neighborhood-controller.ts','frontend/account/neighborhood-entry.ts','scripts/account-arrival-compat.ts'].map(read));
  assert.ok(html.indexOf('src="assets/js/account-arrival.js')<html.indexOf('src="assets/js/account-neighborhood.js'));assert.ok(html.indexOf('src="assets/js/school-neighborhood-model.js')<html.indexOf('src="assets/js/account-neighborhood.js'));
  assert.match(controller,/win.confirm\(details\)/);assert.match(controller,/finally\{anchor.remove\(\)/);assert.doesNotMatch(controller+entry,/localStorage|sessionStorage|fetch\(|accountApi\(|\.geolocation\b|sendBeacon|indexedDB/);assert.match(build,/neighborhood-model-entry.ts/);assert.match(build,/neighborhood-entry.ts/);
});
