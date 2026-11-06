import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {movePageCases} from '../test/helpers/move-page-cases.js';
const read=(path:string)=>readFile(new URL('../'+path,import.meta.url),'utf8');
const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const proof=JSON.parse(await read('test/helpers/move-page-native.json')) as {frames:number;sha256:string};

test('the compiled whole move-page React owner preserves every native event, full DOM fingerprint, input, focus, URL, storage and account packet',async()=>{
 const original=await movePageCases({nativePage:true});
 assert.equal(original.length,141);assert.equal(original.length,proof.frames);
 assert.equal(digest(original),'fe0f695a866770617ed36f7228f8b6f6a178a5e983e753974fc129a01ec2fe32');
 assert.equal(digest(original),proof.sha256);
 const observed=await movePageCases({script:await read('dist/client/assets/move-page-react.js')});
 assert.equal(observed.length,original.length);
 for(const[index,frame]of observed.entries())assert.deepEqual(frame,original[index],`Move page replay frame ${index}: ${String(frame.step)}`);
});

test('move UI and controller contain no native HTML templates, DOM cloning, eval or a second saved-data owner',async()=>{
 for(const file of ['MovePage.tsx','MoveInstitutionContent.tsx','MoveInstitutionFilters.tsx','MoveRequirements.tsx','MoveStudentContent.tsx','MoveWorkContent.tsx','owner.tsx']){
  const source=await read('frontend/move/'+file);assert.doesNotMatch(source,/dangerouslySetInnerHTML|\.innerHTML|insertAdjacentHTML|cloneNode|\beval\s*\(|new Function\s*\(/,file);
 }
});

test('all native move reading annotations and currency shortcuts remain identical with the real shared visitor service',async()=>{
 const expected=JSON.parse(await read('test/helpers/move-visitor-native.json')) as {frames:number;sha256:string};
 const original=await movePageCases({nativePage:true,visitor:true});
 assert.equal(original.length,expected.frames);assert.equal(digest(original),expected.sha256);
 const observed=await movePageCases({script:await read('dist/client/assets/move-page-react.js'),visitor:true});
 assert.equal(observed.length,original.length);
 for(const[index,frame]of observed.entries())assert.deepEqual(frame,original[index],`Move visitor frame ${index}: ${String(frame.step)}`);
});
