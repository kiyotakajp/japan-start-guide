import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {visitorEnhancementCases} from '../test/helpers/visitor-enhancement-cases.js';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
const sha=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex');
test('all complete unowned-content states match the independently frozen native source exactly',async()=>{
 const packet=JSON.parse(await readFile(new URL('../test/helpers/visitor-enhancement-native.json',import.meta.url),'utf8')) as {compiledSha256:string;ownerSha256:string;packetSha256:string;frames:unknown[]};
 const digest='baea8f1cd67fe1c39256f84a84f4a7f8be4a538e46067fca8a0d7a1b55531aed';assert.equal(packet.packetSha256,digest);assert.equal(sha(JSON.stringify(packet.frames)),digest);assert.equal(packet.frames.length,96);
 assertSourceFingerprint(await readFile(new URL('../test/helpers/visitor-enhancement-native-source.txt',import.meta.url)),packet.compiledSha256);assertSourceFingerprint(await readFile(new URL('../test/helpers/visitor-enhancement-native-owner.txt',import.meta.url)),packet.ownerSha256);
 const actual=await visitorEnhancementCases();assert.equal(actual.length,96);for(let i=0;i<96;i++)assert.deepEqual(actual[i],packet.frames[i],'Complete native enhancement frame '+i);
});
