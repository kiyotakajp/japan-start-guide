import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {statusScenario,statusSemantic} from '../test/helpers/account-status-cases.js';
import type {Language} from '../frontend/lib/preferences';
interface Original {kind:string;language:Language;loadingHash:string;errorHash:string;visibility:Record<string,boolean>;hash:string}
const proof=JSON.parse(await readFile(new URL('../test/helpers/account-status-original.json',import.meta.url),'utf8')) as {cases:Original[]};
for(const row of proof.cases)test('original account status '+row.language+'/'+row.kind,async t=>{
 const scenario=statusScenario(row.kind),ctx=await fixture(t,scenario.options);
 try{await scenario.configure(ctx,row.language);for(const[key,id]of [['loadingHash','accountLoading'],['errorHash','accountLoadError']] as const)assert.equal(createHash('sha256').update(JSON.stringify(statusSemantic(ctx.document.getElementById(id)!))).digest('hex'),row[key],id);for(const[id,hidden]of Object.entries(row.visibility))assert.equal(ctx.document.getElementById(id)!.hidden,hidden,id);assert.equal(ctx.w.location.hash,row.hash);}finally{await scenario.release();}
});
