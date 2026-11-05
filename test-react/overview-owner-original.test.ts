import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {overviewFixture,overviewModels,overviewSnapshot,closeOverviewFixtures} from '../test/helpers/overview-owner-cases.js';
const read=async(file:string)=>(await readFile(new URL('../'+file,import.meta.url),'utf8')).replaceAll('\r\n','\n'),hash=(value:string)=>createHash('sha256').update(value).digest('hex'),raw=await read('test/helpers/overview-owner-original.json');assert.equal(hash(raw),'71b29cfff42607ce72ce4e4cfcbf2a4f50f2719f809cafc313ec8c46faef6dc1');
const proof=JSON.parse(raw) as {models:Record<string,unknown>[];frames:Record<string,unknown>[]},deltaRaw=await read('test/helpers/flow-layout-owner-delta.json');assert.equal(hash(deltaRaw),'0b90682f17af51afa37aa45ff35a90ca2389692f8cff43adf65e515cf18cfaf4');
const delta=JSON.parse(deltaRaw) as {inputHashes:Record<string,Record<string,string>>;cases:{kind:string;language:string;requestedPage:string;answersHash:string}[]},inputs=Object.fromEntries(await Promise.all(Object.keys(delta.inputHashes.published!).map(async file=>[file,hash(await read(file))]))),variant=Object.entries(delta.inputHashes).find(([,hashes])=>Object.entries(hashes).every(([file,digest])=>inputs[file]===digest))?.[0];assert.ok(variant,'Unknown original input policy');
for(const language of ['ru','en','jp'] as const)for(const kind of ['language','undated','unconfirmed','no-continuation','no-work','unknown-costs','overlap','college','university','legacy','generic-work','generic-travel','generic-move','generic-choice','generic-english'])test('native overview models, UI and print '+language+'/'+kind,async()=>{
 try{const f=await overviewFixture(kind,language);assert.deepEqual(overviewModels(f,kind,language),proof.models.find(row=>row.kind===kind&&row.language===language));let prints=0;
  const check=(step:string)=>{let expected=proof.frames.find(row=>row.kind===kind&&row.language===language&&row.step===step);assert.ok(expected);if(kind==='college'&&variant==='retainedUserChanges')expected={...expected,answers:delta.cases.find(row=>row.kind===kind&&row.language===language&&row.requestedPage==='plan')!.answersHash};assert.deepEqual(overviewSnapshot(f,kind,language,step,prints),expected,step);};
  check('initial');for(const details of f.d.querySelectorAll<HTMLDetailsElement>('#route-overview details'))details.open=true;check('details');f.w.print=()=>{prints++;};f.d.querySelector<HTMLButtonElement>('#route-overview [data-overview-print]')?.click();check('print');f.w.dispatchEvent(new f.w.Event('afterprint'));check('afterprint');assert.deepEqual(f.errors,[]);assert.equal(f.saves.length,0);
 }finally{closeOverviewFixtures();}
});
