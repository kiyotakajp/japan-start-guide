import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import proof from '../test/helpers/account-dashboard-original.json';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {dashboardOptions,configureDashboard,dashboardSnapshot} from '../test/helpers/account-dashboard-cases.js';
import type {Language} from '../frontend/lib/preferences';
for(const row of proof.cases)test(`original dashboard DOM: ${row.language}/${row.kind}`,async t=>{
 const ctx=await fixture(t,dashboardOptions(row.kind));configureDashboard(ctx,row.kind,row.language as Language);
 assert.equal(createHash('sha256').update(JSON.stringify(dashboardSnapshot(ctx.document))).digest('hex'),row.hash);
});
