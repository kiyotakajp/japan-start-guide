import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
import {workPlanFrames} from '../test/helpers/work-plan-owner-cases.js';
import type {WorkPlanOriginalFrame} from '../test/helpers/work-plan-owner-cases.js';

const raw=await readFile(new URL('../test/helpers/work-plan-original.json',import.meta.url),'utf8');
assertSourceFingerprint(raw,'769134f99430935ceda4c4d3cacd786e3ee9cd01d056b718c98c925377aac12d');
const proof=JSON.parse(raw) as {profiles:{id:string;[key:string]:unknown}[];frames:WorkPlanOriginalFrame[]};
assert.equal(proof.profiles.length,11);assert.equal(proof.frames.length,333);
for(const language of ['ru','en','jp'] as const)test('all complete original work-plan DOM, fields, details, focus, answers and validation '+language,async()=>{
  const expected=proof.frames.filter(frame=>frame.language===language),actual=await workPlanFrames(language,proof.profiles,frame=>assert.deepEqual(frame,expected.find(e=>e.id===frame.id&&e.step===frame.step),`${frame.id}/${frame.step}`));
  assert.deepEqual(actual,expected);
});
