import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
import {tripPlanFrames} from '../test/helpers/trip-plan-owner-cases.js';
import type {TripPlanOriginalFrame} from '../test/helpers/trip-plan-owner-cases.js';
const raw=await readFile(new URL('../test/helpers/trip-plan-original.json',import.meta.url),'utf8');
assertSourceFingerprint(raw,'6ac098ae39940c6cd270b4b89e0cd658fde40e636ac85e25f444ba0367972c02');
const proof=JSON.parse(raw) as {profiles:{id:string;[key:string]:unknown}[];frames:TripPlanOriginalFrame[]};
assert.equal(proof.profiles.length,10);assert.equal(proof.frames.length,342);
for(const language of ['ru','en','jp'] as const)test('every original trip-plan DOM, field, detail, focus and saved-answer frame '+language,async()=>{
 const expected=proof.frames.filter(frame=>frame.language===language),actual=await tripPlanFrames(language,proof.profiles,frame=>assert.deepEqual(frame,expected.find(row=>row.id===frame.id&&row.step===frame.step),`${frame.id}/${frame.step}`));assert.deepEqual(actual,expected);
});
