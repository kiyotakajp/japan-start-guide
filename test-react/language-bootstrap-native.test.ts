import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
import {languageHeadCases} from '../test/helpers/language-head-cases.js';
import {languageReadyCases} from '../test/helpers/language-ready-cases.js';

const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const proof=JSON.parse(await readFile('test/helpers/language-head-native.json','utf8')) as {frames:number;sourceSha256:string;packetSha256:string};
test('typed prepaint and real React-SSR status preserve all 480 original effective UI, timer, language, theme, URL, storage and bfcache states',async()=>{
 const original=await languageHeadCases({native:true});assert.equal(original.length,480);assert.equal(original.length,proof.frames);
 assert.equal(hash(original),'96aeb0f882a75c38aa1fda55f6decb373f12e1fecc0996190739cb59e7da81eb');assert.equal(hash(original),proof.packetSha256);
 assertSourceFingerprint(await readFile('test/helpers/language-head-native-source.txt'),proof.sourceSha256);
 const actual=await languageHeadCases();assert.deepEqual(actual,original);
});
test('early head/readiness scripts contain no renderer, body-node builder, HTML or text rewrite, network or preference writer',async()=>{
 for(const file of ['language-head-compat.js','language-ready-compat.js']){
  const source=await readFile('dist/client/assets/'+file,'utf8');
  assert.doesNotMatch(source,/rendererPackageName|react\.transitional\.element|react-dom-client|createElement|textContent|\.innerHTML|insertAdjacentHTML|appendChild|MutationObserver|\.setItem\(|fetch\(/,file);
 }
});
test('the final readiness adapter preserves all 240 original locale/API/denied-storage/cache event and callback packets',async()=>{
 const expected=JSON.parse(await readFile('test/helpers/language-ready-native.json','utf8')) as {frames:number;sha256:string;sourceSha256:string};
 const original=await languageReadyCases({native:true});assert.equal(original.length,240);assert.equal(original.length,expected.frames);
 assert.equal(hash(original),'fb7a24a4354f044868574b6a9e6e7ea4fbc4e7745ad7dde09bcf5c9f3f8e6b35');assert.equal(hash(original),expected.sha256);
 assertSourceFingerprint(await readFile('test/helpers/language-ready-native-source.txt'),expected.sourceSha256);
 assert.deepEqual(await languageReadyCases(),original);
});
