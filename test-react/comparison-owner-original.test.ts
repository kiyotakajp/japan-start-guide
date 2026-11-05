import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {comparisonModels,comparisonFixture,comparisonSteps,comparisonTick,closeComparisonFixtures} from '../test/helpers/comparison-owner-cases.js';
const raw=(await readFile(new URL('../test/helpers/comparison-owner-original.json',import.meta.url),'utf8')).replaceAll('\r\n','\n');assert.equal(createHash('sha256').update(raw).digest('hex'),'9c28dbe2eac832c3da96a32eda35e4ba4738a869f84ed0e027c78de8e9208788');
const original=JSON.parse(raw) as {models:unknown[];frames:{language:string;step:string}[]};
test('all 269 original comparison estimates and full campus/programme packets remain unchanged',async()=>{assert.deepEqual(await comparisonModels(),original.models);});
for(const language of ['ru','en','jp'] as const)test('original complete comparison controls, quotes, focus and saved-answer frames '+language,async()=>{
 try{const f=await comparisonFixture(language);comparisonSteps(f,step=>assert.deepEqual(f.snapshot(step),original.frames.find(frame=>frame.language===language&&frame.step===step),step));await comparisonTick();assert.deepEqual(f.errors,[]);}finally{await comparisonTick();closeComparisonFixtures();}
});
