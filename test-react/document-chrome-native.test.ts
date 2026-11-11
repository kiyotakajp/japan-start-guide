import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {documentChromeCases} from '../test/helpers/document-chrome-cases.js';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const proof=JSON.parse(await readFile('test/helpers/document-chrome-native.json','utf8')) as {frames:number;sha256:string;source:string};

test('compiled shared chrome preserves all original header/footer DOM, menu, pointer/keyboard, locale/theme, focus, URL, anchor and storage states',async()=>{
 const original=await documentChromeCases({native:true});
 assert.equal(original.length,72);assert.equal(original.length,proof.frames);
 assert.equal(hash(original),'59e976ee4225210705ac95fc0c9f9fae2e50e5cb8e1ddb1d0c71facc2f6a0df0');
 assert.equal(hash(original),proof.sha256);
 assertSourceFingerprint(await readFile('test/helpers/document-chrome-native-source.txt'),proof.source);
 const actual=await documentChromeCases();assert.deepEqual(actual,original);
});

test('stable chrome facade borrows one page renderer and canonical preferences, with no native visible builder or copied data writer',async()=>{
 const entry=await readFile('frontend/components/document-chrome-entry.ts','utf8'),built=await readFile('dist/client/assets/site-ui-compat.js','utf8');
 assert.match(entry,/JSGMoveView/);assert.match(entry,/housingReactRuntime/);assert.match(entry,/JSGAccountReact/);
 assert.doesNotMatch(built,/rendererPackageName|react\.transitional\.element|react-dom-client|createRoot\(|hydrateRoot\(|localStorage|fetch\(|dangerouslySetInnerHTML|\.innerHTML|insertAdjacentHTML/);
 assert.ok(Buffer.byteLength(built)<11000);
 for(const file of ['frontend/travel/TravelChrome.tsx','frontend/components/SiteHeaderView.tsx','frontend/components/SiteFooterView.tsx'])assert.doesNotMatch(await readFile(file,'utf8'),/\.innerHTML|insertAdjacentHTML|cloneNode|\beval\s*\(/);
});
