import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resultLayoutCases} from '../test/helpers/result-layout-cases.js';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
const sha=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex');
test('complete result scaffold matches all independent native DOM/control/focus/callback frames',async()=>{
 const expected=JSON.parse(await readFile(new URL('../test/helpers/result-layout-native.json',import.meta.url),'utf8')) as {sourceSha256:string;packetSha256:string;frames:unknown[]};
 const digest='8261b5907bc91d38ec3bbecc9c27771fe7bfff81a191fe64f561f4ca042363b1';assert.equal(expected.packetSha256,digest);assert.equal(sha(JSON.stringify(expected.frames)),digest);assert.equal(expected.frames.length,48);
 assertSourceFingerprint(await readFile(new URL('../test/helpers/result-layout-native-source.txt',import.meta.url)),expected.sourceSha256);
 const actual=await resultLayoutCases();assert.equal(actual.length,48);for(let i=0;i<48;i++)assert.deepEqual(actual[i],expected.frames[i],'Complete native frame '+i);
});
