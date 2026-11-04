import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');

test('admissions is authored in strict JSX/TypeScript and the old script URLs are generated exact mirrors',async()=>{
  const[view,controller,entry,model,uiMirror,modelMirror,uiBuilt,modelBuilt]=await Promise.all(['frontend/account/AdmissionsPanel.tsx','frontend/account/admissions-controller.ts','frontend/account/admissions-entry.ts','frontend/account/admissions-model.ts','assets/js/account-admissions.js','assets/js/admissions-model.js','dist/client/assets/account-admissions-react.js','dist/client/assets/admissions-model-compat.js'].map(read));
  assert.match(view,/function AdmissionsPanel/);assert.match(view,/onInputCapture/);assert.match(view,/onSubmitCapture/);assert.match(controller,/createRoot\(host\)/);assert.match(entry,/accountApi\(path,options\)/);assert.match(model,/readAdmissionList/);
  assert.doesNotMatch(view+controller+entry+model,/innerHTML|replaceChildren|dangerouslySetInnerHTML|@ts-nocheck|@ts-ignore|:\s*any\b/);
  assert.equal(uiMirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/admissions-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+uiBuilt.replaceAll('\r\n','\n').trimEnd()+'\n');
  assert.equal(modelMirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/admissions-model-entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n'+modelBuilt.replaceAll('\r\n','\n').trimEnd()+'\n');
});
test('all three private account panels share one renderer and one readings dictionary without raising prior budgets',async()=>{
  const[shared,admissions,model,helper]=await Promise.all(['dist/client/assets/account-arrival-react.js','dist/client/assets/account-admissions-react.js','dist/client/assets/admissions-model-compat.js','scripts/account-arrival-compat.ts'].map(read));
  assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);assert.doesNotMatch(admissions+model,/rendererPackageName|react-dom.production/);assert.match(admissions,/JSGAccountReact\.react/);assert.match(admissions,/JSGAccountReact\.jsx/);assert.doesNotMatch(admissions,/Моё поступление|nihongo gakkō/);assert.doesNotMatch(model,/Фактическая дата приезда|ТВОЙ НОВЫЙ РАЙОН/);assert.match(helper,/external:\['react','react\/jsx-runtime','react-dom','react-dom\/client'\]/);
  assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountArrival.gzip,83000);assert.equal(islandBudgets.arrivalModel.gzip,9800);assert.equal(islandBudgets.travelEngine.gzip,10000);
  const sizes=await measureIslands();for(const key of ['accountArrival','arrivalModel','accountAdmissions','admissionsModel']){assert.ok(sizes[key].bytes<=islandBudgets[key].bytes);assert.ok(sizes[key].gzip<=islandBudgets[key].gzip);}
});
test('the shared bootstrap order, account request boundary and source model isolation stay intact',async()=>{
  const[html,controller,entry,model,iso]=await Promise.all(['account.html','frontend/account/admissions-controller.ts','frontend/account/admissions-entry.ts','frontend/account/admissions-model.ts','frontend/lib/iso-date.ts'].map(read));
  assert.ok(html.indexOf('src="assets/js/account-arrival.js')<html.indexOf('src="assets/js/account-admissions.js'));assert.ok(html.indexOf('src="assets/js/admissions-model.js')<html.indexOf('src="assets/js/account-admissions.js'));
  assert.doesNotMatch(controller+entry,/localStorage|sessionStorage|fetch\(|indexedDB|\/api\/budget|\/api\/saved-items|\/api\/checklist/);assert.match(controller,/ports.api\('\/api\/admissions'/);assert.match(model,/\.\.\/lib\/iso-date/);assert.match(iso,/function validDate/);
});
