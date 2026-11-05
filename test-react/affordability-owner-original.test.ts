import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {affordabilityFixture,affordabilityModelResults,closeAffordabilityFixtures} from '../test/helpers/affordability-owner-cases.js';
const raw=(await readFile(new URL('../test/helpers/affordability-owner-original.json',import.meta.url),'utf8')).replaceAll('\r\n','\n');assert.equal(createHash('sha256').update(raw).digest('hex'),'c424c79fdd7839152b13505ad5aa2bee08e607e0bbee3ba80f28ba7986713467');
const proof=JSON.parse(raw) as {models:{index:number;input:unknown}[];frames:Record<string,unknown>[]};
test('all fourteen original affordability models retain values and candidate order',()=>assert.deepEqual(affordabilityModelResults(proof.models),proof.models));
for(const language of ['ru','en','jp'] as const)test('all twelve original affordability UI, focus, cancel and apply frames '+language,async()=>{
 try{const f=await affordabilityFixture(language),check=(step:string)=>assert.deepEqual(f.snapshot(step),proof.frames.find(row=>row.language===language&&row.step===step),step),click=(selector:string)=>{const button=f.d.querySelector<HTMLButtonElement>(selector);assert.ok(button,selector);button.click();};
  check('closed');click('.afford-toggle');check('open');click('.afford-review');check('review');f.d.querySelector('.afford-confirm')!.dispatchEvent(new f.w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));check('cancel');click('[data-afford-kind="city"] .afford-review');check('city-review');click('.afford-confirm .btn-secondary');check('city-cancel');
  click('.afford-review');f.state().rent=0;click('.afford-confirm .btn-primary');check('stale');f.setState(structuredClone(f.base));f.mounted.update();check('restored');click('.afford-review');click('.afford-confirm .btn-primary');check('applied');f.mounted.update();check('updated');f.setBusy(true);f.mounted.update();check('busy');f.setBusy(false);f.mounted.update();click('.afford-toggle');check('closed-again');assert.deepEqual(f.errors,[]);assert.equal(f.writes(),1);
 }finally{closeAffordabilityFixtures();}
});
