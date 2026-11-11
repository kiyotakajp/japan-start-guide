import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {visitorConverterCases} from '../test/helpers/visitor-converter-cases.js';
import {composeVisitorDocument} from '../scripts/visitor-compat';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
const sha=(value:string)=>createHash('sha256').update(value).digest('hex');

test('document JSX converter preserves all 720 complete native DOM/control/focus/storage/request/cache/lifecycle frames',async()=>{
 const proof=JSON.parse(await readFile('test/helpers/visitor-converter-native.json','utf8')) as {frames:number;sourceSha256:string;packetSha256:string};
 assert.equal(proof.frames,720);assert.equal(proof.sourceSha256,'b056486a49ef131ba426bf38ba95dfbf7c78897ef96e6bca168077cd1fc8cb35');assert.equal(proof.packetSha256,'884c52ca3ef68eb430b752cc9170fa5ef20c9dfd7f85589d76833de9835df330');
 assertSourceFingerprint(await readFile('test/helpers/visitor-converter-native-source.txt','utf8'),proof.sourceSha256);
 const original=await visitorConverterCases({native:true});assert.equal(original.length,720);assert.equal(sha(JSON.stringify(original)),proof.packetSha256);
 assert.deepEqual(await visitorConverterCases(),original);
});

test('the former native visible builder exists only as pinned test evidence, not in the production entry or artifact',async()=>{
 const source=await readFile('test/helpers/visitor-native-view.ts','utf8'),restored=source.replace('../../frontend/visitor/data','./data').replace('../../frontend/visitor/view','./view');
 assertSourceFingerprint(restored,'4cd60930e974401b57c5721e0c80f7e3e1d6f1da519340fb3024de9bb4158571');
 await assert.rejects(readFile('frontend/visitor/legacy-view.ts'),{code:'ENOENT'});
 for(const file of ['frontend/visitor/entry.ts','frontend/visitor/entry-binding.ts','frontend/visitor/document-controls.ts']){
  const code=await readFile(file,'utf8');assert.doesNotMatch(code,/legacyVisitorView|\.createElement\(|\.textContent\s*=|\.innerHTML|insertAdjacentHTML|fetch\(|\.setItem\(|createRoot|hydrateRoot|@ts-ignore|@ts-nocheck|:\s*any\b/);
 }
 assert.doesNotMatch(await readFile('dist/client/assets/visitor-tools-compat.js','utf8'),/rendererPackageName|react\.transitional\.element|react-dom-client|legacyVisitorView/);
});

test('only one declared converter script revision changes in each generated retained document',async()=>{
 for(const page of ['move','account','personal-route']){const html=await readFile('dist/pages/'+page+'.html','utf8');assert.equal((html.match(/converter=react-document-v1/g)||[]).length,1);assert.throws(()=>composeVisitorDocument(html),/already composed/);}
 const source=await readFile('account.html','utf8'),composed=composeVisitorDocument(source);assert.equal(composed.replace('&amp;converter=react-document-v1',''),source);assert.throws(()=>composeVisitorDocument(''),/Missing/);assert.throws(()=>composeVisitorDocument(source+source),/duplicate/);
});
