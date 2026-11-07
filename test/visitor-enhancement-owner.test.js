import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=f=>readFile(new URL('../'+f,import.meta.url),'utf8');
test('complete unowned reading/button views use JSX and borrow the existing module renderer',async()=>{
 const[adapter,view,runtime]=await Promise.all(['frontend/visitor/enhancements.ts','frontend/visitor/VisitorEnhancements.tsx','frontend/visitor/enhancement-runtime.ts'].map(read));
 assert.doesNotMatch(adapter,/createElement\(|\.innerHTML|new Option/);assert.match(adapter,/createTextNode\(record\.original\)/);assert.match(adapter,/action\.active\(\)/);assert.match(adapter,/removeEventListener\('click'/);
 for(const marker of ['<button type="button"','className="visitor-term"','className="visitor-term-original"','className="visitor-term-reading"'])assert.ok(view.includes(marker));assert.equal([...view.matchAll(/\.createElement\('span'\)/g)].length,1);assert.match(view,/React\.joinTravelTree/);
 assert.doesNotMatch(view+runtime,/createRoot|innerHTML|dangerouslySetInnerHTML|cloneNode|localStorage|sessionStorage|fetch\(/);assert.match(view,/if\(preserve&&node&&parent\)parent\.insertBefore/);
 const size=await measureIslands();assert.equal(islandBudgets.visitorCompat.bytes,26000);assert.equal(islandBudgets.visitorCompat.gzip,11000);assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.ok(size.visitorCompat.bytes<=26000&&size.visitorCompat.gzip<=11000&&size.travelCurrency.bytes<=260000);
});
test('empty retired result targets are retained after JSX removal without reviving their controls',async()=>{
 const[layout,binding]=await Promise.all(['frontend/route/ResultScaffold.tsx','frontend/route/result-shell-binding.tsx'].map(read));assert.match(layout,/useEffect\(\(\)=>release,\[release\]\)/);assert.match(binding,/<ResultLayoutLifetime release=\{release\}/);assert.match(binding,/if\(retired\)for\(const frame of layouts\.values\(\)\)/);
});
