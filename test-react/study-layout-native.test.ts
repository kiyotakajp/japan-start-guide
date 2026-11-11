import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {studyLayoutCases} from '../test/helpers/study-layout-cases.js';
import {studyFieldLayoutCases} from '../test/helpers/study-field-layout-cases.js';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
const sha=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex');
for(const [name,count,replay,digest] of [
  ['study-layout',84,studyLayoutCases,'d58853763672ba294dadae0499f26ecbc184ff35879cdda26cfbf7f751230bd0'],
  ['study-field-layout',48,studyFieldLayoutCases,'78d1f3b28c657f1a8961ebbfa45cb3ba1b4446d4b092a998cf9d85c4ec42e1ba'],
] as const){
  test(`${name} matches every complete independent native DOM/control/identity/callback frame`,async()=>{
    const packet=JSON.parse(await readFile(new URL(`../test/helpers/${name}-native.json`,import.meta.url),'utf8')) as {sourceSha256:string;packetSha256:string;frames:unknown[]};
    assert.equal(sha(JSON.stringify(packet.frames)),digest);assert.equal(packet.packetSha256,digest);assert.equal(packet.frames.length,count);
    assertSourceFingerprint(await readFile(new URL(`../test/helpers/${name}-native-source.txt`,import.meta.url)),packet.sourceSha256);
    const frames=await replay();assert.equal(frames.length,count);for(let i=0;i<count;i++)assert.deepEqual(frames[i],packet.frames[i],`Complete native frame ${i}`);
  });
}
