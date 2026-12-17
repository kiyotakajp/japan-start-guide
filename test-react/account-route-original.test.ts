import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {accountRouteOptions,configureAccountRouteFixture,accountRouteSemantic} from '../test/helpers/account-route-cases.js';
import type {Language} from '../frontend/lib/preferences';
import {originalTaskSnapshot} from './helpers/account-task-snapshot';

const original=JSON.parse(readFileSync('test/helpers/account-route-original.json','utf8')) as {base:string;cases:{kind:string;lang:Language;hash:string}[]};
assert.equal(original.base,'d87812b2175e3e9f2aeec2321398670cd77b1ac7');assert.equal(original.cases.length,72);
for(const item of original.cases)test('account route original '+item.lang+'/'+item.kind,async t=>{
  const ctx=await fixture(t,{...accountRouteOptions(item.kind),plainReadings:true});configureAccountRouteFixture(ctx,item.kind,item.lang);
  const value=originalTaskSnapshot(ctx,item.lang,Array.from(ctx.document.getElementById('accountRoute')!.childNodes,accountRouteSemantic));
  assert.equal(createHash('sha256').update(value).digest('hex'),item.hash);assert.deepEqual(ctx.errors,[]);
});
