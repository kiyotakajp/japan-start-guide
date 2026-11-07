import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {installRouteBudget} from '../frontend/route/route-budget-bridge';
import type {RouteBudgetBridgeHost} from '../frontend/route/route-budget-bridge';
import {routeBudgetBridgeCases} from '../test/helpers/route-budget-bridge-cases.js';
import {composeRouteBudgetDocument} from '../scripts/route-budget-compat';
const native=JSON.parse(readFileSync(new URL('../test/helpers/route-budget-bridge-native.json',import.meta.url),'utf8')) as {frames:unknown[];sourceSha256:string;packetSha256:string};
assert.equal(native.frames.length,39);assert.equal(native.sourceSha256,'8a8bbabe18ec6702301456203ef96e20cda82f8ea9bbb3b33dabfb6780dec518');assert.equal(native.packetSha256,'42681640cd2ea97e48d02f3e73684fa971ca78cb1020f6b99d7dd81a84b14c94');
assert.equal(createHash('sha256').update(JSON.stringify(native.frames)).digest('hex'),native.packetSha256);
test('typed live budget bridge preserves all 39 original copy/alias/arity/descriptor/forwarding/replacement frames',()=>assert.deepEqual(routeBudgetBridgeCases(root=>installRouteBudget(root as RouteBudgetBridgeHost)),native.frames));
test('actually served budget facade preserves the same 39 complete native bridge frames without a renderer',()=>assert.deepEqual(routeBudgetBridgeCases(readFileSync(new URL('../assets/js/route-budget.js',import.meta.url),'utf8')),native.frames));
test('generated-document revision changes only the one existing budget script URL and rejects missing/duplicate/repeated composition',()=>{
 const source='<main>keep</main><script src="/assets/js/route-budget.js?v=1"></script>',actual=composeRouteBudgetDocument(source);
 assert.equal(actual,'<main>keep</main><script src="/assets/js/route-budget.js?v=1&amp;route-budget=typescript-live-v1"></script>');
 for(const invalid of ['<main>keep</main>',source+source,actual])assert.throws(()=>composeRouteBudgetDocument(invalid));
});
test('immutable original budget facade remains independently pinned',()=>assert.equal(createHash('sha256').update(readFileSync(new URL('../test/helpers/route-budget-bridge-native-source.txt',import.meta.url),'utf8').replaceAll('\r\n','\n')).digest('hex'),native.sourceSha256));
