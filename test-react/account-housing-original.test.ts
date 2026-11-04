import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import proof from '../test/helpers/account-housing-original.json';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {configureAccountHousing,accountHousingSemantic} from '../test/helpers/account-housing-cases.js';
import type {Language} from '../frontend/lib/preferences';
for(const row of proof.cases)test(`original account housing DOM: ${row.language}/${row.kind}`,async t=>{
 const ctx=await fixture(t,{empty:true,fixedNow:'2026-11-04T12:00:00Z',plainReadings:true});
 configureAccountHousing(ctx,row.kind,row.language as Language);
 assert.equal(createHash('sha256').update(JSON.stringify(accountHousingSemantic(ctx.document.getElementById('housingPreparation')!))).digest('hex'),row.hash);
});
