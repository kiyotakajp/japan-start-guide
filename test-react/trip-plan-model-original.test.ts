import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
import {tripPlanCopy} from '../frontend/travel/trip-plan-copy';
import {tripPlanTasks} from '../frontend/travel/trip-plan-model';
import {tripPlanSummaryFrames} from '../test/helpers/trip-plan-owner-cases.js';
import type {TripPlanSummaryFrame} from '../test/helpers/trip-plan-owner-cases.js';
import type {Language} from '../frontend/route/languages';
const raw=await readFile(new URL('../test/helpers/trip-plan-model-original.json',import.meta.url),'utf8'),uiRaw=await readFile(new URL('../test/helpers/trip-plan-original.json',import.meta.url),'utf8');
const hash=(text:string)=>createHash('sha256').update(text).digest('hex');
assertSourceFingerprint(raw,'4603a66a27cedeff534227bf76e51f60405efa671d9ad4859eff20f8cce8070f');assertSourceFingerprint(uiRaw,'6ac098ae39940c6cd270b4b89e0cd658fde40e636ac85e25f444ba0367972c02');
const proof=JSON.parse(raw) as {copy:string;cases:TripPlanSummaryFrame[]},ui=JSON.parse(uiRaw) as {tasks:{language:Language;result:ReturnType<typeof tripPlanTasks>}[]};
test('the entire trip-plan public copy and complete saved-task payloads remain native',()=>{
 assert.equal(hash(JSON.stringify(tripPlanCopy)),proof.copy);assert.equal(proof.cases.length,192);for(const row of ui.tasks)assert.deepEqual(tripPlanTasks(row.language),row.result);assert.equal(tripPlanTasks.length,1);
});
for(const language of ['ru','en','jp'] as const)test('original whole trip summaries and calculator payloads in every city '+language,async()=>{
 const expected=proof.cases.filter(row=>row.language===language),actual=await tripPlanSummaryFrames(language,proof.cases,frame=>assert.deepEqual(frame,expected.find(row=>row.variant===frame.variant&&row.input.city===frame.input.city),`${frame.input.city}/${frame.variant}`));assert.deepEqual(actual,expected);
});
