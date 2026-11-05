import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('account sidebar, heading and notice have genuine strict JSX and one owner',async()=>{
 const[view,controller,core,planner,arrival,dashboard]=await Promise.all(['frontend/account/NavigationPanels.tsx','frontend/account/navigation-controller.ts','frontend/account/account-entry.ts','frontend/account/planner-entry.ts','frontend/account/arrival-entry.ts','frontend/account/dashboard-controller.ts'].map(read));
 for(const component of ['NavigationSidebar','NavigationHeading','NavigationNotice'])assert.match(view,new RegExp('function '+component));
 for(const id of ['plannerSectionSelect','plannerMore','plannerViewTitle','plannerViewDescription','plannerAvatar','dashboardGreeting'])assert.match(view,new RegExp('id="'+id+'"'));
 assert.doesNotMatch(view+controller,/innerHTML|dangerouslySetInnerHTML|replaceChildren|@ts-nocheck|@ts-ignore|:\s*any\b|fetch\(|localStorage|sessionStorage/);
 assert.match(controller,/createRoot\(host!\)/);assert.match(controller,/ports\.setView\(view\)/);assert.match(controller,/history\.replaceState/);assert.match(controller,/6500/);assert.match(core,/createAccountNavigation/);assert.match(core,/navigation\.notice\(message,isError\)/);assert.match(planner,/JSGAccountNavigation\?\.setView/);assert.match(arrival,/JSGAccountNavigation\?\.heading/);
 assert.doesNotMatch(core,/notice\.textContent|noticeTimer|accountElements\.notice\.hidden/);assert.doesNotMatch(planner,/plannerViewTitle|plannerSectionSelect|plannerAvatar|\.planner-nav|hashchange/);assert.doesNotMatch(dashboard,/#dashboardGreeting|\.planner-nav|icons=new Map/);
});
test('navigation preserves the independently captured 63 states, 57 auth states and original 78 integration bodies',async()=>{
 for(const[file,sha]of [['test/helpers/account-navigation-original.json','09e48e1bf6b7159dd5e53bc51d65d88c26cfe5f3a72632ed5b406e9d8cb4bb96'],['test/helpers/account-shell-original.json','95b58e6d3e9cb1f320803b6634b4b3c1ac42a287e7b16a80c094fa48ee5e357c'],['test/account-planner.test.js','69539336fd0bc6dbb547352226aa2f8c33b3e94545a869934eb04469391820aa']])assert.equal(createHash('sha256').update((await read(file)).replaceAll('\r\n','\n')).digest('hex'),sha,file);
 assert.equal(JSON.parse(await read('test/helpers/account-navigation-original.json')).cases.length,63);
});
test('the shell borrows the existing renderer and stays within every previous account ceiling',async()=>{
 const core=await read('dist/client/assets/account-core-react.js'),shared=await read('dist/client/assets/account-arrival-react.js');assert.doesNotMatch(core,/rendererPackageName|react-dom.production/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 const sizes=await measureIslands();for(const key of ['accountCore','accountLedger','accountArrival','accountDashboard']){assert.ok(sizes[key].bytes<=islandBudgets[key].bytes,key);assert.ok(sizes[key].gzip<=islandBudgets[key].gzip,key);}
 assert.equal(islandBudgets.accountCore.bytes,65000);assert.equal(islandBudgets.accountLedger.bytes,68000);assert.equal(islandBudgets.accountArrival.bytes,260000);assert.equal(islandBudgets.accountDashboard.bytes,78000);
});
