import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import proof from '../test/helpers/account-ledger-original.json';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {configureAccountLedger,ledgerSemantic} from '../test/helpers/account-ledger-cases.js';
import type {LedgerFixture} from '../test/helpers/account-ledger-cases.js';
import type {Language} from '../frontend/lib/preferences';
for(const row of proof.cases)test(`original account ledger/editor DOM: ${row.language}/${row.kind}`,async t=>{
 const ctx=await fixture(t,{fixedNow:proof.fixedNow,plainReadings:true}) as LedgerFixture;await configureAccountLedger(ctx,row.kind,row.language as Language);
 for(const[id,hash]of [['view-budget',row.budgetHash],['planDialog',row.dialogHash]] as const)assert.equal(createHash('sha256').update(JSON.stringify(ledgerSemantic(ctx.document.getElementById(id!)!))).digest('hex'),hash,id);
});
