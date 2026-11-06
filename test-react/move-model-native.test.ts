import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createMoveModel} from '../frontend/move/model';
import {createMoveEditorial} from '../frontend/move/editorial-data';
import {originalMoveFixture,moveOriginalSourceHash} from '../test/helpers/move-original-fixture.js';
import {moveModelPacket,movePacketJSON,emptyMoveFilters,moveLanguages} from '../test/helpers/move-model-cases.js';
import type {StudyContext} from '../frontend/route/study-context';
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
const proof=JSON.parse(await readFile(new URL('../test/helpers/move-model-native.json',import.meta.url),'utf8')) as {source:string;frames:{language:string;sha256:string;bytes:number;schools:number}[]};
assert.equal(moveOriginalSourceHash,'2d06219b0eeff5bd9193eb8bf88f8adbdccd478c280ac600607883cbd65406a8');
assert.equal(proof.source,moveOriginalSourceHash);
assert.equal(proof.frames.length,3);

for(const initialLanguage of moveLanguages)test(`move model preserves every original school, programme, fee, requirement, work and filter projection: initial ${initialLanguage}`,()=>{
 const fixture=originalMoveFixture(initialLanguage);
 try{
  const state=emptyMoveFilters();let language=initialLanguage,context:StudyContext=fixture.window.JSGStudyContext.normalize();
  const model=createMoveModel(fixture.window,{initialLanguage,state,language:()=>language,context:()=>context});
  const original=movePacketJSON(moveModelPacket(fixture.model,fixture));
  const recorded=proof.frames.find(frame=>frame.language===initialLanguage)!;
  assert.equal(recorded.schools,68);
  assert.equal(Buffer.byteLength(original),recorded.bytes);
  assert.equal(hash(original),recorded.sha256,'The independently retained original packet changed');
  const observed=movePacketJSON(moveModelPacket(model,{
   setLanguage(value){language=value;},setState(value){Object.assign(state,value);},
   setContext(value){context=fixture.window.JSGStudyContext.normalize(value);}
  }));
  assert.equal(hash(observed),recorded.sha256,'Typed model must preserve the entire packet, including undefined and non-finite values');
  assert.equal(observed,original);
  const {landingCopy:_,...editorial}=createMoveEditorial(initialLanguage);
  assert.equal(movePacketJSON(editorial),movePacketJSON(fixture.model.editorial));
  assert.deepEqual(fixture.errors,[]);
 }finally{fixture.close();}
});

test('all sixteen complete editorial tables retain their independent native fingerprints, including the initial-language RU heading',()=>{
 const fingerprints={ru:'f58f7d91446c627d0b6e7b597774bc81eeb8a8b4c37e9e119ea9bc450203265d',en:'4dd49adb9d2406dcd8c082c845bdf0ff6adbfac5f402693cd1c495e5860381f9',jp:'517a4805ed43d3555b95843af371b63465efd6ca284cdeb6fc47aad346094ed0'};
 for(const language of moveLanguages)assert.equal(hash(JSON.stringify(createMoveEditorial(language))),fingerprints[language]);
});
