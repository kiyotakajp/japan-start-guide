import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {continuationLayoutCases} from '../test/helpers/continuation-layout-cases.js';
test('complete continuation JSX layout matches 99 original DOM, field, focus, mutation, placement and retirement frames',async()=>{
 const packet=JSON.parse(readFileSync(new URL('../test/helpers/continuation-layout-native.json',import.meta.url),'utf8')) as {frames:unknown[]};assert.equal(packet.frames.length,99);assert.deepEqual(await continuationLayoutCases(),packet.frames);
});
