import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('housing is genuine JSX over one canonical data model, not wrapped native builders or a second account store',async()=>{
 const files=['frontend/housing/HousingGuide.tsx','frontend/housing/guide-controller.ts','frontend/housing/model.ts','frontend/housing/entry.ts','frontend/account/HousingPanel.tsx','frontend/account/housing-controller.ts','frontend/account/housing-model.ts','frontend/account/housing-entry.ts'],sources=await Promise.all(files.map(read));
 assert.match(sources[0],/function HousingGuide/);assert.match(sources[4],/createElement\(api.View/);assert.match(sources[5],/createRoot\(host\)/);assert.match(sources[7],/JSGAccountDashboard.importTasks/);assert.match(sources[7],/JSGAccountDashboard.updateTask/);
 assert.doesNotMatch(sources.join(''),/innerHTML|replaceChildren|dangerouslySetInnerHTML|document\.createElement|@ts-ignore|@ts-nocheck|:\s*any\b|fetch\(|\/api\/|localStorage|sessionStorage|indexedDB/);
 assert.match(await read('frontend/account/account-entry.ts'),/JSGAccountHousing\?\.reset\?\.\(\)/);
});
test('all three housing classic URLs are generated mirrors borrowing the page renderer and unchanged old ceilings',async()=>{
 for(const[source,artifact,mirror,jsx]of[['frontend/housing/model-entry.ts','housing-data-model.js','housing-data.js',false],['frontend/housing/entry.ts','housing-guide-react.js','housing-guide.js',true],['frontend/account/housing-entry.ts','account-housing-react.js','account-housing.js',true]]){
  const[built,compat]=await Promise.all([read('dist/client/assets/'+artifact),read('assets/js/'+mirror)]);assert.equal(compat.replaceAll('\r\n','\n'),`/* GENERATED from ${source}. Edit TypeScript${jsx?'/React':''} sources; see docs/REACT_MIGRATION.md. */\n`+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production/);
 }
 for(const file of ['dist/client/assets/account-arrival-react.js','dist/client/assets/route-languages.js'])assert.equal(((await read(file)).match(/rendererPackageName/g)||[]).length,1);
 const sizes=await measureIslands();for(const key of ['housingData','housingGuide','accountHousing']){assert.ok(sizes[key].bytes<=islandBudgets[key].bytes,key+' raw');assert.ok(sizes[key].gzip<=islandBudgets[key].gzip,key+' gzip');}assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountArrival.gzip,83000);assert.equal(islandBudgets.accountDashboard.bytes,78000);
});
test('housing reference manifests remain independently pinned to the pre-migration source',async()=>{
 for(const[file,sha]of[['housing-data-original.json','5060f59b79f3f5cd043b166afaf834c9665222b13545c15595498f2d49f0a0fd'],['housing-guide-original.json','72856cf6aa3e9c27cf2d86769d6c0bb41271985b373d759e72edf878749f30b2'],['account-housing-original.json','02f8d9472bedd196789c1f5869f31393f59c6586c891b02a654cff31caf37ed0']])assert.equal(createHash('sha256').update((await read('test/helpers/'+file)).replaceAll('\r\n','\n')).digest('hex'),sha,file);
});
