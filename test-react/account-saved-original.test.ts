import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import proof from '../test/helpers/account-saved-original.json';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {savedFixtures,configureSaved,savedSnapshot} from '../test/helpers/account-saved-cases.js';
import type {Language} from '../frontend/lib/preferences';
// HSP includes the user's local clock. Capture and comparison use the same
// Tokyo test zone, without changing the production browser's local formatting.
process.env.TZ='Asia/Tokyo';
for(const row of proof.cases)test(`original saved DOM: ${row.language}/${row.kind}`,async t=>{
 const ctx=await fixture(t,{empty:true,savedItems:savedFixtures(),fixedNow:'2026-11-04T12:00:00Z',plainReadings:true});await configureSaved(ctx,row.kind,row.language as Language);
 assert.equal(createHash('sha256').update(JSON.stringify(savedSnapshot(ctx.document))).digest('hex'),row.hash);
});
