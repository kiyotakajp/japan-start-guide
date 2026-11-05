import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {accountShellOptions,accountShellIds,accountShellSemantic,configureAccountShell} from '../test/helpers/account-shell-cases.js';
import type {Language} from '../frontend/lib/preferences';
const proof=JSON.parse(await readFile(new URL('../test/helpers/account-shell-original.json',import.meta.url),'utf8')) as {cases:{kind:string;language:Language;hashes:Record<string,string>}[]};
for(const row of proof.cases)test(`original account shell ${row.language}/${row.kind}`,async t=>{const ctx=await fixture(t,accountShellOptions(row.kind));await configureAccountShell(ctx,row.kind,row.language);for(const id of accountShellIds){const actual=createHash('sha256').update(JSON.stringify(accountShellSemantic(ctx.document.getElementById(id)))).digest('hex');assert.equal(actual,row.hashes[id],id);}});
