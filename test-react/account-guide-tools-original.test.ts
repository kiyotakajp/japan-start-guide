import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import proof from '../test/helpers/account-guide-tools-original.json';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {salaryOptions,installSalary,configureSalary,salarySemantic} from '../test/helpers/account-guide-tools-cases.js';
import type {Language} from '../frontend/lib/preferences';
const source=await readFile('assets/js/account-guide-tools.js','utf8'),account=await readFile('assets/js/account.js','utf8');
const formatters=['accountLocale','formatMoney'].map(name=>{const match=account.match(new RegExp('function '+name+'\\([^]*?\\n\\}'));assert.ok(match);return match[0];}).join('\n');
for(const row of proof.cases)test(`original salary DOM: ${row.language}/${row.kind}`,async t=>{
 const ctx=await fixture(t,salaryOptions(row.kind));installSalary(ctx,source,formatters);configureSalary(ctx,row.kind,row.language as Language);
 assert.equal(createHash('sha256').update(JSON.stringify(salarySemantic(ctx.document.getElementById('guideSalaryScenario')!))).digest('hex'),row.hash);
});
