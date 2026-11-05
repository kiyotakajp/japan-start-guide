import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {journeyFixture,journeyModels,journeySnapshot,journeyTick as tick,closeJourneyFixtures} from '../test/helpers/journey-owner-cases.js';
const raw=(await readFile(new URL('../test/helpers/journey-owner-original.json',import.meta.url),'utf8')).replaceAll('\r\n','\n');
assert.equal(createHash('sha256').update(raw).digest('hex'),'6d3d2d160b0103ec04030a9681a760ae63b57b34bf40b77586bf404e2a0eace5');
const proof=JSON.parse(raw) as {models:Record<string,unknown>[];frames:Record<string,unknown>[]};
// The same six exact input hashes choose the independently captured native
// college-restore policy used by the whole-flow proof. Never normalize answers.
const deltaRaw=(await readFile(new URL('../test/helpers/flow-layout-owner-delta.json',import.meta.url),'utf8')).replaceAll('\r\n','\n');
assert.equal(createHash('sha256').update(deltaRaw).digest('hex'),'0b90682f17af51afa37aa45ff35a90ca2389692f8cff43adf65e515cf18cfaf4');
const delta=JSON.parse(deltaRaw) as {inputHashes:Record<string,Record<string,string>>;cases:{kind:string;language:string;requestedPage:string;answersHash:string}[]};
const inputs=Object.fromEntries(await Promise.all(Object.keys(delta.inputHashes.published!).map(async file=>[file,createHash('sha256').update((await readFile(new URL('../'+file,import.meta.url),'utf8')).replaceAll('\r\n','\n')).digest('hex')])));
const variant=Object.entries(delta.inputHashes).find(([,hashes])=>Object.entries(hashes).every(([file,hash])=>inputs[file]===hash))?.[0];
assert.ok(variant,'Unknown native input policy: capture its original application, never bless migrated output.');
function original(kind:string,language:string,page:string){const frame=proof.frames.find(row=>row.kind===kind&&row.language===language&&row.page===page);assert.ok(frame);if(kind!=='college'||variant!=='retainedUserChanges')return frame;const row=delta.cases.find(row=>row.kind===kind&&row.language===language&&row.requestedPage===page);assert.ok(row);return{...frame,answers:row.answersHash};}
for(const language of ['ru','en','jp'] as const)for(const kind of ['language','undated','unconfirmed','no-continuation','no-work','unknown-costs','overlap','college','university','legacy'])test('native journey model, UI, saved answers and focus '+language+'/'+kind,async()=>{
 try{
  const f=await journeyFixture(kind,language),check=(page:string)=>assert.deepEqual(journeySnapshot(f,kind,language,page),original(kind,language,page),page);
  assert.deepEqual(journeyModels(f,kind,language),proof.models.find(row=>row.kind===kind&&row.language===language));
  for(const page of ['study','work','plan']){f.w.JSGRouteFlow.goPage(page);await tick();check(page);}
  if(kind==='legacy'){
   f.w.JSGRouteFlow.goPage('housing');await tick();check('legacy-housing');
   for(const[key,value]of [['work.city','Tokyo'],['work.housing','share'],['work.months','12'],['second.city','Osaka']] as const){const field=f.d.querySelector<HTMLInputElement|HTMLSelectElement>(`[data-journey-field="${key}"]`)!;assert.ok(field);field.focus();field.value=value;field.dispatchEvent(new f.w.Event('change',{bubbles:true}));await tick();check(key+'='+value);}
  }
  assert.deepEqual(f.errors,[]);assert.equal(f.saves.length,0);
 }finally{closeJourneyFixtures();}
});
