import test from 'node:test';
import assert from 'node:assert/strict';
import{readFile}from'node:fs/promises';
import{islandBudgets,measureIslands}from'../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');

test('account arrival is authored in strict typed React and the classic paths are generated mirrors, not native UI builders',async()=>{
  const[ui,controller,model,entry,viewMirror,modelMirror,viewBuilt,modelBuilt]=await Promise.all(['frontend/account/ArrivalPanel.tsx','frontend/account/arrival-controller.ts','frontend/account/arrival-model.ts','frontend/account/arrival-entry.ts','assets/js/account-arrival.js','assets/js/arrival-model.js','dist/client/assets/account-arrival-react.js','dist/client/assets/arrival-model-compat.js'].map(read));
  assert.match(ui,/function ArrivalPanel/);assert.match(ui,/onInputCapture/);assert.match(ui,/useRef/);assert.match(controller,/createRoot\(host\)/);assert.match(controller,/root!\.render\(view\)/);
  assert.doesNotMatch(ui+controller,/innerHTML|replaceChildren|dangerouslySetInnerHTML|@ts-nocheck|@ts-ignore|:\s*any\b/);
  assert.match(entry,/state:\(\)=>accountState/);assert.match(entry,/accountApi\(path,options\)/);assert.match(entry,/updateChecklistItem\(id,changes\)/);
  assert.match(model,/function offlineDocument/);assert.match(model,/arrival-v1:/);
  assert.equal(viewMirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/arrival-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+viewBuilt.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.equal(modelMirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/arrival-model-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'+modelBuilt.replaceAll('\r\n','\n').trimEnd()+'\n');
});

test('one account React runtime borrows the separately authored model/copy and keeps all earlier bundle ceilings',async()=>{
  const[view,model]=await Promise.all(['dist/client/assets/account-arrival-react.js','dist/client/assets/arrival-model-compat.js'].map(read));
  assert.equal((view.match(/rendererPackageName/g)||[]).length,1);assert.doesNotMatch(model,/rendererPackageName|react-dom/);assert.doesNotMatch(view,/Я уже в Японии|Фактическая дата приезда/);
  const sizes=await measureIslands();for(const key of ['accountArrival','arrivalModel']){assert.ok(sizes[key].bytes<=islandBudgets[key].bytes);assert.ok(sizes[key].gzip<=islandBudgets[key].gzip);}
  assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.tripCalculator.gzip,9000);assert.equal(islandBudgets.travelEngine.gzip,10000);
});

test('the existing account URLs, source host and Docker/build inputs retain the same integration and access boundary',async()=>{
  const[html,docker,build,helper,server]=await Promise.all(['account.html','Dockerfile','scripts/build-frontend.ts','scripts/account-arrival-compat.ts','server/app.js'].map(read));
  assert.match(html,/id="accountArrival"/);assert.match(html,/src="assets\/js\/arrival-model.js/);assert.match(html,/src="assets\/js\/account-arrival.js/);
  assert.ok(html.indexOf('src="assets/js/account-arrival.js')<html.indexOf('src="assets/js/account.js'));
  assert.match(build,/await verifyAccountArrivalCompatibility\(\)/);assert.match(helper,/Arrival compatibility mirror is stale/);assert.match(docker,/COPY scripts\/account-arrival-compat.ts \.\/scripts\/account-arrival-compat.ts/);
  assert.match(server,/siteAccess/);assert.doesNotMatch(helper,/save.*api|create_site|project_id|auth\/register/i);
});
