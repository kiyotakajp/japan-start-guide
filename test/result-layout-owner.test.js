import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=f=>readFile(new URL('../'+f,import.meta.url),'utf8');
test('result semantic wrappers are complete JSX, while one native hidden marker remains a renderer lifetime boundary',async()=>{
 const [scaffold,binding,entry]=await Promise.all(['frontend/route/ResultScaffold.tsx','frontend/route/result-shell-binding.tsx','frontend/route/language-entry.tsx'].map(read));
 for(const cls of ['route-result-head','route-facts','route-result-grid','route-source-note','route-catalog','flow-details','route-result-actions','work-guide'])assert.ok(scaffold.includes(cls),cls);
 assert.doesNotMatch(scaffold,/createElement|innerHTML|textContent|createRoot|fetch|localStorage/);
 assert.doesNotMatch(binding,/\.createElement\('(div|section|p|details)'\)|innerHTML|createRoot/);assert.equal([...binding.matchAll(/\.createElement\('span'\)/g)].length,1);
 assert.match(binding,/content=null;renderTree\(\);for\(const frame of layouts\.values\(\)\)restore\(frame\)/);
 const guide=entry.slice(entry.indexOf('export function mountWorkGuide('),entry.indexOf('function saveRoot('));assert.doesNotMatch(guide,/createElement|innerHTML|append\(/);assert.match(guide,/cohort\.createWorkGuide/);
 assert.match(binding,/createWorkGuide\(scope:HTMLElement/);assert.match(binding,/root[s]?\.render\(host,/);
});
