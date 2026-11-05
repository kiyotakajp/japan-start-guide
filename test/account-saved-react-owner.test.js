import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('saved list, recent cards and private notes are genuine strict JSX rather than nested legacy builders',async()=>{
 const source=(await Promise.all(['frontend/account/SavedPanel.tsx','frontend/account/SavedNotes.tsx','frontend/account/saved-controller.ts','frontend/account/saved-model.ts'].map(read))).join('\n');
 assert.match(source,/function SavedPanel/);assert.match(source,/function RecentSaved/);assert.match(source,/function SavedNotes/);assert.match(source,/createRoot\(host\)/);assert.match(source,/createRoot\(target\)/);assert.doesNotMatch(source,/innerHTML|dangerouslySetInnerHTML|document\.createElement|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|JSGSavedNotes\.append/);
});
test('the original saved script URL is an exact mirror borrowing the one production account renderer',async()=>{
 const[mirror,built,shared]=await Promise.all(['assets/js/saved-notes.js','dist/client/assets/account-saved-react.js','dist/client/assets/account-arrival-react.js'].map(read));
 assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/account/saved-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 const sizes=await measureIslands();assert.ok(sizes.accountSaved.bytes<=islandBudgets.accountSaved.bytes);assert.ok(sizes.accountSaved.gzip<=islandBudgets.accountSaved.gzip);assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountAdmissions.bytes,22000);assert.equal(islandBudgets.accountRoute.bytes,34000);
});
test('old list builders are removed, initial adoption precedes cached references, and the existing request owner remains authoritative',async()=>{
 const[account,planner,entry,html,controller]=await Promise.all(['frontend/account/account-entry.ts','frontend/account/planner-entry.ts','frontend/account/saved-entry.ts','account.html','frontend/account/saved-controller.ts'].map(read));
 assert.match(account,/function renderSavedItems\(\)\s*\{\s*host\.JSGAccountGuideTools\?\.render\(\);\s*host\.JSGAccountSaved\.render\(\)/);assert.match(planner,/function renderRecentSaved\(\)\{host\.JSGAccountSaved\.recent\(\);\}/);assert.ok(account.indexOf('JSGAccountSaved.prepare()')<account.indexOf('Object.assign(accountElements'));assert.ok(html.indexOf('src="assets/js/saved-notes.js')<html.indexOf('src="assets/js/account.js'));
 assert.doesNotMatch(controller+entry,/localStorage|sessionStorage|indexedDB|fetch\(/);assert.match(entry,/accountApi\(path,options\)/);assert.match(controller,/epoch===generation/);assert.match(controller,/noteVersion:d\.base\.version/);assert.doesNotMatch(account,/function loadMoreSavedItems|async function deleteSavedItem/);assert.doesNotMatch(planner,/function savedItemToTask/);
});
