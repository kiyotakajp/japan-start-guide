import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {questionnaireScaffoldCases} from '../test/helpers/questionnaire-scaffold-cases.js';
const native=JSON.parse(readFileSync(new URL('../test/helpers/questionnaire-scaffold-native.json',import.meta.url),'utf8')) as {frames:unknown[];packetSha256:string;nativeExcerptSha256:string};
const sha=(value:string)=>createHash('sha256').update(value).digest('hex');
test('complete questionnaire scaffold preserves all 57 independently captured native DOM/control/default/focus/placement/storage frames',async()=>{
 assert.equal(native.frames.length,57);assert.equal(native.packetSha256,'e712e2249d48517bcb5af261f5bb9af3d974110d2a03bf7c66923b78a9f2b03b');
 assert.equal(sha(JSON.stringify(native.frames)),native.packetSha256);
 assert.equal(native.nativeExcerptSha256,'53587f2f9aee0388fdfd1e1cdffd30f369042e296cc4ad88aeb5b5b46c9f0148');
 assert.equal(sha(readFileSync(new URL('../test/helpers/questionnaire-scaffold-native-source.txt',import.meta.url),'utf8')),native.nativeExcerptSha256);
 assert.deepEqual(await questionnaireScaffoldCases(),native.frames);
});
