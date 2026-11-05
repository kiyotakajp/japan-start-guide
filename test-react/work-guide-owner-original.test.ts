import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {workGuideOwnerCases} from '../test/helpers/work-guide-cases.js';
const raw=await readFile(new URL('../test/helpers/work-guide-owner-original.json',import.meta.url),'utf8');
assert.equal(createHash('sha256').update(raw.replaceAll('\r\n','\n')).digest('hex'),'86d8f3780ee2cbd811d777b5fe78fbfc7f039783cf57b960ef1431c06e2d8175');
test('actual JSX guide scaffold preserves all 432 original DOM, controls, disclosure, navigation and callback frames',async()=>{
 const original=JSON.parse(raw) as {profiles:unknown[];frames:unknown[]},observed=await workGuideOwnerCases();assert.equal(observed.profiles.length,72);assert.equal(observed.frames.length,432);assert.deepEqual(observed.profiles,original.profiles);assert.deepEqual(observed.frames,original.frames);
});
